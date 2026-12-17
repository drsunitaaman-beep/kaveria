-- ============================================================================
-- KAVERIA · 0014_operations
-- Supplier balance ledger and profile relationships for PostgREST joins.
-- ============================================================================

-- Allow embedding profile names from memberships and tasks.
alter table public.business_members
  add constraint business_members_profile_fk
  foreign key (user_id) references public.profiles (id) on delete cascade;

alter table public.tasks
  add constraint tasks_assignee_profile_fk
  foreign key (assigned_to) references public.profiles (id) on delete set null;

-- One row per supplier with the money currently owed to them:
-- opening balance + received purchases not yet paid - payments made.
create or replace function public.supplier_balances(p_business_id uuid)
returns table (
  supplier_id uuid,
  supplier_name text,
  opening_paise bigint,
  purchased_paise bigint,
  paid_paise bigint,
  balance_paise bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not public.is_business_member(p_business_id) then
    raise exception 'permission denied' using errcode = '42501';
  end if;

  return query
    select
      s.id,
      s.name,
      s.opening_balance_paise,
      coalesce(p.purchased, 0)::bigint,
      coalesce(pay.paid, 0)::bigint,
      (s.opening_balance_paise + coalesce(p.purchased, 0) - coalesce(pay.paid, 0))::bigint
    from public.suppliers s
    left join (
      select supplier_id, sum(total_paise - paid_paise) as purchased
      from public.supplier_purchases
      where business_id = p_business_id and status = 'received'
      group by supplier_id
    ) p on p.supplier_id = s.id
    left join (
      select supplier_id, sum(amount_paise) as paid
      from public.supplier_payments
      where business_id = p_business_id
      group by supplier_id
    ) pay on pay.supplier_id = s.id
    where s.business_id = p_business_id and not s.is_archived
    order by s.name;
end;
$$;

revoke execute on function public.supplier_balances(uuid) from public, anon;
grant execute on function public.supplier_balances(uuid) to authenticated;
