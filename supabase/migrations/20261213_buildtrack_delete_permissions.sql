-- Align BUILDTRACK delete permissions with the in-app Team Leader controls.
drop policy if exists "Lemon Tree managers delete buildtrack projects" on public.buildtrack_projects;
create policy "Lemon Tree managers delete buildtrack projects"
on public.buildtrack_projects for delete to authenticated
using (
  org_id = 'e6ec8064-0f6a-4dee-9a87-4d672d6a659d'::uuid
  and exists (
    select 1 from public.user_profiles up
    where up.id = (select auth.uid())
      and coalesce(up.org_id, up.organization_id) = org_id
      and up.role in ('Administrator','Supervisor','Team Leader','Super Admin','Platform Super Admin')
  )
);
drop policy if exists "Lemon Tree managers delete buildtrack_tasks" on public.buildtrack_tasks;
create policy "Lemon Tree managers delete buildtrack_tasks"
on public.buildtrack_tasks for delete to authenticated
using (
  org_id = 'e6ec8064-0f6a-4dee-9a87-4d672d6a659d'::uuid
  and exists (
    select 1 from public.user_profiles up
    where up.id = (select auth.uid())
      and coalesce(up.org_id, up.organization_id) = org_id
      and up.role in ('Administrator','Supervisor','Team Leader','Super Admin','Platform Super Admin')
  )
);
drop policy if exists "Lemon Tree managers delete buildtrack_parts" on public.buildtrack_parts;
create policy "Lemon Tree managers delete buildtrack_parts"
on public.buildtrack_parts for delete to authenticated
using (
  org_id = 'e6ec8064-0f6a-4dee-9a87-4d672d6a659d'::uuid
  and exists (
    select 1 from public.user_profiles up
    where up.id = (select auth.uid())
      and coalesce(up.org_id, up.organization_id) = org_id
      and up.role in ('Administrator','Supervisor','Team Leader','Super Admin','Platform Super Admin')
  )
);
drop policy if exists "Lemon Tree managers delete buildtrack_expenses" on public.buildtrack_expenses;
create policy "Lemon Tree managers delete buildtrack_expenses"
on public.buildtrack_expenses for delete to authenticated
using (
  org_id = 'e6ec8064-0f6a-4dee-9a87-4d672d6a659d'::uuid
  and exists (
    select 1 from public.user_profiles up
    where up.id = (select auth.uid())
      and coalesce(up.org_id, up.organization_id) = org_id
      and up.role in ('Administrator','Supervisor','Team Leader','Super Admin','Platform Super Admin')
  )
);
drop policy if exists "Lemon Tree managers delete buildtrack_journal" on public.buildtrack_journal;
create policy "Lemon Tree managers delete buildtrack_journal"
on public.buildtrack_journal for delete to authenticated
using (
  org_id = 'e6ec8064-0f6a-4dee-9a87-4d672d6a659d'::uuid
  and exists (
    select 1 from public.user_profiles up
    where up.id = (select auth.uid())
      and coalesce(up.org_id, up.organization_id) = org_id
      and up.role in ('Administrator','Supervisor','Team Leader','Super Admin','Platform Super Admin')
  )
);
