-- Add volunteer scheduling, inventory locations, and emergency coordination.
create table if not exists public.volunteer_signups (
  id uuid primary key default gen_random_uuid(),
  resident_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  activity_id uuid not null references public.activities(id) on delete cascade,
  role_name text not null,
  availability text not null,
  status text not null default 'Registered' check (status in ('Registered', 'Confirmed', 'Completed')),
  created_at timestamptz not null default now()
);

create table if not exists public.supply_points (
  id uuid primary key default gen_random_uuid(),
  manager_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category text not null check (category in ('Food', 'Clothing', 'Medical')),
  item_name text not null,
  location text not null,
  quantity integer not null default 0 check (quantity >= 0),
  unit text not null default 'items',
  updated_at timestamptz not null default now()
);

create table if not exists public.community_requests (
  id uuid primary key default gen_random_uuid(),
  resident_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  request_type text not null check (request_type in ('Transport', 'Evacuation')),
  title text not null,
  description text not null default '',
  pickup_location text not null,
  destination text not null default '',
  people_count integer not null default 1 check (people_count > 0),
  status text not null default 'Open' check (status in ('Open', 'Matched', 'Resolved')),
  created_at timestamptz not null default now()
);

create table if not exists public.request_matches (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.community_requests(id) on delete cascade,
  responder_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  resource_type text not null,
  capacity integer not null default 1 check (capacity > 0),
  availability text not null,
  status text not null default 'Offered' check (status in ('Offered', 'Assigned', 'Completed')),
  created_at timestamptz not null default now()
);

alter table public.volunteer_signups enable row level security;
alter table public.supply_points enable row level security;
alter table public.community_requests enable row level security;
alter table public.request_matches enable row level security;

drop policy if exists "Residents can read their volunteer signups" on public.volunteer_signups;
create policy "Residents can read their volunteer signups" on public.volunteer_signups for select using (auth.uid() = resident_id);
drop policy if exists "Residents can register for volunteer roles" on public.volunteer_signups;
create policy "Residents can register for volunteer roles" on public.volunteer_signups for insert with check (auth.uid() = resident_id);
drop policy if exists "Residents can update their volunteer task status" on public.volunteer_signups;
create policy "Residents can update their volunteer task status" on public.volunteer_signups for update using (auth.uid() = resident_id) with check (auth.uid() = resident_id);

drop policy if exists "Anyone can browse supply points" on public.supply_points;
create policy "Anyone can browse supply points" on public.supply_points for select using (true);
drop policy if exists "Residents can add supply points" on public.supply_points;
create policy "Residents can add supply points" on public.supply_points for insert with check (auth.uid() = manager_id);
drop policy if exists "Managers can update their supply stock" on public.supply_points;
create policy "Managers can update their supply stock" on public.supply_points for update using (auth.uid() = manager_id) with check (auth.uid() = manager_id);

drop policy if exists "Anyone can browse community requests" on public.community_requests;
create policy "Anyone can browse community requests" on public.community_requests for select using (true);
drop policy if exists "Residents can create community requests" on public.community_requests;
create policy "Residents can create community requests" on public.community_requests for insert with check (auth.uid() = resident_id);

drop policy if exists "Anyone can view response offers" on public.request_matches;
create policy "Anyone can view response offers" on public.request_matches for select using (true);
drop policy if exists "Residents can offer response resources" on public.request_matches;
create policy "Residents can offer response resources" on public.request_matches for insert with check (auth.uid() = responder_id);

drop policy if exists "Signed-in organizations can publish activities" on public.activities;
create policy "Signed-in organizations can publish activities" on public.activities for insert with check (auth.uid() is not null);

create index if not exists volunteer_signups_resident_created_idx on public.volunteer_signups (resident_id, created_at desc);
create index if not exists supply_points_category_idx on public.supply_points (category, updated_at desc);
create index if not exists community_requests_status_idx on public.community_requests (status, created_at desc);
create index if not exists request_matches_request_created_idx on public.request_matches (request_id, created_at desc);

-- Enable Supabase Realtime for the public coordination feed when available.
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'activities') then alter publication supabase_realtime add table public.activities; end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'supply_points') then alter publication supabase_realtime add table public.supply_points; end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'community_requests') then alter publication supabase_realtime add table public.community_requests; end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'request_matches') then alter publication supabase_realtime add table public.request_matches; end if;
end $$;
