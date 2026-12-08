-- Safe to run once on a new project or an existing LINGKODBAYAN project.
-- This creates the tables required by the volunteer and donation platform.

do $$ begin
  create type public.activity_category as enum ('Volunteer', 'Food', 'Clothing', 'Medical', 'Transport', 'Evacuation', 'Community');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.contribution_status as enum ('Pledged', 'Confirmed', 'Completed');
exception when duplicate_object then null;
end $$;

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  organization_name text not null,
  title text not null,
  category public.activity_category not null,
  description text not null,
  location text not null,
  schedule text not null,
  starts_at timestamptz,
  needed text not null,
  participants_count integer not null default 0 check (participants_count >= 0),
  image_tone text not null default 'bg-teal-100 text-teal-700',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.contributions (
  id uuid primary key default gen_random_uuid(),
  resident_id uuid references auth.users(id) on delete cascade not null default auth.uid(),
  activity_id uuid references public.activities(id) on delete cascade not null,
  activity_title text not null,
  contribution_type text not null,
  details text not null default '',
  status public.contribution_status not null default 'Pledged',
  created_at timestamptz not null default now()
);

alter table public.activities enable row level security;
alter table public.contributions enable row level security;

drop policy if exists "Anyone can browse active community activities" on public.activities;
create policy "Anyone can browse active community activities" on public.activities
  for select using (is_active = true);

drop policy if exists "Residents can view their own contributions" on public.contributions;
create policy "Residents can view their own contributions" on public.contributions
  for select using (auth.uid() = resident_id);

drop policy if exists "Residents can create their own contributions" on public.contributions;
create policy "Residents can create their own contributions" on public.contributions
  for insert with check (auth.uid() = resident_id);

create index if not exists activities_active_starts_at_idx on public.activities (is_active, starts_at);
create index if not exists contributions_resident_created_idx on public.contributions (resident_id, created_at desc);

insert into public.activities (organization_name, title, category, description, location, schedule, starts_at, needed, participants_count, image_tone)
select 'Barangay Purisima pob.', 'Flood Relief Packing Day', 'Volunteer', 'Pack family food kits and hygiene essentials for flood-affected neighbors.', 'Purisima Covered Court', 'Tomorrow · 8:00 AM', now() + interval '1 day', '35 volunteers needed', 18, 'bg-teal-100 text-teal-700'
where not exists (select 1 from public.activities where title = 'Flood Relief Packing Day');
