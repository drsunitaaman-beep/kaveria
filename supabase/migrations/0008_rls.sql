-- ============================================================================
-- KAVERIA · 0008_rls
-- Row Level Security for every table.
--
-- Rules of the system:
--   * SELECT  -> active members of the business (unless a table is more
--                sensitive, e.g. billing history is owner-only).
--   * WRITE   -> only through role-checked policies or SECURITY DEFINER
--                functions (sales, stock, payments).
--   * No policy -> no access (default deny for anon and for users).
--
-- Helper functions are SECURITY DEFINER with a pinned search_path (0002).
-- ============================================================================

-- Helper aliases used below:
--   member  = is_business_member(business_id)
--   admin   = has_business_role(business_id, ['owner','manager'])
--   owner   = has_business_role(business_id, ['owner'])

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Businesses
-- Creation happens only via create_business_with_owner() (0009) so that the
-- owner membership and trial always exist together.
-- ---------------------------------------------------------------------------
alter table public.businesses enable row level security;

create policy "businesses_select_member" on public.businesses
  for select to authenticated using ((select public.is_business_member(id)));

create policy "businesses_update_admin" on public.businesses
  for update to authenticated
  using ((select public.has_business_role(id, array['owner','manager']::public.member_role[])))
  with check ((select public.has_business_role(id, array['owner','manager']::public.member_role[])));

create policy "businesses_delete_owner" on public.businesses
  for delete to authenticated
  using ((select public.has_business_role(id, array['owner']::public.member_role[])));

-- ---------------------------------------------------------------------------
-- Memberships & invitations
-- ---------------------------------------------------------------------------
alter table public.business_members enable row level security;

create policy "business_members_select" on public.business_members
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.is_business_member(business_id))
  );

create policy "business_members_insert_admin" on public.business_members
  for insert to authenticated
  with check ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));

create policy "business_members_update_owner" on public.business_members
  for update to authenticated
  using ((select public.has_business_role(business_id, array['owner']::public.member_role[])))
  with check ((select public.has_business_role(business_id, array['owner']::public.member_role[])));

create policy "business_members_delete_owner" on public.business_members
  for delete to authenticated
  using (
    (select public.has_business_role(business_id, array['owner']::public.member_role[]))
    -- A user may leave a business themselves (the last-owner trigger still
    -- protects the business).
    or user_id = (select auth.uid())
  );

alter table public.business_invitations enable row level security;

create policy "business_invitations_select_admin" on public.business_invitations
  for select to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));

create policy "business_invitations_insert_admin" on public.business_invitations
  for insert to authenticated
  with check (
    (select public.has_business_role(business_id, array['owner','manager']::public.member_role[]))
    and invited_by = (select auth.uid())
  );

create policy "business_invitations_update_admin" on public.business_invitations
  for update to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])))
  with check ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));

create policy "business_invitations_delete_admin" on public.business_invitations
  for delete to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));

-- ---------------------------------------------------------------------------
-- Inventory
-- ---------------------------------------------------------------------------
alter table public.product_categories enable row level security;

create policy "product_categories_select_member" on public.product_categories
  for select to authenticated using ((select public.is_business_member(business_id)));
create policy "product_categories_insert_admin" on public.product_categories
  for insert to authenticated
  with check ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));
create policy "product_categories_update_admin" on public.product_categories
  for update to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])))
  with check ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));
create policy "product_categories_delete_admin" on public.product_categories
  for delete to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));

alter table public.suppliers enable row level security;

create policy "suppliers_select_member" on public.suppliers
  for select to authenticated using ((select public.is_business_member(business_id)));
create policy "suppliers_insert_admin" on public.suppliers
  for insert to authenticated
  with check ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));
create policy "suppliers_update_admin" on public.suppliers
  for update to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])))
  with check ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));
create policy "suppliers_delete_owner" on public.suppliers
  for delete to authenticated
  using ((select public.has_business_role(business_id, array['owner']::public.member_role[])));

alter table public.products enable row level security;

create policy "products_select_member" on public.products
  for select to authenticated using ((select public.is_business_member(business_id)));
create policy "products_insert_admin" on public.products
  for insert to authenticated
  with check ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));
create policy "products_update_admin" on public.products
  for update to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])))
  with check ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));
create policy "products_delete_owner" on public.products
  for delete to authenticated
  using ((select public.has_business_role(business_id, array['owner']::public.member_role[])));

alter table public.stock_movements enable row level security;

create policy "stock_movements_select_member" on public.stock_movements
  for select to authenticated using ((select public.is_business_member(business_id)));
-- No INSERT/UPDATE/DELETE policies: written only by SECURITY DEFINER
-- functions, so the ledger cannot be tampered with from the client.

alter table public.supplier_purchases enable row level security;

create policy "supplier_purchases_select_member" on public.supplier_purchases
  for select to authenticated using ((select public.is_business_member(business_id)));
create policy "supplier_purchases_insert_admin" on public.supplier_purchases
  for insert to authenticated
  with check ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));
create policy "supplier_purchases_update_admin" on public.supplier_purchases
  for update to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])))
  with check ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));
create policy "supplier_purchases_delete_owner" on public.supplier_purchases
  for delete to authenticated
  using ((select public.has_business_role(business_id, array['owner']::public.member_role[])));

alter table public.supplier_purchase_items enable row level security;

create policy "supplier_purchase_items_select_member" on public.supplier_purchase_items
  for select to authenticated using ((select public.is_business_member(business_id)));
create policy "supplier_purchase_items_insert_admin" on public.supplier_purchase_items
  for insert to authenticated
  with check ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));
create policy "supplier_purchase_items_delete_admin" on public.supplier_purchase_items
  for delete to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));

alter table public.supplier_payments enable row level security;

create policy "supplier_payments_select_admin" on public.supplier_payments
  for select to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));
-- Writes go through record_supplier_payment() only.

-- ---------------------------------------------------------------------------
-- Customers
-- ---------------------------------------------------------------------------
alter table public.customers enable row level security;

create policy "customers_select_member" on public.customers
  for select to authenticated using ((select public.is_business_member(business_id)));
create policy "customers_insert_staff" on public.customers
  for insert to authenticated
  with check ((select public.has_business_role(business_id, array['owner','manager','cashier']::public.member_role[])));
create policy "customers_update_staff" on public.customers
  for update to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager','cashier']::public.member_role[])))
  with check ((select public.has_business_role(business_id, array['owner','manager','cashier']::public.member_role[])));
create policy "customers_delete_admin" on public.customers
  for delete to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));

-- ---------------------------------------------------------------------------
-- Sales - the only write path is create_sale()/cancel_sale()/refund_sale()
-- ---------------------------------------------------------------------------
alter table public.invoice_counters enable row level security;

create policy "invoice_counters_select_member" on public.invoice_counters
  for select to authenticated using ((select public.is_business_member(business_id)));

alter table public.sales enable row level security;

create policy "sales_select_member" on public.sales
  for select to authenticated using ((select public.is_business_member(business_id)));

alter table public.sale_items enable row level security;

create policy "sale_items_select_member" on public.sale_items
  for select to authenticated using ((select public.is_business_member(business_id)));

alter table public.sale_payments enable row level security;

create policy "sale_payments_select_member" on public.sale_payments
  for select to authenticated using ((select public.is_business_member(business_id)));

alter table public.sale_refunds enable row level security;

create policy "sale_refunds_select_member" on public.sale_refunds
  for select to authenticated using ((select public.is_business_member(business_id)));

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------
alter table public.orders enable row level security;

create policy "orders_select_member" on public.orders
  for select to authenticated using ((select public.is_business_member(business_id)));
create policy "orders_insert_staff" on public.orders
  for insert to authenticated
  with check ((select public.has_business_role(business_id, array['owner','manager','cashier']::public.member_role[])));
create policy "orders_update_staff" on public.orders
  for update to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager','cashier']::public.member_role[])))
  with check ((select public.has_business_role(business_id, array['owner','manager','cashier']::public.member_role[])));
create policy "orders_delete_admin" on public.orders
  for delete to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));

alter table public.order_items enable row level security;

create policy "order_items_select_member" on public.order_items
  for select to authenticated using ((select public.is_business_member(business_id)));
create policy "order_items_insert_staff" on public.order_items
  for insert to authenticated
  with check ((select public.has_business_role(business_id, array['owner','manager','cashier']::public.member_role[])));
create policy "order_items_delete_staff" on public.order_items
  for delete to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager','cashier']::public.member_role[])));

alter table public.order_events enable row level security;

create policy "order_events_select_member" on public.order_events
  for select to authenticated using ((select public.is_business_member(business_id)));
-- Events are written by a definer trigger so history cannot be forged.

-- ---------------------------------------------------------------------------
-- Expenses & payments ledger
-- ---------------------------------------------------------------------------
alter table public.expense_categories enable row level security;

create policy "expense_categories_select_admin" on public.expense_categories
  for select to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));
create policy "expense_categories_insert_admin" on public.expense_categories
  for insert to authenticated
  with check ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));
create policy "expense_categories_delete_admin" on public.expense_categories
  for delete to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));

alter table public.expenses enable row level security;

create policy "expenses_select_admin" on public.expenses
  for select to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));
create policy "expenses_insert_admin" on public.expenses
  for insert to authenticated
  with check ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));
create policy "expenses_update_admin" on public.expenses
  for update to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])))
  with check ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));
create policy "expenses_delete_admin" on public.expenses
  for delete to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));

alter table public.payments enable row level security;

create policy "payments_select_admin" on public.payments
  for select to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));
-- Writes go through record_customer_payment() / record_supplier_payment().

-- ---------------------------------------------------------------------------
-- Tasks & notifications
-- ---------------------------------------------------------------------------
alter table public.tasks enable row level security;

create policy "tasks_select_member" on public.tasks
  for select to authenticated using ((select public.is_business_member(business_id)));
create policy "tasks_insert_manager" on public.tasks
  for insert to authenticated
  with check ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));
create policy "tasks_update_manager_or_assignee" on public.tasks
  for update to authenticated
  using (
    (select public.has_business_role(business_id, array['owner','manager']::public.member_role[]))
    or assigned_to = (select auth.uid())
  )
  with check (
    (select public.has_business_role(business_id, array['owner','manager']::public.member_role[]))
    or assigned_to = (select auth.uid())
  );
create policy "tasks_delete_manager" on public.tasks
  for delete to authenticated
  using ((select public.has_business_role(business_id, array['owner','manager']::public.member_role[])));

alter table public.notifications enable row level security;

create policy "notifications_select_own" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
-- No insert policy: notifications are created by business functions and the
-- service role only.

-- ---------------------------------------------------------------------------
-- Subscription & billing
-- ---------------------------------------------------------------------------
alter table public.subscriptions enable row level security;

create policy "subscriptions_select_member" on public.subscriptions
  for select to authenticated using ((select public.is_business_member(business_id)));
-- Writes only from verified payment webhooks (service role) or billing functions.

alter table public.subscription_events enable row level security;

create policy "subscription_events_select_owner" on public.subscription_events
  for select to authenticated
  using ((select public.has_business_role(business_id, array['owner']::public.member_role[])));

alter table public.subscription_payments enable row level security;

create policy "subscription_payments_select_owner" on public.subscription_payments
  for select to authenticated
  using ((select public.has_business_role(business_id, array['owner']::public.member_role[])));

alter table public.payment_webhook_events enable row level security;
-- Intentionally no policies: service role only.

-- ---------------------------------------------------------------------------
-- Audit & email logs
-- ---------------------------------------------------------------------------
alter table public.audit_logs enable row level security;

create policy "audit_logs_select_admin" on public.audit_logs
  for select to authenticated
  using (
    business_id is not null
    and (select public.has_business_role(business_id, array['owner','manager']::public.member_role[]))
  );

alter table public.email_events enable row level security;

create policy "email_events_select_own" on public.email_events
  for select to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Table privileges: anonymous visitors never query business tables.
-- RLS policies still apply on top of these grants.
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
