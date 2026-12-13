-- Correct tenant membership checks for BUILDTRACK.
-- Qualify the tenant comparison with the fixed Lemon Tree organization ID;
-- the previous unqualified org_id could resolve to user_profiles.org_id.
do $$
declare
  tbl text;
  pol record;
  tenant_id constant uuid := 'e6ec8064-0f6a-4dee-9a87-4d672d6a659d';
begin
  foreach tbl in array array[
    'buildtrack_projects',
    'buildtrack_tasks',
    'buildtrack_parts',
    'buildtrack_expenses',
    'buildtrack_journal'
  ] loop
    for pol in
      select policyname
      from pg_policies
      where schemaname = 'public' and tablename = tbl
    loop
      execute format('drop policy %I on public.%I', pol.policyname, tbl);
    end loop;

    execute format(
      'create policy %I on public.%I for select to authenticated using (
        org_id = %L::uuid
        and exists (
          select 1 from public.user_profiles up
          where up.id = (select auth.uid())
            and coalesce(up.org_id, up.organization_id) = %L::uuid
        )
      )',
      'buildtrack_lemon_tree_select', tbl, tenant_id, tenant_id
    );

    execute format(
      'create policy %I on public.%I for insert to authenticated with check (
        org_id = %L::uuid
        and exists (
          select 1 from public.user_profiles up
          where up.id = (select auth.uid())
            and coalesce(up.org_id, up.organization_id) = %L::uuid
            and up.role in (''Administrator'',''Supervisor'',''Team Leader'',''Super Admin'',''Platform Super Admin'')
        )
      )',
      'buildtrack_lemon_tree_insert', tbl, tenant_id, tenant_id
    );

    execute format(
      'create policy %I on public.%I for update to authenticated using (
        org_id = %L::uuid
        and exists (
          select 1 from public.user_profiles up
          where up.id = (select auth.uid())
            and coalesce(up.org_id, up.organization_id) = %L::uuid
            and up.role in (''Administrator'',''Supervisor'',''Team Leader'',''Super Admin'',''Platform Super Admin'')
        )
      ) with check (
        org_id = %L::uuid
        and exists (
          select 1 from public.user_profiles up
          where up.id = (select auth.uid())
            and coalesce(up.org_id, up.organization_id) = %L::uuid
            and up.role in (''Administrator'',''Supervisor'',''Team Leader'',''Super Admin'',''Platform Super Admin'')
        )
      )',
      'buildtrack_lemon_tree_update', tbl, tenant_id, tenant_id, tenant_id, tenant_id
    );

    execute format(
      'create policy %I on public.%I for delete to authenticated using (
        org_id = %L::uuid
        and exists (
          select 1 from public.user_profiles up
          where up.id = (select auth.uid())
            and coalesce(up.org_id, up.organization_id) = %L::uuid
            and up.role in (''Administrator'',''Supervisor'',''Team Leader'',''Super Admin'',''Platform Super Admin'')
        )
      )',
      'buildtrack_lemon_tree_delete', tbl, tenant_id, tenant_id
    );
  end loop;
end $$;
