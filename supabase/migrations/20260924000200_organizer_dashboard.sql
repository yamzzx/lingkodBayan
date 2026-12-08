-- Let signed-in residents organize and manage the activities they create.
alter table public.activities
  add column if not exists organizer_id uuid references auth.users(id) on delete set null;

alter table public.activities alter column organizer_id set default auth.uid();

drop policy if exists "Signed-in organizations can publish activities" on public.activities;
create policy "Residents can publish activities as organizers" on public.activities
  for insert with check (auth.uid() is not null and organizer_id = auth.uid());

drop policy if exists "Organizers can view their own activities" on public.activities;
create policy "Organizers can view their own activities" on public.activities
  for select using (auth.uid() = organizer_id);

drop policy if exists "Organizers can manage their own activities" on public.activities;
create policy "Organizers can manage their own activities" on public.activities
  for update using (auth.uid() = organizer_id) with check (auth.uid() = organizer_id);

drop policy if exists "Organizers can view volunteer registrations for their activities" on public.volunteer_signups;
create policy "Organizers can view volunteer registrations for their activities" on public.volunteer_signups
  for select using (
    exists (
      select 1 from public.activities
      where activities.id = volunteer_signups.activity_id
        and activities.organizer_id = auth.uid()
    )
  );

create index if not exists activities_organizer_created_idx
  on public.activities (organizer_id, created_at desc);

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'volunteer_signups') then
    alter publication supabase_realtime add table public.volunteer_signups;
  end if;
end $$;
