drop policy if exists "Owners and admins delete returned technical reports"
  on public.technical_visit_reports;

create policy "Admins delete technical reports"
  on public.technical_visit_reports for delete
  to authenticated
  using ((select public.is_admin()));
