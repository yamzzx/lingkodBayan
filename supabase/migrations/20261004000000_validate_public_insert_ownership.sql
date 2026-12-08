-- Public submissions may be anonymous, but callers cannot assign another
-- authenticated resident as the owner of a new record.

drop policy if exists "Anyone can register for volunteer roles" on public.volunteer_signups;
create policy "Anyone can register for volunteer roles" on public.volunteer_signups
  for insert to anon, authenticated
  with check (resident_id is null or resident_id = (select auth.uid()));

drop policy if exists "Anyone can add supply points" on public.supply_points;
create policy "Anyone can add supply points" on public.supply_points
  for insert to anon, authenticated
  with check (manager_id is null or manager_id = (select auth.uid()));

drop policy if exists "Anyone can create community requests" on public.community_requests;
create policy "Anyone can create community requests" on public.community_requests
  for insert to anon, authenticated
  with check (resident_id is null or resident_id = (select auth.uid()));

drop policy if exists "Anyone can offer response resources" on public.request_matches;
create policy "Anyone can offer response resources" on public.request_matches
  for insert to anon, authenticated
  with check (responder_id is null or responder_id = (select auth.uid()));

drop policy if exists "Anyone can publish activities" on public.activities;
create policy "Anyone can publish activities" on public.activities
  for insert to anon, authenticated
  with check (organizer_id is null or organizer_id = (select auth.uid()));

drop policy if exists "Anyone can create contributions" on public.contributions;
create policy "Anyone can create contributions" on public.contributions
  for insert to anon, authenticated
  with check (resident_id is null or resident_id = (select auth.uid()));
