-- ============================================================================
-- KAVERIA · 0009_functions
-- Business setup, stock, payments, purchases, invitations, audit triggers.
-- Every function is SECURITY DEFINER with a pinned search_path and performs
-- its own role check - RLS is bypassed inside, so checks cannot be skipped.
-- ============================================================================

-- Internal audit writer (not callable by users).
create or replace function public.log_audit(
  p_business_id uuid,
  p_actor uuid,
  p_action text,
  p_entity_type text,
  p_entity_id uuid,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.audit_logs (business_id, actor_id, action, entity_type, entity_id, metadata)
  values (p_business_id, p_actor, p_action, p_entity_type, p_entity_id, coalesce(p_metadata, '{}'::jsonb));
$$;

revoke execute on function public.log_audit(uuid, uuid, text, text, uuid, jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Create a business: business + owner membership + 7-day trial + counter
-- + default expense categories, all in ONE transaction.
-- ---------------------------------------------------------------------------
create or replace function public.create_business_with_owner(p_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_name text := trim(coalesce(p_name, ''));
  v_slug text;
  v_business_id uuid;
  v_subscription_id uuid;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 160 then
    raise exception 'business name must be between 2 and 160 characters'
      using errcode = '22023';
  end if;

  v_slug := public.slugify(v_name);
  if v_slug = '' then
    v_slug := 'business';
  end if;
  if exists (select 1 from public.businesses where slug = v_slug) then
    v_slug := v_slug || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);
  end if;

  insert into public.businesses (name, slug, created_by)
  values (v_name, v_slug, v_user)
  returning id into v_business_id;

  insert into public.business_members (business_id, user_id, role, status)
  values (v_business_id, v_user, 'owner', 'active');

  insert into public.subscriptions (business_id, plan_id, status, trial_ends_at)
  values (v_business_id, 'normal', 'trialing', now() + interval '7 days')
  returning id into v_subscription_id;

  insert into public.invoice_counters (business_id, last_number)
  values (v_business_id, 0);

  insert into public.expense_categories (business_id, name)
  values
    (v_business_id, 'Rent'),
    (v_business_id, 'Salaries'),
    (v_business_id, 'Utilities'),
    (v_business_id, 'Transport'),
    (v_business_id, 'Other');

  insert into public.subscription_events (subscription_id, business_id, event_type, payload, actor_id)
  values (
    v_subscription_id, v_business_id, 'trial_started',
    jsonb_build_object('trial_days', 7), v_user
  );

  perform public.log_audit(
    v_business_id, v_user, 'business.created', 'business', v_business_id,
    jsonb_build_object('name', v_name)
  );

  return v_business_id;
end;
$$;

revoke execute on function public.create_business_with_owner(text) from public, anon;
grant execute on function public.create_business_with_owner(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Accept a staff invitation
-- ---------------------------------------------------------------------------
create or replace function public.accept_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_email text;
  v_inv public.business_invitations%rowtype;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select email into v_email from auth.users where id = v_user;

  select * into v_inv
  from public.business_invitations
  where token = p_token
    and accepted_at is null
    and revoked_at is null
    and expires_at > now()
  for update;

  if not found then
    raise exception 'invitation is invalid or has expired' using errcode = 'P0002';
  end if;
  if lower(coalesce(v_email, '')) <> lower(v_inv.email) then
    raise exception 'this invitation was sent to a different email address'
      using errcode = '42501';
  end if;

  insert into public.business_members (business_id, user_id, role, status, invited_by)
  values (v_inv.business_id, v_user, v_inv.role, 'active', v_inv.invited_by)
  on conflict (business_id, user_id)
  do update set status = 'active', role = excluded.role;

  update public.business_invitations
  set accepted_at = now()
  where id = v_inv.id;

  perform public.log_audit(
    v_inv.business_id, v_user, 'member.invitation_accepted', 'business_member', null,
    jsonb_build_object('role', v_inv.role)
  );

  return v_inv.business_id;
end;
$$;

revoke execute on function public.accept_invitation(text) from public, anon;
grant execute on function public.accept_invitation(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Adjust stock (manual adjustment, damaged goods, opening stock)
-- ---------------------------------------------------------------------------
create or replace function public.adjust_stock(
  p_product_id uuid,
  p_delta numeric,
  p_reason text,
  p_notes text default null,
  p_type text default 'adjustment'
)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_product public.products%rowtype;
  v_after numeric(12, 3);
  v_type public.stock_movement_type;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  -- Marks this transaction as allowed to change stock (guard trigger, 0013).
  perform set_config('kaveria.stock_write', 'on', true);
  if p_delta is null or p_delta = 0 then
    raise exception 'adjustment must be non-zero' using errcode = '22023';
  end if;
  if p_reason is null or char_length(trim(p_reason)) < 3 then
    raise exception 'a reason is required' using errcode = '22023';
  end if;
  if p_type not in ('adjustment', 'damage', 'opening') then
    raise exception 'invalid adjustment type' using errcode = '22023';
  end if;
  v_type := p_type::public.stock_movement_type;

  select * into v_product from public.products where id = p_product_id for update;
  if not found then
    raise exception 'product not found' using errcode = 'P0002';
  end if;
  if not public.has_business_role(v_product.business_id, array['owner', 'manager']::public.member_role[]) then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  if not public.business_has_access(v_product.business_id) then
    raise exception 'subscription required' using errcode = 'P0003';
  end if;

  v_after := v_product.stock_quantity + p_delta;
  if v_after < 0 then
    raise exception 'stock cannot go below zero (available: %)', v_product.stock_quantity
      using errcode = 'P0004';
  end if;

  update public.products set stock_quantity = v_after where id = p_product_id;

  insert into public.stock_movements
    (business_id, product_id, movement_type, quantity_delta, quantity_after, reason, notes, created_by)
  values
    (v_product.business_id, p_product_id, v_type, p_delta, v_after, trim(p_reason), p_notes, v_user);

  perform public.log_audit(
    v_product.business_id, v_user, 'stock.adjusted', 'product', p_product_id,
    jsonb_build_object('delta', p_delta, 'after', v_after, 'type', v_type)
  );

  return v_after;
end;
$$;

revoke execute on function public.adjust_stock(uuid, numeric, text, text, text) from public, anon;
grant execute on function public.adjust_stock(uuid, numeric, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Receive a supplier purchase -> increases stock with an auditable record
-- ---------------------------------------------------------------------------
create or replace function public.receive_supplier_purchase(p_purchase_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_purchase public.supplier_purchases%rowtype;
  v_item public.supplier_purchase_items%rowtype;
  v_after numeric(12, 3);
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  perform set_config('kaveria.stock_write', 'on', true);

  select * into v_purchase from public.supplier_purchases where id = p_purchase_id for update;
  if not found then
    raise exception 'purchase not found' using errcode = 'P0002';
  end if;
  if not public.has_business_role(v_purchase.business_id, array['owner', 'manager']::public.member_role[]) then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  if v_purchase.status <> 'draft' then
    raise exception 'only draft purchases can be received' using errcode = '22023';
  end if;

  for v_item in
    select * from public.supplier_purchase_items where purchase_id = p_purchase_id
  loop
    update public.products
    set stock_quantity = stock_quantity + v_item.quantity
    where id = v_item.product_id
    returning stock_quantity into v_after;

    insert into public.stock_movements
      (business_id, product_id, movement_type, quantity_delta, quantity_after,
       unit_cost_paise, reference_type, reference_id, created_by)
    values
      (v_purchase.business_id, v_item.product_id, 'purchase', v_item.quantity, v_after,
       v_item.unit_cost_paise, 'supplier_purchase', p_purchase_id, v_user);
  end loop;

  update public.supplier_purchases
  set status = 'received', received_at = now()
  where id = p_purchase_id;

  perform public.log_audit(
    v_purchase.business_id, v_user, 'purchase.received', 'supplier_purchase', p_purchase_id,
    jsonb_build_object('total_paise', v_purchase.total_paise)
  );
end;
$$;

revoke execute on function public.receive_supplier_purchase(uuid) from public, anon;
grant execute on function public.receive_supplier_purchase(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Customer payment -> reduces outstanding balance, records the ledger entry
-- ---------------------------------------------------------------------------
create or replace function public.record_customer_payment(
  p_customer_id uuid,
  p_amount_paise bigint,
  p_method public.payment_method default 'cash',
  p_reference text default null,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_customer public.customers%rowtype;
  v_payment_id uuid;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select * into v_customer from public.customers where id = p_customer_id for update;
  if not found then
    raise exception 'customer not found' using errcode = 'P0002';
  end if;
  if not public.has_business_role(v_customer.business_id, array['owner', 'manager', 'cashier']::public.member_role[]) then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  if not public.business_has_access(v_customer.business_id) then
    raise exception 'subscription required' using errcode = 'P0003';
  end if;
  if p_amount_paise is null or p_amount_paise <= 0 then
    raise exception 'amount must be positive' using errcode = '22023';
  end if;
  if p_amount_paise > v_customer.outstanding_balance_paise then
    raise exception 'payment exceeds the outstanding balance' using errcode = 'P0007';
  end if;

  update public.customers
  set outstanding_balance_paise = outstanding_balance_paise - p_amount_paise
  where id = p_customer_id;

  insert into public.payments
    (business_id, direction, method, amount_paise, customer_id, reference, notes, created_by)
  values
    (v_customer.business_id, 'received', p_method, p_amount_paise, p_customer_id,
     p_reference, p_notes, v_user)
  returning id into v_payment_id;

  perform public.log_audit(
    v_customer.business_id, v_user, 'customer.payment_received', 'customer', p_customer_id,
    jsonb_build_object('amount_paise', p_amount_paise, 'method', p_method)
  );

  return v_payment_id;
end;
$$;

revoke execute on function public.record_customer_payment(uuid, bigint, public.payment_method, text, text) from public, anon;
grant execute on function public.record_customer_payment(uuid, bigint, public.payment_method, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Supplier payment -> records money paid out against the supplier ledger
-- ---------------------------------------------------------------------------
create or replace function public.record_supplier_payment(
  p_supplier_id uuid,
  p_amount_paise bigint,
  p_method public.payment_method default 'cash',
  p_reference text default null,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_supplier public.suppliers%rowtype;
  v_balance bigint;
  v_payment_id uuid;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select * into v_supplier from public.suppliers where id = p_supplier_id for update;
  if not found then
    raise exception 'supplier not found' using errcode = 'P0002';
  end if;
  if not public.has_business_role(v_supplier.business_id, array['owner', 'manager']::public.member_role[]) then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  if not public.business_has_access(v_supplier.business_id) then
    raise exception 'subscription required' using errcode = 'P0003';
  end if;
  if p_amount_paise is null or p_amount_paise <= 0 then
    raise exception 'amount must be positive' using errcode = '22023';
  end if;

  select
    v_supplier.opening_balance_paise
    + coalesce((select sum(total_paise - paid_paise) from public.supplier_purchases
                where supplier_id = p_supplier_id and status = 'received'), 0)
    - coalesce((select sum(amount_paise) from public.supplier_payments
                where supplier_id = p_supplier_id), 0)
  into v_balance;

  if p_amount_paise > greatest(v_balance, 0) then
    raise exception 'payment exceeds the pending supplier balance' using errcode = 'P0007';
  end if;

  insert into public.supplier_payments
    (business_id, supplier_id, amount_paise, method, reference, notes, created_by)
  values
    (v_supplier.business_id, p_supplier_id, p_amount_paise, p_method, p_reference, p_notes, v_user)
  returning id into v_payment_id;

  insert into public.payments
    (business_id, direction, method, amount_paise, supplier_id, reference, notes, created_by)
  values
    (v_supplier.business_id, 'paid', p_method, p_amount_paise, p_supplier_id,
     p_reference, p_notes, v_user);

  perform public.log_audit(
    v_supplier.business_id, v_user, 'supplier.payment_made', 'supplier', p_supplier_id,
    jsonb_build_object('amount_paise', p_amount_paise, 'method', p_method)
  );

  return v_payment_id;
end;
$$;

revoke execute on function public.record_supplier_payment(uuid, bigint, public.payment_method, text, text) from public, anon;
grant execute on function public.record_supplier_payment(uuid, bigint, public.payment_method, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Order status history - written by trigger, cannot be forged by clients
-- ---------------------------------------------------------------------------
create or replace function public.log_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_events (order_id, business_id, from_status, to_status, created_by)
    values (new.id, new.business_id, null, new.status, auth.uid());
    return new;
  end if;

  if new.status <> old.status then
    insert into public.order_events (order_id, business_id, from_status, to_status, created_by)
    values (new.id, new.business_id, old.status, new.status, auth.uid());
  end if;
  return new;
end;
$$;

create trigger orders_log_status
after insert or update of status on public.orders
for each row execute function public.log_order_status_change();

-- ---------------------------------------------------------------------------
-- Generic audit trigger for sensitive tables (ids only, no row contents)
-- ---------------------------------------------------------------------------
create or replace function public.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row jsonb;
  v_business_id uuid;
  v_entity_id uuid;
begin
  if tg_op = 'DELETE' then
    v_row := to_jsonb(old);
  else
    v_row := to_jsonb(new);
  end if;

  if v_row ? 'business_id' and nullif(v_row ->> 'business_id', '') is not null then
    v_business_id := (v_row ->> 'business_id')::uuid;
  elsif tg_table_name = 'businesses' then
    v_business_id := (v_row ->> 'id')::uuid;
  end if;

  v_entity_id := nullif(v_row ->> 'id', '')::uuid;

  insert into public.audit_logs (business_id, actor_id, action, entity_type, entity_id)
  values (
    v_business_id,
    auth.uid(),
    tg_table_name || '.' || lower(tg_op),
    tg_table_name,
    v_entity_id
  );

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger audit_businesses
after update or delete on public.businesses
for each row execute function public.audit_row_change();

create trigger audit_business_members
after insert or update or delete on public.business_members
for each row execute function public.audit_row_change();

create trigger audit_products
after insert or update or delete on public.products
for each row execute function public.audit_row_change();

create trigger audit_sales
after insert or update or delete on public.sales
for each row execute function public.audit_row_change();

create trigger audit_sale_refunds
after insert on public.sale_refunds
for each row execute function public.audit_row_change();

create trigger audit_expenses
after insert or update or delete on public.expenses
for each row execute function public.audit_row_change();

create trigger audit_payments
after insert on public.payments
for each row execute function public.audit_row_change();

create trigger audit_supplier_payments
after insert on public.supplier_payments
for each row execute function public.audit_row_change();

create trigger audit_subscriptions
after insert or update on public.subscriptions
for each row execute function public.audit_row_change();
