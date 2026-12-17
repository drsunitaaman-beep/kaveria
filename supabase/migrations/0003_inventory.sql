-- ============================================================================
-- KAVERIA · 0003_inventory
-- Categories, suppliers, products, auditable stock movements, purchases.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Product categories
-- ---------------------------------------------------------------------------
create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  description text check (description is null or char_length(description) <= 500),
  created_at timestamptz not null default now(),
  unique (business_id, name),
  unique (id, business_id)
);

-- ---------------------------------------------------------------------------
-- Suppliers
-- ---------------------------------------------------------------------------
create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  contact_name text,
  phone text check (phone is null or char_length(phone) <= 20),
  email text check (email is null or char_length(email) <= 254),
  address text,
  notes text,
  opening_balance_paise bigint not null default 0 check (opening_balance_paise >= 0),
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, business_id)
);

create index suppliers_business_idx on public.suppliers (business_id) where not is_archived;

create trigger suppliers_set_updated_at
before update on public.suppliers
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Products
-- All money is integer PAISE. Stock supports decimals (e.g. 1.5 kg).
-- ---------------------------------------------------------------------------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  category_id uuid,
  supplier_id uuid,
  name text not null check (char_length(name) between 1 and 200),
  sku text check (sku is null or char_length(sku) <= 64),
  barcode text check (barcode is null or char_length(barcode) <= 64),
  description text,
  image_path text,
  unit text not null default 'pcs' check (char_length(unit) between 1 and 16),
  purchase_price_paise bigint not null default 0 check (purchase_price_paise >= 0),
  selling_price_paise bigint not null check (selling_price_paise >= 0),
  stock_quantity numeric(12, 3) not null default 0 check (stock_quantity >= 0),
  low_stock_threshold numeric(12, 3) not null default 5 check (low_stock_threshold >= 0),
  status public.product_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, business_id),
  constraint products_category_fk
    foreign key (category_id, business_id)
    references public.product_categories (id, business_id) on delete set null (category_id),
  constraint products_supplier_fk
    foreign key (supplier_id, business_id)
    references public.suppliers (id, business_id) on delete set null (supplier_id)
);

create index products_business_idx on public.products (business_id) where status = 'active';
create index products_category_idx on public.products (category_id);
create unique index products_business_sku_unique
  on public.products (business_id, lower(sku)) where sku is not null;
create unique index products_business_barcode_unique
  on public.products (business_id, barcode) where barcode is not null;
create index products_low_stock_idx
  on public.products (business_id) where status = 'active' and stock_quantity <= low_stock_threshold;

create trigger products_set_updated_at
before update on public.products
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Stock movements - append-only ledger of every stock change
-- Rows are written only by the SECURITY DEFINER functions in 0009.
-- ---------------------------------------------------------------------------
create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  product_id uuid not null,
  movement_type public.stock_movement_type not null,
  quantity_delta numeric(12, 3) not null check (quantity_delta <> 0),
  quantity_after numeric(12, 3) not null check (quantity_after >= 0),
  unit_cost_paise bigint check (unit_cost_paise is null or unit_cost_paise >= 0),
  reference_type text,
  reference_id uuid,
  reason text,
  notes text,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  constraint stock_movements_product_fk
    foreign key (product_id, business_id)
    references public.products (id, business_id) on delete cascade
);

create index stock_movements_product_idx
  on public.stock_movements (business_id, product_id, created_at desc);
create index stock_movements_reference_idx
  on public.stock_movements (business_id, reference_type, reference_id);

-- ---------------------------------------------------------------------------
-- Supplier purchases
-- ---------------------------------------------------------------------------
create table public.supplier_purchases (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  supplier_id uuid not null,
  purchase_number text not null,
  status public.purchase_status not null default 'draft',
  total_paise bigint not null default 0 check (total_paise >= 0),
  paid_paise bigint not null default 0 check (paid_paise >= 0),
  notes text,
  created_by uuid references auth.users (id),
  received_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, purchase_number),
  unique (id, business_id),
  constraint supplier_purchases_supplier_fk
    foreign key (supplier_id, business_id)
    references public.suppliers (id, business_id)
);

create index supplier_purchases_business_idx
  on public.supplier_purchases (business_id, created_at desc);

create trigger supplier_purchases_set_updated_at
before update on public.supplier_purchases
for each row execute function public.set_updated_at();

create table public.supplier_purchase_items (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null,
  business_id uuid not null references public.businesses (id) on delete cascade,
  product_id uuid not null,
  quantity numeric(12, 3) not null check (quantity > 0),
  unit_cost_paise bigint not null check (unit_cost_paise >= 0),
  line_total_paise bigint generated always as (round(unit_cost_paise * quantity)::bigint) stored,
  constraint supplier_purchase_items_purchase_fk
    foreign key (purchase_id, business_id)
    references public.supplier_purchases (id, business_id) on delete cascade,
  constraint supplier_purchase_items_product_fk
    foreign key (product_id, business_id)
    references public.products (id, business_id)
);

create index supplier_purchase_items_purchase_idx on public.supplier_purchase_items (purchase_id);

-- ---------------------------------------------------------------------------
-- Supplier payments (money paid out to suppliers)
-- ---------------------------------------------------------------------------
create table public.supplier_payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  supplier_id uuid not null,
  purchase_id uuid,
  amount_paise bigint not null check (amount_paise > 0),
  method public.payment_method not null default 'cash',
  reference text,
  notes text,
  paid_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  constraint supplier_payments_supplier_fk
    foreign key (supplier_id, business_id)
    references public.suppliers (id, business_id),
  constraint supplier_payments_purchase_fk
    foreign key (purchase_id, business_id)
    references public.supplier_purchases (id, business_id)
);

create index supplier_payments_business_idx
  on public.supplier_payments (business_id, supplier_id, paid_at desc);
