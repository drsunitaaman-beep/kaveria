-- ============================================================================
-- KAVERIA · 0012_reporting
-- Database-computed dashboard summary. One authorised RPC instead of many
-- round trips, with "today" calculated in the business's own timezone.
-- ============================================================================

create or replace function public.dashboard_summary(p_business_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_tz text;
  v_today_start timestamptz;
  v_month_start timestamptz;
  v_result jsonb;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not public.is_business_member(p_business_id) then
    raise exception 'permission denied' using errcode = '42501';
  end if;

  select timezone into v_tz from public.businesses where id = p_business_id;
  v_tz := coalesce(v_tz, 'Asia/Kolkata');

  -- Start of today/month in the business's timezone, as a UTC timestamp.
  v_today_start := date_trunc('day', now() at time zone v_tz) at time zone v_tz;
  v_month_start := date_trunc('month', now() at time zone v_tz) at time zone v_tz;

  select jsonb_build_object(
    'today_sales_paise', coalesce((
      select sum(total_paise) from public.sales
      where business_id = p_business_id and status = 'completed' and created_at >= v_today_start
    ), 0),
    'today_sales_count', (
      select count(*) from public.sales
      where business_id = p_business_id and status = 'completed' and created_at >= v_today_start
    ),
    'month_sales_paise', coalesce((
      select sum(total_paise) from public.sales
      where business_id = p_business_id and status = 'completed' and created_at >= v_month_start
    ), 0),
    'total_revenue_paise', coalesce((
      select sum(total_paise) from public.sales
      where business_id = p_business_id and status in ('completed', 'partially_refunded', 'refunded')
    ), 0) - coalesce((
      select sum(amount_paise) from public.sale_refunds where business_id = p_business_id
    ), 0),
    'product_count', (
      select count(*) from public.products
      where business_id = p_business_id and status = 'active'
    ),
    'low_stock_count', (
      select count(*) from public.products
      where business_id = p_business_id and status = 'active'
        and stock_quantity <= low_stock_threshold
    ),
    'pending_orders', (
      select count(*) from public.orders
      where business_id = p_business_id and status in ('pending', 'preparing', 'ready')
    ),
    'customer_count', (
      select count(*) from public.customers
      where business_id = p_business_id and not is_archived
    ),
    'outstanding_paise', coalesce((
      select sum(outstanding_balance_paise) from public.customers
      where business_id = p_business_id
    ), 0),
    'unread_notifications', (
      select count(*) from public.notifications
      where business_id = p_business_id and user_id = v_user and read_at is null
    ),
    'recent_sales', coalesce((
      select jsonb_agg(to_jsonb(r)) from (
        select id, invoice_number, total_paise, status, created_at
        from public.sales
        where business_id = p_business_id
        order by created_at desc
        limit 8
      ) r
    ), '[]'::jsonb),
    'daily_series', coalesce((
      select jsonb_agg(to_jsonb(d) order by d.day) from (
        select
          days.day_local::date as day,
          coalesce(sum(s.total_paise), 0)::bigint as total_paise,
          count(s.id)::bigint as sales_count
        from (
          select generate_series(
            date_trunc('day', now() at time zone v_tz) - interval '6 days',
            date_trunc('day', now() at time zone v_tz),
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

revoke execute on function public.dashboard_summary(uuid) from public, anon;
grant execute on function public.dashboard_summary(uuid) to authenticated;
