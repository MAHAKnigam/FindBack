-- Admin analytics overview. All counts are computed in the database.
create or replace function public.get_admin_analytics()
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

  return query
  select
    (select count(*) from public.profiles),
    (select count(*) from public.item_reports where report_type = 'lost'),
    (select count(*) from public.item_reports where report_type = 'found'),
    (select count(*) from public.claims where status::text = 'pending'),
    (select count(*) from public.moderation_reports where status::text = 'pending'),
    (select count(*) from public.handovers where completed_at is not null);
end;
$$;

revoke all on function public.get_admin_analytics() from public;
grant execute on function public.get_admin_analytics() to authenticated;
