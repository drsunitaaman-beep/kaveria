-- ============================================================================
-- KAVERIA · 0006_billing
-- Subscriptions, the 7-day trial, billing events, subscription payments and
-- idempotent payment webhook events.
-- ============================================================================

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  plan_id public.plan_id not null default 'normal',
  status public.subscription_status not null default 'trialing',
  trial_ends_at timestamptz not null default (now() + interval '7 days'),
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  provider text,
  provider_subscription_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subscriptions_business_idx
  on public.subscriptions (business_id, created_at desc);

-- Only one open subscription per business. A cancelled subscription keeps
-- its row until the paid period ends and it becomes 'expired'.
create unique index subscriptions_one_open_per_business
  on public.subscriptions (business_id)
  where status in ('trialing', 'active', 'payment_pending', 'cancelled');

create trigger subscriptions_set_updated_at
before update on public.subscriptions
for each row execute function public.set_updated_at();

-- History of everything that happened to a subscription.
create table public.subscription_events (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid references public.subscriptions (id) on delete cascade,
  business_id uuid not null references public.businesses (id) on delete cascade,
  event_type text not null check (char_length(event_type) between 1 and 80),
  payload jsonb not null default '{}'::jsonb,
  actor_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index subscription_events_subscription_idx
  on public.subscription_events (subscription_id, created_at desc);

-- Payments for the KAVERIA subscription itself (separate from shop payments).
create table public.subscription_payments (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid references public.subscriptions (id) on delete set null,
  business_id uuid not null references public.businesses (id) on delete cascade,
  amount_paise bigint not null check (amount_paise > 0),
  currency text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  provider text not null,
  provider_payment_id text not null,
  status text not null default 'created'
    check (status in ('created', 'paid', 'failed', 'refunded')),
  paid_at timestamptz,
  receipt_url text,
  created_at timestamptz not null default now(),
  -- Idempotency: a provider payment can only be recorded once.
  unique (provider, provider_payment_id)
);

create index subscription_payments_business_idx
  on public.subscription_payments (business_id, created_at desc);

-- Raw webhook events, stored before processing, unique per provider event id.
-- This is what makes webhook handling replay-safe: a duplicate delivery is
-- recognised by (provider, event_id) and ignored.
create table public.payment_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  event_type text,
  payload jsonb not null,
  signature_verified boolean not null default false,
  status text not null default 'received'
    check (status in ('received', 'processed', 'failed', 'ignored')),
  error text,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (provider, event_id)
);

-- ---------------------------------------------------------------------------
-- Access check used by server code and business RPCs.
-- Trial or a paid period that has not ended grants access.
-- ---------------------------------------------------------------------------
create or replace function public.business_has_access(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.subscriptions s
    where s.business_id = p_business_id
      and (
        (s.status in ('active', 'payment_pending', 'cancelled')
          and s.current_period_end > now())
        or s.trial_ends_at > now()
      )
  );
$$;

revoke execute on function public.business_has_access(uuid) from public, anon;
grant execute on function public.business_has_access(uuid) to authenticated;
