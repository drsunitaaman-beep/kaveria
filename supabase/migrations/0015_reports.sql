-- ============================================================================
-- KAVERIA · 0015_reports
-- Range report for the Reports page and CSV export.
-- ============================================================================

create or replace function public.sales_report(
  p_business_id uuid,
  p_from timestamptz,
  p_to timestamptz
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_tz text;
  v_result jsonb;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not public.is_business_member(p_business_id) then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  if p_from is null or p_to is null or p_from >= p_to then
    raise exception 'invalid date range' using errcode = '22023';
  end if;
  if p_to - p_from > interval '366 days' then
    raise exception 'date range is too large' using errcode = '22023';
  end if;

  select timezone into v_tz from public.businesses where id = p_business_id;
  v_tz := coalesce(v_tz, 'Asia/Kolkata');

  select jsonb_build_object(
    'sales_count', (
      select count(*) from public.sales
      where business_id = p_business_id and status = 'completed'
        and created_at >= p_from and created_at < p_to
    ),
    'gross_paise', coalesce((
      select sum(total_paise) from public.sales
      where business_id = p_business_id and status = 'completed'
        and created_at >= p_from and created_at < p_to
    ), 0),
    'tax_paise', coalesce((
      select sum(tax_paise) from public.sales
      where business_id = p_business_id and status = 'completed'
        and created_at >= p_from and created_at < p_to
    ), 0),
    'discount_paise', coalesce((
      select sum(discount_paise) from public.sales
      where business_id = p_business_id and status = 'completed'
        and created_at >= p_from and created_at < p_to
    ), 0),
    'refund_paise', coalesce((
      select sum(amount_paise) from public.sale_refunds
      where business_id = p_business_id
        and refunded_at >= p_from and refunded_at < p_to
    ), 0),
    'expense_paise', coalesce((
      select sum(amount_paise) from public.expenses
      where business_id = p_business_id
        and created_at >= p_from and created_at < p_to
    ), 0),
    'outstanding_paise', coalesce((
      select sum(outstanding_balance_paise) from public.customers
      where business_id = p_business_id
    ), 0),
    'top_products', coalesce((
      select jsonb_agg(to_jsonb(t) order by t.revenue_paise desc) from (
        select
          si.product_name,
          sum(si.quantity)::numeric(14, 3) as quantity,
          sum(si.line_total_paise)::bigint as revenue_paise
        from public.sale_items si
        join public.sales s on s.id = si.sale_id
        where si.business_id = p_business_id
          and s.status = 'completed'
          and s.created_at >= p_from and s.created_at < p_to
        group by si.product_name
        limit 10
      ) t
    ), '[]'::jsonb),
    'daily', coalesce((
      select jsonb_agg(to_jsonb(d) order by d.day) from (
        select
          days.day_local::date as day,
          coalesce(sum(s.total_paise), 0)::bigint as total_paise,
          count(s.id)::bigint as sales_count,
          coalesce(sum(s.tax_paise), 0)::bigint as tax_paise
        from (
          select generate_series(
            date_trunc('day', p_from at time zone v_tz),
            date_trunc('day', (p_to - interval '1 second') at time zone v_tz),
            interval '1 day'
          ) as day_local
        ) days
        left join public.sales s
          on s.business_id = p_business_id
         and s.status = 'completed'
         and s.created_at >= days.day_local at time zone v_tz
         and s.created_at < (days.day_local + interval '1 day') at time zone v_tz
        group by days.day_local
      ) d
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

revoke execute on function public.sales_report(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.sales_report(uuid, timestamptz, timestamptz) to authenticated;
