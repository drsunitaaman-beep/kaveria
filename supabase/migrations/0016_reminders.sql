-- ============================================================================
-- KAVERIA · 0016_reminders
-- Tracking columns so trial/renewal reminder emails are sent exactly once.
-- ============================================================================

alter table public.subscriptions
  add column if not exists trial_reminder_sent_at timestamptz,
  add column if not exists renewal_reminder_sent_at timestamptz;

comment on column public.subscriptions.trial_reminder_sent_at is
  'When the "trial ending" email was sent (set by the reminders cron).';
comment on column public.subscriptions.renewal_reminder_sent_at is
  'When the "renewal soon" email was sent (reset when a new period starts).';
