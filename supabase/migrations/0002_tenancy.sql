-- ============================================================================
-- KAVERIA · 0002_tenancy
-- Businesses, memberships, invitations and the helper functions that every
-- Row Level Security policy relies on.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Businesses - the tenant boundary. Every business record points here.
-- ---------------------------------------------------------------------------
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  created_by uuid not null references auth.users (id),
  currency text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  timezone text not null default 'Asia/Kolkata',
  phone text check (phone is null or char_length(phone) <= 20),
  email text check (email is null or char_length(email) <= 254),
  address text check (address is null or char_length(address) <= 500),
  gstin text check (gstin is null or char_length(gstin) <= 20),
  invoice_prefix text not null default 'INV' check (char_length(invoice_prefix) between 1 and 12),
  tax_percent numeric(5, 2) not null default 0 check (tax_percent >= 0 and tax_percent <= 100),
  tax_inclusive boolean not null default false,
  low_stock_default numeric(12, 3) not null default 5 check (low_stock_default >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index businesses_created_by_idx on public.businesses (created_by);

create trigger businesses_set_updated_at
before update on public.businesses
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Memberships - who can access which business and with what role
-- ---------------------------------------------------------------------------
create table public.business_members (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null default 'staff',
  status public.member_status not null default 'active',
  invited_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, user_id)
);

create index business_members_user_idx
  on public.business_members (user_id) where status = 'active';
create index business_members_business_idx on public.business_members (business_id);

create trigger business_members_set_updated_at
before update on public.business_members
for each row execute function public.set_updated_at();

-- A business must always keep at least one active owner.
create or replace function public.protect_last_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_remaining integer;
begin
  if old.role = 'owner' and old.status = 'active' then
    if tg_op = 'DELETE' then
      select count(*) into v_remaining
      from public.business_members
      where business_id = old.business_id
        and role = 'owner' and status = 'active' and id <> old.id;
      if v_remaining = 0 then
        raise exception 'a business must keep at least one active owner'
          using errcode = 'P0005';
      end if;
      return old;
    end if;

    if new.role <> 'owner' or new.status <> 'active' then
      select count(*) into v_remaining
      from public.business_members
      where business_id = old.business_id
        and role = 'owner' and status = 'active' and id <> old.id;
      if v_remaining = 0 then
        raise exception 'a business must keep at least one active owner'
          using errcode = 'P0005';
      end if;
    end if;
  end if;
  return new;
end;
$$;

create trigger business_members_protect_last_owner
before update or delete on public.business_members
for each row execute function public.protect_last_owner();

-- ---------------------------------------------------------------------------
-- Invitations - one pending invitation per email and business
-- ---------------------------------------------------------------------------
create table public.business_invitations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  email text not null check (position('@' in email) > 1 and char_length(email) <= 254),
  role public.member_role not null default 'staff' check (role <> 'owner'),
  token text not null unique
    default (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')),
  invited_by uuid not null references auth.users (id),
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index business_invitations_business_idx on public.business_invitations (business_id);
create unique index business_invitations_pending_unique
  on public.business_invitations (business_id, lower(email))
  where accepted_at is null and revoked_at is null;

-- ---------------------------------------------------------------------------
-- RLS helper functions
--
-- These are SECURITY DEFINER so that a policy on business_members can check
-- business_members without infinite recursion. search_path is pinned to
-- prevent function hijacking. Execute is granted to authenticated only.
-- ---------------------------------------------------------------------------
create or replace function public.is_business_member(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.business_members
    where business_id = p_business_id
      and user_id = auth.uid()
      and status = 'active'
  );
$$;

create or replace function public.business_role(p_business_id uuid)
returns public.member_role
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.business_members
  where business_id = p_business_id
    and user_id = auth.uid()
    and status = 'active'
  limit 1;
$$;

create or replace function public.has_business_role(
  p_business_id uuid,
  p_roles public.member_role[]
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.business_members
    where business_id = p_business_id
      and user_id = auth.uid()
      and status = 'active'
      and role = any (p_roles)
  );
$$;

revoke execute on function public.is_business_member(uuid) from public, anon;
revoke execute on function public.business_role(uuid) from public, anon;
revoke execute on function public.has_business_role(uuid, public.member_role[]) from public, anon;

grant execute on function public.is_business_member(uuid) to authenticated;
grant execute on function public.business_role(uuid) to authenticated;
grant execute on function public.has_business_role(uuid, public.member_role[]) to authenticated;
