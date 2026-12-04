-- Date-filtered admin analytics. Report totals use date_lost_found;
-- user, pending-work and completed-handover totals remain all-time counts.
create or replace function public.get_admin_analytics_filtered(
  p_from_date date,
  p_to_date date
)
returns table (
  total_users bigint,
  lost_reports bigint,
  found_reports bigint,
  pending_claims bigint,
  pending_moderation bigint,
  completed_handovers bigint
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
    (select count(*) from public.profiles),
    (select count(*) from public.item_reports
      where report_type = 'lost'
        and (p_from_date is null or date_lost_found >= p_from_date)
        and (p_to_date is null or date_lost_found <= p_to_date)),
    (select count(*) from public.item_reports
      where report_type = 'found'
        and (p_from_date is null or date_lost_found >= p_from_date)
        and (p_to_date is null or date_lost_found <= p_to_date)),
    (select count(*) from public.claims where status::text = 'pending'),
    (select count(*) from public.moderation_reports where status::text = 'pending'),
    (select count(*) from public.handovers where completed_at is not null);
end;
$$;

revoke all on function public.get_admin_analytics_filtered(date, date) from public;
grant execute on function public.get_admin_analytics_filtered(date, date) to authenticated;
