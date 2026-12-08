-- Allow trusted administrators to move pledges through their lifecycle.
grant update on public.contributions to authenticated;

drop policy if exists "Admins can update contribution statuses" on public.contributions;
create policy "Admins can update contribution statuses" on public.contributions
  for update using (public.is_lingkodbayan_admin())
  with check (public.is_lingkodbayan_admin());

drop policy if exists "Organizers can view pledges for their activities" on public.contributions;
create policy "Organizers can view pledges for their activities" on public.contributions
  for select using (
    exists (
      select 1 from public.activities
      where activities.id = contributions.activity_id
        and activities.organizer_id = (select auth.uid())
    )
  );
