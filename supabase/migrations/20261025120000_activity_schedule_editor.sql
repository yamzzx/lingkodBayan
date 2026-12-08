-- Keep the public activity order aligned with schedule edits made by organizers.
grant update (schedule, starts_at, is_active) on public.activities to authenticated;
