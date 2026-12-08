-- Allow residents to use the public coordination feed without creating accounts.
-- Admin actions remain governed by the trusted app_metadata policies.

alter table public.activities alter column organizer_id drop not null;
alter table public.volunteer_signups alter column resident_id drop not null;
alter table public.supply_points alter column manager_id drop not null;
alter table public.community_requests alter column resident_id drop not null;
alter table public.request_matches alter column responder_id drop not null;
alter table public.contributions alter column resident_id drop not null;

drop policy if exists "Residents can register for volunteer roles" on public.volunteer_signups;
create policy "Anyone can register for volunteer roles" on public.volunteer_signups
  for insert to anon, authenticated with check (true);

drop policy if exists "Residents can add supply points" on public.supply_points;
create policy "Anyone can add supply points" on public.supply_points
  for insert to anon, authenticated with check (true);

drop policy if exists "Residents can create community requests" on public.community_requests;
create policy "Anyone can create community requests" on public.community_requests
  for insert to anon, authenticated with check (true);

drop policy if exists "Residents can offer response resources" on public.request_matches;
create policy "Anyone can offer response resources" on public.request_matches
  for insert to anon, authenticated with check (true);

drop policy if exists "Residents can publish activities as organizers" on public.activities;
create policy "Anyone can publish activities" on public.activities
  for insert to anon, authenticated with check (true);

drop policy if exists "Residents can create their own contributions" on public.contributions;
create policy "Anyone can create contributions" on public.contributions
  for insert to anon, authenticated with check (true);

grant select, insert on public.activities, public.volunteer_signups, public.supply_points,
  public.community_requests, public.request_matches, public.contributions to anon, authenticated;
