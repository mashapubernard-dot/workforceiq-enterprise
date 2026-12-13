-- Allow all authenticated Lemon Tree tenant roles, including Employee,
-- to create, update and delete BUILDTRACK records. SELECT remains tenant-scoped.
DO $$
DECLARE
  t text;
  p text;
  predicate text := $policy$
    (org_id = 'e6ec8064-0f6a-4dee-9a87-4d672d6a659d'::uuid
     AND EXISTS (
       SELECT 1 FROM public.user_profiles up
       WHERE up.id = auth.uid()
         AND COALESCE(up.org_id, up.organization_id) = 'e6ec8064-0f6a-4dee-9a87-4d672d6a659d'::uuid
         AND up.role = ANY (ARRAY[
           'Employee'::app_role, 'Administrator'::app_role,
           'Supervisor'::app_role, 'Team Leader'::app_role,
           'Super Admin'::app_role, 'Platform Super Admin'::app_role
         ])
     ))
  $policy$;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'buildtrack_projects','buildtrack_tasks','buildtrack_parts',
    'buildtrack_expenses','buildtrack_journal'
  ] LOOP
    EXECUTE format('ALTER POLICY buildtrack_lemon_tree_insert ON public.%I WITH CHECK %s', t, predicate);
    EXECUTE format('ALTER POLICY buildtrack_lemon_tree_delete ON public.%I USING %s', t, predicate);
    EXECUTE format('ALTER POLICY buildtrack_lemon_tree_update ON public.%I USING %s WITH CHECK %s', t, predicate, predicate);
  END LOOP;
END $$;