-- Remove private email data and the pledge RPC overload used only by Resend.
drop function if exists public.create_tracked_pledge(uuid, text, text, text, text, text, text);

alter table public.contributions
  drop column if exists contributor_email,
  drop column if exists tracking_email_sent_at;

alter table public.activities
  drop column if exists organizer_notification_email,
  drop column if exists organizer_notification_sent_at;
