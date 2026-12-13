-- BUILDTRACK: tenant-scoped vehicle build tracker for Lemon Tree
create table if not exists public.buildtrack_projects (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  make text,
  model text,
  year integer,
  budget numeric(12,2) not null default 0 check (budget >= 0),
  target_date date,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.buildtrack_tasks (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid not null references public.buildtrack_projects(id) on delete cascade,
  title text not null,
  category text not null default 'Other',
  notes text,
  is_done boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.buildtrack_parts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid not null references public.buildtrack_projects(id) on delete cascade,
  name text not null,
  quantity integer not null default 1 check (quantity > 0),
  status text not null default 'Needed' check (status in ('In stock','Ordered','Needed','Installed')),
  cost_each numeric(12,2) not null default 0 check (cost_each >= 0),
  supplier text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.buildtrack_expenses (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid not null references public.buildtrack_projects(id) on delete cascade,
  description text not null,
  amount numeric(12,2) not null check (amount > 0),
  spent_on date not null default current_date,
  category text not null default 'Other',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.buildtrack_journal (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid not null references public.buildtrack_projects(id) on delete cascade,
  title text not null,
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists buildtrack_projects_org_idx on public.buildtrack_projects(org_id);
create index if not exists buildtrack_tasks_project_idx on public.buildtrack_tasks(project_id);
create index if not exists buildtrack_parts_project_idx on public.buildtrack_parts(project_id);
create index if not exists buildtrack_expenses_project_idx on public.buildtrack_expenses(project_id);
create index if not exists buildtrack_journal_project_idx on public.buildtrack_journal(project_id);

alter table public.buildtrack_projects enable row level security;
alter table public.buildtrack_tasks enable row level security;
alter table public.buildtrack_parts enable row level security;
alter table public.buildtrack_expenses enable row level security;
alter table public.buildtrack_journal enable row level security;

create policy "Lemon Tree members read buildtrack projects" on public.buildtrack_projects for select to authenticated
using (org_id = 'e6ec8064-0f6a-4dee-9a87-4d672d6a659d'::uuid and exists (
  select 1 from public.user_profiles up where up.id = (select auth.uid())
  and coalesce(up.org_id,up.organization_id) = org_id
));
create policy "Lemon Tree managers create buildtrack projects" on public.buildtrack_projects for insert to authenticated
with check (org_id = 'e6ec8064-0f6a-4dee-9a87-4d672d6a659d'::uuid and exists (
  select 1 from public.user_profiles up where up.id = (select auth.uid())
  and coalesce(up.org_id,up.organization_id) = org_id
  and up.role in ('Administrator','Supervisor','Team Leader','Super Admin','Platform Super Admin')
));
create policy "Lemon Tree managers update buildtrack projects" on public.buildtrack_projects for update to authenticated
using (org_id = 'e6ec8064-0f6a-4dee-9a87-4d672d6a659d'::uuid and exists (
  select 1 from public.user_profiles up where up.id = (select auth.uid())
  and coalesce(up.org_id,up.organization_id) = org_id
  and up.role in ('Administrator','Supervisor','Team Leader','Super Admin','Platform Super Admin')
))
with check (org_id = 'e6ec8064-0f6a-4dee-9a87-4d672d6a659d'::uuid and exists (
  select 1 from public.user_profiles up where up.id = (select auth.uid())
  and coalesce(up.org_id,up.organization_id) = org_id
  and up.role in ('Administrator','Supervisor','Team Leader','Super Admin','Platform Super Admin')
));
create policy "Lemon Tree managers delete buildtrack projects" on public.buildtrack_projects for delete to authenticated
using (org_id = 'e6ec8064-0f6a-4dee-9a87-4d672d6a659d'::uuid and exists (
  select 1 from public.user_profiles up where up.id = (select auth.uid())
  and coalesce(up.org_id,up.organization_id) = org_id
  and up.role in ('Administrator','Supervisor','Super Admin','Platform Super Admin')
));

do $$
declare tbl text;
begin
  foreach tbl in array array['buildtrack_tasks','buildtrack_parts','buildtrack_expenses','buildtrack_journal'] loop
    execute format('create policy %I on public.%I for select to authenticated using (org_id = %L::uuid and exists (select 1 from public.user_profiles up where up.id = (select auth.uid()) and coalesce(up.org_id,up.organization_id) = org_id))',
      'Lemon Tree read '||tbl, tbl, 'e6ec8064-0f6a-4dee-9a87-4d672d6a659d');
    execute format('create policy %I on public.%I for insert to authenticated with check (org_id = %L::uuid and exists (select 1 from public.user_profiles up where up.id = (select auth.uid()) and coalesce(up.org_id,up.organization_id) = org_id and up.role in (''Administrator'',''Supervisor'',''Team Leader'',''Super Admin'',''Platform Super Admin'')))',
      'Lemon Tree managers insert '||tbl, tbl, 'e6ec8064-0f6a-4dee-9a87-4d672d6a659d');
    execute format('create policy %I on public.%I for update to authenticated using (org_id = %L::uuid and exists (select 1 from public.user_profiles up where up.id = (select auth.uid()) and coalesce(up.org_id,up.organization_id) = org_id and up.role in (''Administrator'',''Supervisor'',''Team Leader'',''Super Admin'',''Platform Super Admin''))) with check (org_id = %L::uuid and exists (select 1 from public.user_profiles up where up.id = (select auth.uid()) and coalesce(up.org_id,up.organization_id) = org_id and up.role in (''Administrator'',''Supervisor'',''Team Leader'',''Super Admin'',''Platform Super Admin'')))',
      'Lemon Tree managers update '||tbl, tbl, 'e6ec8064-0f6a-4dee-9a87-4d672d6a659d', 'e6ec8064-0f6a-4dee-9a87-4d672d6a659d');
    execute format('create policy %I on public.%I for delete to authenticated using (org_id = %L::uuid and exists (select 1 from public.user_profiles up where up.id = (select auth.uid()) and coalesce(up.org_id,up.organization_id) = org_id and up.role in (''Administrator'',''Supervisor'',''Super Admin'',''Platform Super Admin'')))',
      'Lemon Tree managers delete '||tbl, tbl, 'e6ec8064-0f6a-4dee-9a87-4d672d6a659d');
  end loop;
end $$;

grant select, insert, update, delete on public.buildtrack_projects, public.buildtrack_tasks, public.buildtrack_parts, public.buildtrack_expenses, public.buildtrack_journal to authenticated;
