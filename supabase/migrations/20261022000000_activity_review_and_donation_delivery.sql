-- Add activity classifications, organizer contact details, and administrator review.
alter type public.activity_category add value if not exists 'Donation Drives';
alter type public.activity_category add value if not exists 'Community Service';
alter type public.activity_category add value if not exists 'Outreach Program';
alter type public.activity_category add value if not exists 'Educational service';
alter type public.activity_category add value if not exists 'Offered Service';

alter table public.activities
  add column if not exists organizer_contact text,
  add column if not exists review_status text;

update public.activities set review_status = 'Accepted' where review_status is null;
alter table public.activities alter column review_status set default 'Pending';
alter table public.activities alter column review_status set not null;
alter table public.activities drop constraint if exists activities_review_status_check;
alter table public.activities add constraint activities_review_status_check
  check (review_status in ('Pending', 'Accepted', 'Rejected'));

create index if not exists activities_public_review_idx
  on public.activities (review_status, is_active, starts_at);

-- Existing sample and organizer records remain available; new public submissions
-- must remain pending until an administrator reviews them.
drop policy if exists "Anyone can publish activities" on public.activities;
drop policy if exists "Residents can publish activities as organizers" on public.activities;
create policy "Anyone can submit activities for review" on public.activities
  for insert to anon, authenticated
  with check (
    (organizer_id is null or organizer_id = (select auth.uid()))
    and review_status = 'Pending'
  );

drop policy if exists "Anyone can browse active community activities" on public.activities;
create policy "Anyone can browse accepted active activities" on public.activities
  for select to anon, authenticated
  using (is_active and review_status = 'Accepted');

-- Organizers can still edit schedules and visibility, while review decisions
-- are only available through the administrator-checked function below.
revoke update on public.activities from anon, authenticated;
grant update (schedule, is_active) on public.activities to authenticated;

create or replace function public.review_community_activity(p_activity_id uuid, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false) is not true then
    raise exception 'Administrator access is required to review activities.';
  end if;
  if p_status not in ('Accepted', 'Rejected') then
    raise exception 'Activity review status must be Accepted or Rejected.';
  end if;
  update public.activities
    set review_status = p_status
    where id = p_activity_id;
  if not found then
    raise exception 'Activity not found.';
  end if;
end;
$$;
revoke all on function public.review_community_activity(uuid, text) from public;
grant execute on function public.review_community_activity(uuid, text) to authenticated;

-- Record how a donor plans to get a contribution to the organization.
alter table public.contributions
  add column if not exists donation_delivery text
  check (donation_delivery is null or donation_delivery in ('Pickup requested', 'Self delivery'));

drop function if exists public.create_tracked_pledge(uuid, text, text, text, text);
create function public.create_tracked_pledge(
  p_activity_id uuid,
  p_contribution_type text,
  p_details text,
  p_name text,
  p_contact text,
  p_delivery text
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  new_token uuid := gen_random_uuid();
begin
  if auth.uid() is null and nullif(trim(coalesce(p_name, '')), '') is null
    and nullif(trim(coalesce(p_contact, '')), '') is null then
    raise exception 'Provide a name or contact method for a guest pledge.';
  end if;
  if not exists (
    select 1 from public.activities
    where id = p_activity_id and is_active and review_status = 'Accepted'
  ) then
    raise exception 'This activity is not available for pledges.';
  end if;
  if p_delivery is not null and p_delivery not in ('Pickup requested', 'Self delivery') then
    raise exception 'Choose pickup or self delivery.';
  end if;
  if p_contribution_type <> 'Volunteer time' and p_delivery is null then
    raise exception 'Choose pickup or self delivery for this donation.';
  end if;
  insert into public.contributions (
    resident_id, activity_id, activity_title, contribution_type, details,
    contributor_name, contributor_contact, tracking_token, donation_delivery
  ) values (
    auth.uid(), p_activity_id,
    (select title from public.activities where id = p_activity_id),
    p_contribution_type, coalesce(p_details, ''),
    nullif(trim(coalesce(p_name, '')), ''), nullif(trim(coalesce(p_contact, '')), ''),
    new_token, p_delivery
  );
  return new_token;
end;
$$;
revoke all on function public.create_tracked_pledge(uuid, text, text, text, text, text) from public;
grant execute on function public.create_tracked_pledge(uuid, text, text, text, text, text) to anon, authenticated;

-- Keep direct RPC calls from registering against an activity before approval.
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
  if not exists (
    select 1 from public.activities
    where id = p_activity_id and is_active and review_status = 'Accepted'
  ) then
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
