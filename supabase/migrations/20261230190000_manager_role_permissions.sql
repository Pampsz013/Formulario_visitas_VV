alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('admin', 'manager', 'technician'));

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
      and active
  );
$$;

drop policy if exists "Users can read their own profile; admins can read all"
  on public.profiles;

create policy "Users read own profile; admins read all"
  on public.profiles for select
  to authenticated
  using (
    id = (select auth.uid())
    or (select public.is_super_admin())
  );

drop policy if exists "Admins can update profiles"
  on public.profiles;

create policy "Only admins can update profiles"
  on public.profiles for update
  to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role in ('admin', 'manager')
      and active
  );
$$;

create or replace function public.get_technical_report_owner_names(requested_owner_ids uuid[])
returns table (id uuid, display_name text)
language sql
stable
security definer
set search_path = public
as $$
  select profile.id, profile.display_name
  from public.profiles as profile
  where (select public.is_admin())
    and profile.id = any(requested_owner_ids)
    and exists (
      select 1
      from public.technical_visit_reports as report
      where report.owner_id = profile.id
    );
$$;

revoke all on function public.get_technical_report_owner_names(uuid[]) from public;
grant execute on function public.get_technical_report_owner_names(uuid[]) to authenticated;
