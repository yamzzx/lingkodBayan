-- Collect optional contact details and provide private, code-based tracking for
-- guest and signed-in pledges and volunteer registrations.
alter table public.contributions
  add column if not exists contributor_name text,
  add column if not exists contributor_contact text,
  add column if not exists tracking_token uuid default gen_random_uuid();

alter table public.contributions alter column tracking_token set not null;
alter table public.volunteer_signups
  add column if not exists volunteer_name text,
  add column if not exists volunteer_contact text,
  add column if not exists tracking_token uuid default gen_random_uuid();
alter table public.volunteer_signups alter column tracking_token set not null;

-- Generate tracking codes on the database so clients cannot claim a code that
-- belongs to another guest submission.
create or replace function public.create_tracked_pledge(
  p_activity_id uuid,
  p_contribution_type text,
  p_details text,
  p_name text,
  p_contact text
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  new_token uuid := gen_random_uuid();
begin
  if auth.uid() is null and nullif(trim(coalesce(p_name, '')), '') is null
    and nullif(trim(coalesce(p_contact, '')), '') is null then
    raise exception 'Provide a name or contact method for a guest pledge.';
  end if;
  if not exists (select 1 from public.activities where id = p_activity_id and is_active) then
    raise exception 'This activity is not available for pledges.';
  end if;
  insert into public.contributions (
    resident_id, activity_id, activity_title, contribution_type, details,
    contributor_name, contributor_contact, tracking_token
  ) values (
    auth.uid(), p_activity_id,
    (select title from public.activities where id = p_activity_id),
    p_contribution_type, coalesce(p_details, ''),
    nullif(trim(coalesce(p_name, '')), ''), nullif(trim(coalesce(p_contact, '')), ''), new_token
  );
  return new_token;
end;
$$;

create or replace function public.create_tracked_volunteer_signup(
  p_activity_id uuid,
  p_role_name text,
  p_availability text,
  p_name text,
  p_contact text
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  new_token uuid := gen_random_uuid();
begin
  if auth.uid() is null and nullif(trim(coalesce(p_name, '')), '') is null
    and nullif(trim(coalesce(p_contact, '')), '') is null then
    raise exception 'Provide a name or contact method for a guest registration.';
  end if;
  if not exists (select 1 from public.activities where id = p_activity_id and is_active) then
    raise exception 'This activity is not open for volunteer registrations.';
  end if;
  insert into public.volunteer_signups (
    resident_id, activity_id, role_name, availability, volunteer_name, volunteer_contact, tracking_token
  ) values (
    auth.uid(), p_activity_id, p_role_name, p_availability,
    nullif(trim(coalesce(p_name, '')), ''), nullif(trim(coalesce(p_contact, '')), ''), new_token
  );
  return new_token;
end;
$$;
revoke insert on public.contributions, public.volunteer_signups from anon, authenticated;
revoke all on function public.create_tracked_pledge(uuid, text, text, text, text) from public;
revoke all on function public.create_tracked_volunteer_signup(uuid, text, text, text, text) from public;
grant execute on function public.create_tracked_pledge(uuid, text, text, text, text) to anon, authenticated;
grant execute on function public.create_tracked_volunteer_signup(uuid, text, text, text, text) to anon, authenticated;

alter table public.contributions alter column status set default 'Pending';
alter table public.volunteer_signups alter column status set default 'Pending';
alter table public.volunteer_signups drop constraint if exists volunteer_signups_status_check;
alter table public.volunteer_signups add constraint volunteer_signups_status_check
  check (status in ('Pending', 'Received', 'Accepted', 'Rejected', 'Canceled', 'Completed', 'Registered', 'Confirmed'));

create table if not exists public.submission_updates (
  id uuid primary key default gen_random_uuid(),
  tracking_token uuid not null,
  activity_id uuid references public.activities(id) on delete cascade,
  source text not null check (source in ('pledge', 'volunteer', 'activity')),
  status text not null,
  message text not null,
  created_at timestamptz not null default now()
);
create index if not exists submission_updates_token_created_idx
  on public.submission_updates (tracking_token, created_at desc);
create index if not exists contributions_activity_tracking_idx
  on public.contributions (activity_id);
create index if not exists volunteer_signups_activity_tracking_idx
  on public.volunteer_signups (activity_id);
alter table public.submission_updates enable row level security;
revoke all on public.submission_updates from public, anon, authenticated;

create or replace function public.log_contribution_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op <> 'INSERT' and new.status is not distinct from old.status then return new; end if;
  insert into public.submission_updates (tracking_token, activity_id, source, status, message)
  values (new.tracking_token, new.activity_id, 'pledge', new.status::text,
    case new.status::text
      when 'Pending' then 'Your pledge was submitted and is awaiting review.'
      when 'Received' then 'Your pledge was marked received.'
      when 'Accepted' then 'Your pledge was accepted.'
      when 'Rejected' then 'Your pledge was rejected.'
      when 'Canceled' then 'Your pledge was canceled.'
      when 'Completed' then 'Your pledge was marked completed.'
      else 'Your pledge status is ' || new.status::text || '.'
    end);
  return new;
end;
$$;

create or replace function public.log_volunteer_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op <> 'INSERT' and new.status is not distinct from old.status then return new; end if;
  insert into public.submission_updates (tracking_token, activity_id, source, status, message)
  values (new.tracking_token, new.activity_id, 'volunteer', new.status,
    case new.status
      when 'Pending' then 'Your volunteer registration was submitted and is awaiting review.'
      when 'Received' then 'Your volunteer registration was received.'
      when 'Accepted' then 'Your volunteer registration was accepted.'
      when 'Rejected' then 'Your volunteer registration was rejected.'
      when 'Canceled' then 'Your volunteer registration was canceled.'
      when 'Completed' then 'Your volunteer commitment was marked completed.'
      else 'Your volunteer registration status is ' || new.status || '.'
    end);
  return new;
end;
$$;

create or replace function public.log_activity_update()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  update_message text;
begin
  if new.schedule is distinct from old.schedule then
    update_message := 'Schedule changed to ' || new.schedule || '.';
    insert into public.submission_updates (tracking_token, activity_id, source, status, message)
    select tracked.tracking_token, new.id, 'activity', 'Updated', update_message
    from (
      select c.tracking_token from public.contributions c where c.activity_id = new.id
      union
      select v.tracking_token from public.volunteer_signups v where v.activity_id = new.id
    ) tracked;
  end if;
  if new.is_active is distinct from old.is_active and not new.is_active then
    update_message := 'This activity was canceled or closed.';
  elsif new.is_active is distinct from old.is_active then
    update_message := 'This activity is open again.';
  else
    update_message := null;
  end if;
  if update_message is not null then
    insert into public.submission_updates (tracking_token, activity_id, source, status, message)
    select tracked.tracking_token, new.id, 'activity', case when new.is_active then 'Updated' else 'Canceled' end, update_message
    from (
      select c.tracking_token from public.contributions c where c.activity_id = new.id
      union
      select v.tracking_token from public.volunteer_signups v where v.activity_id = new.id
    ) tracked;
  end if;
  return new;
end;
$$;

drop trigger if exists contributions_log_updates on public.contributions;
create trigger contributions_log_updates after insert or update of status on public.contributions
  for each row execute function public.log_contribution_update();
drop trigger if exists volunteer_signups_log_updates on public.volunteer_signups;
create trigger volunteer_signups_log_updates after insert or update of status on public.volunteer_signups
  for each row execute function public.log_volunteer_update();
drop trigger if exists activities_log_submission_updates on public.activities;
create trigger activities_log_submission_updates after update of schedule, is_active on public.activities
  for each row execute function public.log_activity_update();

create or replace function public.get_submission_updates(p_tracking_token uuid)
returns table (source text, activity_title text, status text, message text, created_at timestamptz)
language sql security definer set search_path = '' as $$
  select updates.source, activities.title, updates.status, updates.message, updates.created_at
  from public.submission_updates updates
  left join public.activities on activities.id = updates.activity_id
  where p_tracking_token is not null and updates.tracking_token = p_tracking_token
  order by updates.created_at desc
  limit 100;
$$;
revoke all on function public.get_submission_updates(uuid) from public;
grant execute on function public.get_submission_updates(uuid) to anon, authenticated;

-- Contributors can cancel their own records; organizers and admins retain
-- their existing status-management policies.
drop policy if exists "Residents can cancel their own contributions" on public.contributions;
create policy "Residents can cancel their own contributions" on public.contributions
  for update to authenticated
  using (resident_id = (select auth.uid()))
  with check (resident_id = (select auth.uid()) and status = 'Canceled');
revoke update on public.contributions from authenticated;
grant update (status) on public.contributions to authenticated;
drop policy if exists "Organizers can update pledge statuses for their activities" on public.contributions;
create policy "Organizers can update pledge statuses for their activities" on public.contributions
  for update to authenticated
  using (exists (
    select 1 from public.activities
    where activities.id = contributions.activity_id
      and activities.organizer_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.activities
    where activities.id = contributions.activity_id
      and activities.organizer_id = (select auth.uid())
  ));
drop policy if exists "Residents can complete their own volunteer signups" on public.volunteer_signups;
revoke update on public.volunteer_signups from authenticated;
grant update (status) on public.volunteer_signups to authenticated;
create policy "Residents can cancel or complete their own volunteer signups" on public.volunteer_signups
  for update to authenticated
  using (resident_id = (select auth.uid()))
  with check (resident_id = (select auth.uid()) and status in ('Canceled', 'Completed'));

create or replace function public.cancel_tracked_submission(p_tracking_token uuid, p_source text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  changed integer;
begin
  if p_tracking_token is null then return false; end if;
  if p_source = 'pledge' then
    update public.contributions
      set status = 'Canceled'
      where tracking_token = p_tracking_token
        and status::text in ('Pending', 'Received', 'Accepted', 'Pledged', 'Confirmed');
  elsif p_source = 'volunteer' then
    update public.volunteer_signups
      set status = 'Canceled'
      where tracking_token = p_tracking_token
        and status in ('Pending', 'Received', 'Accepted', 'Registered', 'Confirmed');
  else
    return false;
  end if;
  get diagnostics changed = row_count;
  return changed > 0;
end;
$$;
revoke all on function public.cancel_tracked_submission(uuid, text) from public;
grant execute on function public.cancel_tracked_submission(uuid, text) to anon, authenticated;
