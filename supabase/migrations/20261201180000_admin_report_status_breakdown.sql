-- Admin-only breakdown of item report statuses, with optional lost/found date filters.
create or replace function public.get_admin_report_status_breakdown(
  p_from_date date default null,
  p_to_date date default null
)
returns table (
  report_type text,
  report_status text,
  report_count bigint
)
language plpgsql
security definer
set search_path = public
as $$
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

  return query
  select
    r.report_type::text,
    r.status::text,
    count(*)::bigint
  from public.item_reports r
  where (p_from_date is null or r.date_lost_found >= p_from_date)
    and (p_to_date is null or r.date_lost_found <= p_to_date)
  group by r.report_type, r.status
  order by r.report_type, r.status;
end;
$$;

revoke all on function public.get_admin_report_status_breakdown(date, date) from public;
grant execute on function public.get_admin_report_status_breakdown(date, date) to authenticated;
