-- Admin access is granted only through trusted Supabase app_metadata claims.
-- Set app_metadata.role = 'admin' for approved users with the Supabase Auth Admin API.
create or replace function public.is_lingkodbayan_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false);
$$;

drop policy if exists "Admins can manage all activities" on public.activities;
create policy "Admins can manage all activities" on public.activities
  for all using (public.is_lingkodbayan_admin())
  with check (public.is_lingkodbayan_admin());

drop policy if exists "Admins can manage all volunteer signups" on public.volunteer_signups;
create policy "Admins can manage all volunteer signups" on public.volunteer_signups
  for all using (public.is_lingkodbayan_admin())
  with check (public.is_lingkodbayan_admin());

drop policy if exists "Admins can manage all community requests" on public.community_requests;
create policy "Admins can manage all community requests" on public.community_requests
  for all using (public.is_lingkodbayan_admin())
  with check (public.is_lingkodbayan_admin());

drop policy if exists "Admins can manage all supply points" on public.supply_points;
create policy "Admins can manage all supply points" on public.supply_points
  for all using (public.is_lingkodbayan_admin())
  with check (public.is_lingkodbayan_admin());

drop policy if exists "Admins can view all contributions" on public.contributions;
create policy "Admins can view all contributions" on public.contributions
  for select using (public.is_lingkodbayan_admin());
