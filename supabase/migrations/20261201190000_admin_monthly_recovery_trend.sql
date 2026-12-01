-- Monthly report and completed-handover trend for the admin dashboard.
create or replace function public.get_admin_monthly_recovery_trend(
  p_from_date date default null,
  p_to_date date default null
)
returns table (
  month_start date,
  lost_reports bigint,
  found_reports bigint,
  completed_handovers bigint
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_start date;
  v_end date;
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and lower(p.role::text) = 'admin'
  ) then
    raise exception 'Administrator access is required.';
  end if;

  if p_from_date is not null and p_to_date is not null and p_from_date > p_to_date then
    raise exception 'Start date must be on or before end date.';
  end if;

  v_start := date_trunc('month', coalesce(p_from_date, current_date - interval '5 months'))::date;
  v_end := date_trunc('month', coalesce(p_to_date, current_date))::date;

  return query
  select
    months.month_start::date,
    (select count(*) from public.item_reports r
      where r.report_type::text = 'lost'
        and r.date_lost_found >= months.month_start::date
        and r.date_lost_found < (months.month_start + interval '1 month')::date
        and (p_from_date is null or r.date_lost_found >= p_from_date)
        and (p_to_date is null or r.date_lost_found <= p_to_date)),
    (select count(*) from public.item_reports r
      where r.report_type::text = 'found'
        and r.date_lost_found >= months.month_start::date
        and r.date_lost_found < (months.month_start + interval '1 month')::date
        and (p_from_date is null or r.date_lost_found >= p_from_date)
        and (p_to_date is null or r.date_lost_found <= p_to_date)),
    (select count(*) from public.handovers h
      where h.completed_at is not null
        and h.completed_at >= months.month_start
        and h.completed_at < (months.month_start + interval '1 month')
        and (p_from_date is null or h.completed_at::date >= p_from_date)
        and (p_to_date is null or h.completed_at::date <= p_to_date))
  from generate_series(v_start::timestamp, v_end::timestamp, interval '1 month') as months(month_start)
  order by months.month_start;
end;
$$;

revoke all on function public.get_admin_monthly_recovery_trend(date, date) from public;
grant execute on function public.get_admin_monthly_recovery_trend(date, date) to authenticated;
