-- ============================================================================
-- KAVERIA · 0007_audit_email
-- Append-only audit log and transactional email log.
-- ============================================================================

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.businesses (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null check (char_length(action) between 1 and 120),
  entity_type text,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_logs_business_idx
  on public.audit_logs (business_id, created_at desc);
create index audit_logs_actor_idx
  on public.audit_logs (actor_id, created_at desc);
create index audit_logs_action_idx
  on public.audit_logs (business_id, action);

-- Audit rows are append-only. No user-facing UPDATE or DELETE policies exist;
-- only SECURITY DEFINER triggers and the service role write here.

create table public.email_events (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.businesses (id) on delete set null,
  user_id uuid references auth.users (id) on delete set null,
  to_email text not null,
  template text not null,
  subject text,
  provider_message_id text,
  status public.email_status not null default 'queued',
  error_code text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index email_events_user_idx on public.email_events (user_id, created_at desc);
create index email_events_business_idx on public.email_events (business_id, created_at desc);
