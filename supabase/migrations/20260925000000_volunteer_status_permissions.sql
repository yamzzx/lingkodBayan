-- Keep resident completion and organizer roster updates within their own records.
drop policy if exists "Residents can update their volunteer task status" on public.volunteer_signups;
drop policy if exists "Residents can complete their own volunteer signups" on public.volunteer_signups;
create policy "Residents can complete their own volunteer signups" on public.volunteer_signups
  for update using (auth.uid() = resident_id)
  with check (auth.uid() = resident_id and status = 'Completed');

drop policy if exists "Organizers can update volunteer registrations for their activities" on public.volunteer_signups;
create policy "Organizers can update volunteer registrations for their activities" on public.volunteer_signups
  for update using (
    exists (
      select 1 from public.activities
      where activities.id = volunteer_signups.activity_id
        and activities.organizer_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.activities
      where activities.id = volunteer_signups.activity_id
        and activities.organizer_id = auth.uid()
    )
  );
