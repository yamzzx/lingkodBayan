-- The schedule editor updates both the display schedule and its sortable
-- timestamp. The activity review migration revoked the earlier column grant
-- for starts_at, so restore it for authenticated organizers and admins.
grant update (schedule, starts_at, is_active) on public.activities to authenticated;
