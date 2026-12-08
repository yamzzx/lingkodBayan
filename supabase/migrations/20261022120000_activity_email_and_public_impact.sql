revoke select on public.activities from public, anon, authenticated;
grant select (
  id, organizer_id, title, organization_name, category, description, location,
  schedule, starts_at, needed, participants_count, image_tone, is_active,
  review_status, organizer_contact, created_at
) on public.activities to anon, authenticated;

-- Publish aggregate counts only; individual pledge data remains protected by RLS.
create or replace function public.get_public_impact_summary()
returns table (total_pledges bigint, confirmed_pledges bigint, completed_pledges bigint)
language sql stable security definer set search_path = '' as $$
  select
    count(*)::bigint,
    count(*) filter (where status::text = 'Confirmed')::bigint,
    count(*) filter (where status::text = 'Completed')::bigint
  from public.contributions;
$$;
revoke all on function public.get_public_impact_summary() from public;
grant execute on function public.get_public_impact_summary() to anon, authenticated;
