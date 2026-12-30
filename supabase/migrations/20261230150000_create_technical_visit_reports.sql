create table public.technical_visit_reports (
  id uuid primary key default gen_random_uuid(),
  external_id text not null,
  owner_id uuid not null references public.profiles (id) on delete restrict,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, external_id)
);

create index technical_visit_reports_owner_updated_idx
  on public.technical_visit_reports (owner_id, updated_at desc);

alter table public.technical_visit_reports enable row level security;

create policy "Users read own technical reports; admins read all"
  on public.technical_visit_reports for select
  to authenticated
  using (
    (owner_id = (select auth.uid()) and (select public.is_active_user()))
    or (select public.is_admin())
  );

create policy "Active users create own technical reports"
  on public.technical_visit_reports for insert
  to authenticated
  with check (owner_id = (select auth.uid()) and (select public.is_active_user()));

create policy "Owners update own technical reports"
  on public.technical_visit_reports for update
  to authenticated
  using (owner_id = (select auth.uid()) and (select public.is_active_user()))
  with check (owner_id = (select auth.uid()) and (select public.is_active_user()));

create policy "Owners and admins delete technical reports"
  on public.technical_visit_reports for delete
  to authenticated
  using (
    (owner_id = (select auth.uid()) and (select public.is_active_user()))
    or (select public.is_admin())
  );

grant select, insert, update, delete on public.technical_visit_reports to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'technical-report-assets',
  'technical-report-assets',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "Owners and admins read technical report assets"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'technical-report-assets'
    and (
      (split_part(name, '/', 1) = (select auth.uid())::text and (select public.is_active_user()))
      or (select public.is_admin())
    )
  );

create policy "Active owners upload technical report assets"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'technical-report-assets'
    and split_part(name, '/', 1) = (select auth.uid())::text
    and (select public.is_active_user())
  );

create policy "Owners and admins delete technical report assets"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'technical-report-assets'
    and (
      (split_part(name, '/', 1) = (select auth.uid())::text and (select public.is_active_user()))
      or (select public.is_admin())
    )
  );
