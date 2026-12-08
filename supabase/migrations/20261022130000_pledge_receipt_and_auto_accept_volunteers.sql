-- Volunteer signups are accepted immediately, so the app no longer exposes
-- volunteer tracking codes or requires a separate acceptance step.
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
    resident_id, activity_id, role_name, availability, volunteer_name, volunteer_contact, tracking_token, status
  ) values (
    auth.uid(), p_activity_id, p_role_name, p_availability,
    nullif(trim(coalesce(p_name, '')), ''), nullif(trim(coalesce(p_contact, '')), ''), new_token, 'Accepted'
  );
  return new_token;
end;
$$;
revoke all on function public.create_tracked_volunteer_signup(uuid, text, text, text, text) from public;
grant execute on function public.create_tracked_volunteer_signup(uuid, text, text, text, text) to anon, authenticated;

-- Reassert admin pledge status permissions after the status-column grants.
grant update (status) on public.contributions to authenticated;
drop policy if exists "Admins can update contribution statuses" on public.contributions;
create policy "Admins can update contribution statuses" on public.contributions
  for update to authenticated
  using (public.is_lingkodbayan_admin())
  with check (public.is_lingkodbayan_admin());

notify pgrst, 'reload schema';
