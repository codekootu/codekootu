-- =====================================================================
-- Code Kootu — Public Projects (run ONCE in Supabase SQL Editor)
-- Safe to re-run. Does NOT touch your existing `projects` table.
-- =====================================================================

create table if not exists public.public_projects (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null unique references public.ideas(id) on delete cascade,
  title text not null,
  description text not null,
  wing text,
  category text,
  idea_status text not null,
  is_visible boolean not null default true,
  github_url text check (github_url is null or github_url ~* '^https?://'),
  demo_url   text check (demo_url   is null or demo_url   ~* '^https?://'),
  tech_stack text[] not null default '{}',
  credits jsonb not null default '[]'::jsonb,
  report_markdown text check (report_markdown is null or length(report_markdown) <= 60000),
  prototype_html  text check (prototype_html  is null or length(prototype_html)  <= 200000),
  generated_at timestamptz,
  approved_at timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.public_project_private (
  project_id uuid primary key references public.public_projects(id) on delete cascade,
  app_description text check (app_description is null or length(app_description) <= 20000),
  source_code     text check (source_code     is null or length(source_code)     <= 120000),
  updated_at timestamptz not null default now()
);

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'super_admin');
$$;

alter table public.public_projects enable row level security;
alter table public.public_project_private enable row level security;

drop policy if exists "public read visible projects" on public.public_projects;
create policy "public read visible projects" on public.public_projects
  for select using (is_visible = true and idea_status in ('Approved','Building','QA','Deployed'));

drop policy if exists "admin all projects" on public.public_projects;
create policy "admin all projects" on public.public_projects
  for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists "admin all private" on public.public_project_private;
create policy "admin all private" on public.public_project_private
  for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

create or replace function public.sync_idea_to_public_project()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status in ('Approved','Building','QA','Deployed') then
    insert into public.public_projects (idea_id, title, description, wing, category, idea_status)
    values (new.id, new.title, new.description,
            coalesce(new.assigned_wing, new.target_wing), new.category, new.status)
    on conflict (idea_id) do update set
      title = excluded.title, description = excluded.description,
      wing = excluded.wing, category = excluded.category,
      idea_status = excluded.idea_status, updated_at = now();
  else
    update public.public_projects
       set idea_status = new.status, updated_at = now()
     where idea_id = new.id;
  end if;
  return new;
end $$;

drop trigger if exists trg_sync_idea_public on public.ideas;
create trigger trg_sync_idea_public
  after insert or update of status, title, description, assigned_wing, target_wing, category
  on public.ideas for each row execute function public.sync_idea_to_public_project();

-- Defense-in-depth: non-admins can never insert an idea as already approved
create or replace function public.force_idea_received()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin() then new.status := 'Received'; end if;
  return new;
end $$;

drop trigger if exists trg_force_idea_received on public.ideas;
create trigger trg_force_idea_received
  before insert on public.ideas for each row execute function public.force_idea_received();

-- Backfill ideas that are already accepted
insert into public.public_projects (idea_id, title, description, wing, category, idea_status)
select id, title, description, coalesce(assigned_wing, target_wing), category, status
from public.ideas where status in ('Approved','Building','QA','Deployed')
on conflict (idea_id) do nothing;

-- Realtime
do $$ begin
  alter publication supabase_realtime add table public.public_projects;
exception when duplicate_object then null; end $$;
