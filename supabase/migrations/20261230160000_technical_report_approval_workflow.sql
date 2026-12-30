alter table public.technical_visit_reports
  add column status text not null default 'pending'
    check (status in ('pending', 'changes_requested', 'approved')),
  add column approval_feedback text,
  add column approved_by uuid references public.profiles (id),
  add column approved_by_name text,
  add column approved_at timestamptz,
  add column manager_signature text;

update public.technical_visit_reports
set payload = (payload - 'signatureGerencia')
  || jsonb_build_object(
    'data',
    coalesce(payload -> 'data', '{}'::jsonb) - 'assinanteGerencia'
  );

drop policy if exists "Owners update own technical reports" on public.technical_visit_reports;

create policy "Owners update open technical reports"
  on public.technical_visit_reports for update
  to authenticated
  using (
    owner_id = (select auth.uid())
    and (select public.is_active_user())
    and status = 'changes_requested'
  )
  with check (
    owner_id = (select auth.uid())
    and (select public.is_active_user())
    and status = 'pending'
  );

create policy "Admins update technical report workflow"
  on public.technical_visit_reports for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Owners and admins delete technical reports" on public.technical_visit_reports;

create policy "Owners and admins delete returned technical reports"
  on public.technical_visit_reports for delete
  to authenticated
  using (
    status = 'changes_requested'
    and (
      (owner_id = (select auth.uid()) and (select public.is_active_user()))
      or (select public.is_admin())
    )
  );

revoke update on public.technical_visit_reports from authenticated;
grant update (
  payload,
  updated_at,
  status,
  approval_feedback,
  approved_by,
  approved_by_name,
  approved_at,
  manager_signature
) on public.technical_visit_reports to authenticated;

create or replace function public.enforce_technical_report_approval_workflow()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  admin_user boolean := (select public.is_admin());
  payload_changed boolean;
  workflow_changed boolean;
begin
  if (new.payload ? 'signatureGerencia')
    or (coalesce(new.payload -> 'data', '{}'::jsonb) ? 'assinanteGerencia') then
    raise exception 'A assinatura e o nome da gerência só podem ser registrados pela aprovação administrativa.';
  end if;

  if tg_op = 'INSERT' then
    if new.status <> 'pending'
      or new.approval_feedback is not null
      or new.approved_by is not null
      or new.approved_by_name is not null
      or new.approved_at is not null
      or new.manager_signature is not null then
      raise exception 'Um relatório novo deve aguardar aprovação.';
    end if;
    return new;
  end if;

  payload_changed := new.payload is distinct from old.payload;
  workflow_changed :=
    row(
      new.status,
      new.approval_feedback,
      new.approved_by,
      new.approved_by_name,
      new.approved_at,
      new.manager_signature
    ) is distinct from row(
      old.status,
      old.approval_feedback,
      old.approved_by,
      old.approved_by_name,
      old.approved_at,
      old.manager_signature
    );

  if old.status = 'approved' then
    raise exception 'Relatórios aprovados estão finalizados e não podem ser alterados.';
  end if;

  if admin_user then
    if workflow_changed then
      if old.status = 'changes_requested'
        and new.status = 'pending'
        and new.owner_id = auth.uid()
        and payload_changed
        and new.approval_feedback is null
        and new.approved_by is null
        and new.approved_by_name is null
        and new.approved_at is null
        and new.manager_signature is null then
        return new;
      end if;

      if payload_changed or old.status <> 'pending' then
        raise exception 'A decisão administrativa deve ser feita sobre o relatório pendente sem alterar seu conteúdo.';
      end if;

      if new.status = 'changes_requested' then
        if length(trim(coalesce(new.approval_feedback, ''))) = 0
          or new.approved_by is not null
          or new.approved_by_name is not null
          or new.approved_at is not null
          or new.manager_signature is not null then
          raise exception 'Informe as alterações necessárias para devolver o relatório.';
        end if;
      elsif new.status = 'approved' then
        if new.manager_signature !~ '^data:image/png;base64,[A-Za-z0-9+/=]+$' then
          raise exception 'A assinatura do gerente é obrigatória para aprovar o relatório.';
        end if;
        new.approval_feedback := null;
        new.approved_by := auth.uid();
        select coalesce(nullif(display_name, ''), email)
          into new.approved_by_name
          from public.profiles
          where id = auth.uid();
        new.approved_at := now();
      else
        raise exception 'Transição de aprovação inválida.';
      end if;
    elsif payload_changed and new.owner_id <> auth.uid() then
      raise exception 'Administradores não podem alterar o conteúdo de relatórios de outros técnicos.';
    end if;
  elsif workflow_changed then
    if old.status <> 'changes_requested'
      or new.status <> 'pending'
      or not payload_changed
      or new.approval_feedback is not null
      or new.approved_by is not null
      or new.approved_by_name is not null
      or new.approved_at is not null
      or new.manager_signature is not null then
      raise exception 'Somente um relatório devolvido pode ser editado e reenviado.';
    end if;
  end if;

  return new;
end;
$$;

create trigger enforce_technical_report_approval_workflow
  before insert or update on public.technical_visit_reports
  for each row execute procedure public.enforce_technical_report_approval_workflow();
