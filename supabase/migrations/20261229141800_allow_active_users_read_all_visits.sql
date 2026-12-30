drop policy if exists "Technicians and admins can read permitted visits" on public.visits;

create policy "Active users and admins can read all visits"
  on public.visits for select
  to authenticated
  using ((select public.is_active_user()));

drop policy if exists "Active owners and admins can read visit assets" on storage.objects;

create policy "Active users and admins can read visit assets"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'visit-assets'
    and (select public.is_active_user())
  );
