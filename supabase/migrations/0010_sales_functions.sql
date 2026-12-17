-- ============================================================================
-- KAVERIA · 0010_sales_functions
-- The billing engine: create_sale, cancel_sale, refund_sale.
--
-- Guarantees:
--   * Prices are read from the database - never from the browser.
--   * Stock is locked (FOR UPDATE) and checked before any write.
--   * Sale + items + payments + stock movements happen in ONE transaction.
--   * (business_id, client_id) makes retries/offline sync idempotent.
-- ============================================================================

create or replace function public.create_sale(
  p_business_id uuid,
  p_client_id uuid,
  p_items jsonb,
  p_payments jsonb default '[]'::jsonb,
  p_customer_id uuid default null,
  p_bill_discount_paise bigint default 0,
  p_tax_percent numeric default null,
  p_tax_inclusive boolean default null,
  p_notes text default null,
  -- Set by offline clients: the total the cashier showed the customer.
  -- If prices changed in the meantime the sale is REJECTED, never silently
  -- re-priced.
  p_expected_total_paise bigint default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_business public.businesses%rowtype;
  v_existing uuid;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty numeric(12, 3);
  v_line_discount bigint;
  v_line_total bigint;
  v_lines jsonb := '[]'::jsonb;
  v_seen uuid[] := '{}';
  v_subtotal bigint := 0;
  v_bill_discount bigint := coalesce(p_bill_discount_paise, 0);
  v_tax_percent numeric;
  v_tax_inclusive boolean;
  v_discounted bigint;
  v_tax bigint := 0;
  v_total bigint;
  v_paid bigint := 0;
  v_due bigint;
  v_payment jsonb;
  v_method_text text;
  v_amount bigint;
  v_counter bigint;
  v_invoice text;
  v_sale_id uuid;
  v_after numeric(12, 3);
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  perform set_config('kaveria.stock_write', 'on', true);

  select * into v_business from public.businesses where id = p_business_id;
  if not found then
    raise exception 'business not found' using errcode = 'P0002';
  end if;

  if not public.has_business_role(
    p_business_id, array['owner', 'manager', 'cashier']::public.member_role[]
  ) then
    raise exception 'permission denied' using errcode = '42501';
  end if;

  if not public.business_has_access(p_business_id) then
    raise exception 'subscription required' using errcode = 'P0003';
  end if;

  if p_client_id is null then
    raise exception 'missing client id' using errcode = '22023';
  end if;

  -- Idempotency: an offline retry returns the original sale.
  select id into v_existing
  from public.sales
  where business_id = p_business_id and client_id = p_client_id;
  if v_existing is not null then
    return v_existing;
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'a sale needs at least one item' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) > 200 then
    raise exception 'too many items in one sale' using errcode = '22023';
  end if;
  if v_bill_discount < 0 then
    raise exception 'invalid bill discount' using errcode = '22023';
  end if;

  v_tax_percent := coalesce(p_tax_percent, v_business.tax_percent, 0);
  v_tax_inclusive := coalesce(p_tax_inclusive, v_business.tax_inclusive, false);
  if v_tax_percent < 0 or v_tax_percent > 100 then
    raise exception 'invalid tax percentage' using errcode = '22023';
  end if;

  -- Deterministic order = no deadlocks between concurrent sales.
  for v_item in
    select value from jsonb_array_elements(p_items) order by (value ->> 'product_id')
  loop
    if jsonb_typeof(v_item) <> 'object'
       or not (v_item ? 'product_id')
       or (v_item ->> 'product_id') !~
          '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
      raise exception 'invalid item in sale' using errcode = '22023';
    end if;
    if (v_item ->> 'quantity') !~ '^\d+(\.\d{1,3})?$' then
      raise exception 'invalid quantity' using errcode = '22023';
    end if;
    v_qty := (v_item ->> 'quantity')::numeric(12, 3);
    if v_qty <= 0 then
      raise exception 'quantity must be positive' using errcode = '22023';
    end if;

    if coalesce(v_item ->> 'discount_paise', '') !~ '^\d+$' then
      v_line_discount := 0;
    else
      v_line_discount := (v_item ->> 'discount_paise')::bigint;
    end if;

    if (v_item ->> 'product_id')::uuid = any (v_seen) then
      raise exception 'the same product appears twice in one sale' using errcode = '22023';
    end if;
    v_seen := array_append(v_seen, (v_item ->> 'product_id')::uuid);

    select * into v_product
    from public.products
    where id = (v_item ->> 'product_id')::uuid
      and business_id = p_business_id
      and status = 'active'
    for update;

    if not found then
      raise exception 'product not found or archived' using errcode = 'P0002';
    end if;
    if v_product.stock_quantity < v_qty then
      raise exception 'not enough stock for % (available: %)', v_product.name, v_product.stock_quantity
        using errcode = 'P0004';
    end if;

    v_line_total := round(v_product.selling_price_paise * v_qty)::bigint - v_line_discount;
    if v_line_total < 0 then
      raise exception 'discount exceeds the line total for %', v_product.name
        using errcode = '22023';
    end if;

    v_subtotal := v_subtotal + v_line_total;
    v_lines := v_lines || jsonb_build_object(
      'product_id', v_product.id,
      'product_name', v_product.name,
      'sku', v_product.sku,
      'quantity', v_qty,
      'unit_price_paise', v_product.selling_price_paise,
      'discount_paise', v_line_discount,
      'line_total_paise', v_line_total
    );
  end loop;

  if v_bill_discount > v_subtotal then
    raise exception 'bill discount exceeds the subtotal' using errcode = '22023';
  end if;
  v_discounted := v_subtotal - v_bill_discount;

  if v_tax_inclusive then
    v_tax := round(v_discounted - v_discounted / (1 + v_tax_percent / 100))::bigint;
    v_total := v_discounted;
  else
    v_tax := round(v_discounted * v_tax_percent / 100)::bigint;
    v_total := v_discounted + v_tax;
  end if;

  -- Offline conflict detection: never silently change what the customer paid.
  if p_expected_total_paise is not null and p_expected_total_paise <> v_total then
    raise exception 'the bill total changed since it was created offline (shown %, current %) - review it before syncing',
      p_expected_total_paise, v_total
      using errcode = 'P0009';
  end if;

  -- Payments: validated, summed, never above the total.
  if p_payments is not null and jsonb_typeof(p_payments) = 'array' then
    for v_payment in select value from jsonb_array_elements(p_payments) loop
      v_method_text := v_payment ->> 'method';
      if v_method_text is null
         or v_method_text not in ('cash', 'upi', 'card', 'bank_transfer', 'other') then
        raise exception 'invalid payment method' using errcode = '22023';
      end if;
      if (v_payment ->> 'amount_paise') !~ '^\d+$' then
        raise exception 'invalid payment amount' using errcode = '22023';
      end if;
      v_amount := (v_payment ->> 'amount_paise')::bigint;
      if v_amount <= 0 then
        raise exception 'payment amount must be positive' using errcode = '22023';
      end if;
      v_paid := v_paid + v_amount;
    end loop;
  end if;

  if v_paid > v_total then
    raise exception 'payments exceed the bill total' using errcode = '22023';
  end if;
  v_due := v_total - v_paid;
  if v_due > 0 and p_customer_id is null then
    raise exception 'a credit sale needs a customer' using errcode = '22023';
  end if;

  -- Invoice number from the per-business counter (row-locked by the upsert).
  insert into public.invoice_counters as ic (business_id, last_number)
  values (p_business_id, 1)
  on conflict (business_id) do update set last_number = ic.last_number + 1
  returning last_number into v_counter;
  v_invoice := v_business.invoice_prefix || '-' || lpad(v_counter::text, 6, '0');

  insert into public.sales
    (business_id, invoice_number, customer_id, subtotal_paise, discount_paise,
     tax_paise, total_paise, paid_paise, due_paise, notes, client_id, created_by)
  values
    (p_business_id, v_invoice, p_customer_id, v_subtotal, v_bill_discount,
     v_tax, v_total, v_paid, v_due, p_notes, p_client_id, v_user)
  returning id into v_sale_id;

  insert into public.sale_items
    (sale_id, business_id, product_id, product_name, sku, quantity,
     unit_price_paise, discount_paise, line_total_paise)
  select
    v_sale_id, p_business_id,
    (l ->> 'product_id')::uuid, l ->> 'product_name', l ->> 'sku',
    (l ->> 'quantity')::numeric, (l ->> 'unit_price_paise')::bigint,
    (l ->> 'discount_paise')::bigint, (l ->> 'line_total_paise')::bigint
  from jsonb_array_elements(v_lines) as l;

  for v_item in select value from jsonb_array_elements(v_lines) loop
    update public.products
    set stock_quantity = stock_quantity - (v_item ->> 'quantity')::numeric
    where id = (v_item ->> 'product_id')::uuid
      and stock_quantity >= (v_item ->> 'quantity')::numeric
    returning stock_quantity into v_after;

    if not found then
      raise exception 'not enough stock' using errcode = 'P0004';
    end if;

    insert into public.stock_movements
      (business_id, product_id, movement_type, quantity_delta, quantity_after,
       unit_cost_paise, reference_type, reference_id, created_by)
    values
      (p_business_id, (v_item ->> 'product_id')::uuid, 'sale',
       -(v_item ->> 'quantity')::numeric, v_after,
       (v_item ->> 'unit_price_paise')::bigint, 'sale', v_sale_id, v_user);
  end loop;

  if p_payments is not null and jsonb_typeof(p_payments) = 'array' then
    for v_payment in select value from jsonb_array_elements(p_payments) loop
      insert into public.sale_payments
        (sale_id, business_id, method, amount_paise, reference, created_by)
      values
        (v_sale_id, p_business_id, (v_payment ->> 'method')::public.payment_method,
         (v_payment ->> 'amount_paise')::bigint, v_payment ->> 'reference', v_user);
    end loop;
  end if;

  if v_due > 0 then
    update public.customers
    set outstanding_balance_paise = outstanding_balance_paise + v_due
    where id = p_customer_id and business_id = p_business_id;
    if not found then
      raise exception 'customer not found' using errcode = 'P0002';
    end if;
  end if;

  perform public.log_audit(
    p_business_id, v_user, 'sale.created', 'sale', v_sale_id,
    jsonb_build_object(
      'invoice', v_invoice, 'total_paise', v_total,
      'due_paise', v_due, 'items', jsonb_array_length(v_lines)
    )
  );

  return v_sale_id;
end;
$$;

revoke execute on function public.create_sale(uuid, uuid, jsonb, jsonb, uuid, bigint, numeric, boolean, text, bigint) from public, anon;
grant execute on function public.create_sale(uuid, uuid, jsonb, jsonb, uuid, bigint, numeric, boolean, text, bigint) to authenticated;

-- ---------------------------------------------------------------------------
-- Cancel a sale: restores stock, reverses customer dues, keeps history.
-- Already-paid money is NOT silently reversed - use refund_sale() for that.
-- ---------------------------------------------------------------------------
create or replace function public.cancel_sale(p_sale_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_sale public.sales%rowtype;
  v_line public.sale_items%rowtype;
  v_after numeric(12, 3);
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  perform set_config('kaveria.stock_write', 'on', true);

  select * into v_sale from public.sales where id = p_sale_id for update;
  if not found then
    raise exception 'sale not found' using errcode = 'P0002';
  end if;
  if not public.has_business_role(v_sale.business_id, array['owner', 'manager']::public.member_role[]) then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  if v_sale.status <> 'completed' then
    raise exception 'only completed sales can be cancelled' using errcode = '22023';
  end if;
  if p_reason is null or char_length(trim(p_reason)) < 3 then
    raise exception 'a cancellation reason is required' using errcode = '22023';
  end if;

  for v_line in select * from public.sale_items where sale_id = p_sale_id loop
    if v_line.product_id is not null then
      update public.products
      set stock_quantity = stock_quantity + v_line.quantity
      where id = v_line.product_id
      returning stock_quantity into v_after;

      insert into public.stock_movements
        (business_id, product_id, movement_type, quantity_delta, quantity_after,
         reference_type, reference_id, reason, created_by)
      values
        (v_sale.business_id, v_line.product_id, 'sale_cancel', v_line.quantity, v_after,
         'sale', p_sale_id, 'sale cancelled', v_user);
    end if;
  end loop;

  if v_sale.due_paise > 0 and v_sale.customer_id is not null then
    update public.customers
    set outstanding_balance_paise = greatest(0, outstanding_balance_paise - v_sale.due_paise)
    where id = v_sale.customer_id;
  end if;

  update public.sales
  set status = 'cancelled', cancelled_at = now(), cancel_reason = trim(p_reason)
  where id = p_sale_id;

  perform public.log_audit(
    v_sale.business_id, v_user, 'sale.cancelled', 'sale', p_sale_id,
    jsonb_build_object('reason', trim(p_reason))
  );
end;
$$;

revoke execute on function public.cancel_sale(uuid, text) from public, anon;
grant execute on function public.cancel_sale(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Refund money for a sale. Restocking is only allowed on a full refund.
-- ---------------------------------------------------------------------------
create or replace function public.refund_sale(
  p_sale_id uuid,
  p_amount_paise bigint,
  p_reason text,
  p_restock boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_sale public.sales%rowtype;
  v_refunded bigint;
  v_refund_id uuid;
  v_line public.sale_items%rowtype;
  v_after numeric(12, 3);
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  perform set_config('kaveria.stock_write', 'on', true);

  select * into v_sale from public.sales where id = p_sale_id for update;
  if not found then
    raise exception 'sale not found' using errcode = 'P0002';
  end if;
  if not public.has_business_role(v_sale.business_id, array['owner', 'manager']::public.member_role[]) then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  if v_sale.status not in ('completed', 'partially_refunded') then
    raise exception 'this sale cannot be refunded' using errcode = '22023';
  end if;
  if p_amount_paise is null or p_amount_paise <= 0 then
    raise exception 'refund amount must be positive' using errcode = '22023';
  end if;
  if p_reason is null or char_length(trim(p_reason)) < 3 then
    raise exception 'a refund reason is required' using errcode = '22023';
  end if;

  select coalesce(sum(amount_paise), 0) into v_refunded
  from public.sale_refunds where sale_id = p_sale_id;

  if v_refunded + p_amount_paise > v_sale.paid_paise then
    raise exception 'refund exceeds the amount paid' using errcode = 'P0007';
  end if;
  if p_restock and (v_refunded + p_amount_paise) < v_sale.paid_paise then
    raise exception 'stock can only be restored when the full paid amount is refunded'
      using errcode = '22023';
  end if;

  insert into public.sale_refunds
    (sale_id, business_id, amount_paise, reason, restock, refunded_by)
  values
    (p_sale_id, v_sale.business_id, p_amount_paise, trim(p_reason), p_restock, v_user)
  returning id into v_refund_id;

  if p_restock then
    for v_line in select * from public.sale_items where sale_id = p_sale_id loop
      if v_line.product_id is not null then
        update public.products
        set stock_quantity = stock_quantity + v_line.quantity
        where id = v_line.product_id
        returning stock_quantity into v_after;

        insert into public.stock_movements
          (business_id, product_id, movement_type, quantity_delta, quantity_after,
           reference_type, reference_id, reason, created_by)
        values
          (v_sale.business_id, v_line.product_id, 'return', v_line.quantity, v_after,
           'sale', p_sale_id, 'sale refunded', v_user);
      end if;
    end loop;
  end if;

  update public.sales
  set status = case
    when v_refunded + p_amount_paise >= paid_paise then 'refunded'
    else 'partially_refunded'
  end
  where id = p_sale_id;

  perform public.log_audit(
    v_sale.business_id, v_user, 'sale.refunded', 'sale', p_sale_id,
    jsonb_build_object('amount_paise', p_amount_paise, 'restock', p_restock)
  );

  return v_refund_id;
end;
$$;

revoke execute on function public.refund_sale(uuid, bigint, text, boolean) from public, anon;
grant execute on function public.refund_sale(uuid, bigint, text, boolean) to authenticated;
