-- ============================================================================
-- KAVERIA · 0013_integrity
-- Stock can only change through the audited functions, and opening stock
-- is recorded as a movement automatically.
-- ============================================================================

-- When a product is created with an opening quantity, write the matching
-- 'opening' movement so the stock ledger always explains the current stock.
create or replace function public.log_opening_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.stock_quantity > 0 then
    insert into public.stock_movements
      (business_id, product_id, movement_type, quantity_delta, quantity_after, reason, created_by)
    values
      (new.business_id, new.id, 'opening', new.stock_quantity, new.stock_quantity,
       'opening stock', auth.uid());
  end if;
  return new;
end;
$$;

create trigger products_log_opening_stock
after insert on public.products
for each row execute function public.log_opening_stock();

-- Direct UPDATE of products.stock_quantity is rejected unless the calling
-- transaction is one of the stock functions (which set kaveria.stock_write).
create or replace function public.guard_direct_stock_update()
returns trigger
language plpgsql
as $$
begin
  if new.stock_quantity is distinct from old.stock_quantity
     and coalesce(current_setting('kaveria.stock_write', true), '') <> 'on' then
    raise exception 'stock changes must go through the stock functions'
      using errcode = 'P0008';
  end if;
  return new;
end;
$$;

create trigger products_guard_stock
before update of stock_quantity on public.products
for each row execute function public.guard_direct_stock_update();
