-- ============================================================================
-- KAVERIA · 0001_foundation
-- Extensions, enums, shared helper functions and the profiles table.
-- Apply with: supabase db push   (or the SQL editor for a new project)
-- ============================================================================

-- gen_random_uuid() is built into PostgreSQL 13+.
-- gen_random_bytes is avoided entirely: invitation tokens use two UUIDs.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.member_role as enum ('owner', 'manager', 'cashier', 'staff');
create type public.member_status as enum ('invited', 'active', 'suspended');

create type public.product_status as enum ('active', 'archived');

create type public.stock_movement_type as enum (
  'opening', 'sale', 'sale_cancel', 'purchase', 'purchase_cancel',
  'return', 'damage', 'adjustment'
);

create type public.sale_status as enum ('completed', 'cancelled', 'refunded', 'partially_refunded');

create type public.payment_method as enum ('cash', 'upi', 'card', 'bank_transfer', 'other');
create type public.payment_direction as enum ('received', 'paid');

create type public.order_type as enum ('pickup', 'delivery');
create type public.order_status as enum ('pending', 'preparing', 'ready', 'completed', 'cancelled');

create type public.purchase_status as enum ('draft', 'received', 'cancelled');

create type public.plan_id as enum ('normal', 'pro', 'expert');
create type public.subscription_status as enum (
  'trialing', 'active', 'payment_pending', 'cancelled', 'expired'
);

create type public.task_status as enum ('open', 'in_progress', 'done', 'cancelled');
create type public.task_priority as enum ('low', 'medium', 'high');

create type public.notification_type as enum (
  'low_stock', 'order', 'payment', 'subscription', 'task', 'security', 'system'
);

create type public.email_status as enum ('queued', 'sent', 'failed');

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------

-- Converts arbitrary text into a URL-safe slug: "Sharma General Store" ->
-- "sharma-general-store".
create or replace function public.slugify(p_text text)
returns text
language sql
immutable
as $$
  select trim(both '-' from regexp_replace(lower(coalesce(p_text, '')), '[^a-z0-9]+', '-', 'g'));
$$;

-- Keeps updated_at columns honest on every update.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles - one row per authenticated user, mirroring auth.users
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (full_name is null or char_length(full_name) <= 120),
  phone text check (phone is null or char_length(phone) <= 20),
  avatar_url text,
  locale text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Creates a profile automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

