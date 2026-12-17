-- ============================================================================
-- KAVERIA · 0005_finance_ops
-- Expenses, the payments ledger, staff tasks and notifications.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Expense categories and expenses
-- ---------------------------------------------------------------------------
create table public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now(),
  unique (business_id, name),
  unique (id, business_id)
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  category_id uuid,
  category_name text not null,
  amount_paise bigint not null check (amount_paise > 0),
  method public.payment_method not null default 'cash',
  is_paid boolean not null default true,
  paid_at timestamptz,
  supplier_id uuid,
  reference text,
  notes text,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, business_id),
  constraint expenses_category_fk
    foreign key (category_id, business_id)
    references public.expense_categories (id, business_id) on delete set null (category_id),
  constraint expenses_supplier_fk
    foreign key (supplier_id, business_id)
    references public.suppliers (id, business_id) on delete set null (supplier_id)
);

create index expenses_business_idx on public.expenses (business_id, created_at desc);

create trigger expenses_set_updated_at
before update on public.expenses
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Payments ledger - every movement of money in or out of the business
-- (customer settlements, supplier payments, expense payments).
-- sale_payments remains the itemised record attached to a bill.
-- ---------------------------------------------------------------------------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  direction public.payment_direction not null,
  method public.payment_method not null,
  amount_paise bigint not null check (amount_paise > 0),
  customer_id uuid,
  supplier_id uuid,
  sale_id uuid,
  expense_id uuid,
  reference text,
  notes text,
  paid_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  constraint payments_party_check check (
    customer_id is not null or supplier_id is not null or sale_id is not null or expense_id is not null
  ),
  constraint payments_customer_fk
    foreign key (customer_id, business_id)
    references public.customers (id, business_id) on delete set null (customer_id),
  constraint payments_supplier_fk
    foreign key (supplier_id, business_id)
    references public.suppliers (id, business_id) on delete set null (supplier_id),
  constraint payments_sale_fk
    foreign key (sale_id, business_id)
    references public.sales (id, business_id) on delete set null (sale_id),
  constraint payments_expense_fk
    foreign key (expense_id, business_id)
    references public.expenses (id, business_id) on delete set null (expense_id)
);

create index payments_business_idx on public.payments (business_id, paid_at desc);
create index payments_customer_idx on public.payments (business_id, customer_id);
create index payments_supplier_idx on public.payments (business_id, supplier_id);

-- ---------------------------------------------------------------------------
-- Tasks
-- ---------------------------------------------------------------------------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text,
  assigned_to uuid references auth.users (id) on delete set null,
  status public.task_status not null default 'open',
  priority public.task_priority not null default 'medium',
  due_date date,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (id, business_id)
);

create index tasks_business_idx on public.tasks (business_id, status, created_at desc);
create index tasks_assignee_idx on public.tasks (assigned_to) where status in ('open', 'in_progress');

create trigger tasks_set_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

-- A task can only be assigned to an active member of the same business.
create or replace function public.validate_task_assignee()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.assigned_to is not null then
    if not exists (
      select 1 from public.business_members
      where business_id = new.business_id
        and user_id = new.assigned_to
        and status = 'active'
    ) then
      raise exception 'assignee is not an active member of this business'
        using errcode = 'P0006';
    end if;
  end if;
  return new;
end;
$$;

create trigger tasks_validate_assignee
before insert or update of assigned_to, business_id on public.tasks
for each row execute function public.validate_task_assignee();

-- ---------------------------------------------------------------------------
-- Notifications - per-user inbox
-- ---------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  type public.notification_type not null default 'system',
  title text not null check (char_length(title) between 1 and 200),
  body text,
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_idx
  on public.notifications (user_id, created_at desc);
create index notifications_unread_idx
  on public.notifications (user_id) where read_at is null;
