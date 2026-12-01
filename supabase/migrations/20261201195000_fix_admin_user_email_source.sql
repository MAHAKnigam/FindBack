-- Fix admin user directory: email addresses live in auth.users, not profiles.
create or replace function public.get_admin_users()
returns table (
  user_id uuid,
  full_name text,
  email text,
  role text
)
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and lower(p.role::text) = 'admin'
  ) then
    raise exception 'Administrator access is required.';
  end if;

  return query
  select p.id,
         coalesce(nullif(trim(p.full_name), ''), 'FindBack user'),
         u.email::text,
         p.role::text
  from public.profiles p
  left join auth.users u on u.id = p.id
  order by lower(coalesce(p.full_name, '')), lower(coalesce(u.email, ''));
end;
$$;

revoke all on function public.get_admin_users() from public;
grant execute on function public.get_admin_users() to authenticated;
