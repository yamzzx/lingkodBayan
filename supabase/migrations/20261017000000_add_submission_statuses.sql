-- Apply enum additions in their own migration so PostgreSQL commits them
-- before later migrations use the new values in column defaults.
alter type public.contribution_status add value if not exists 'Pending';
alter type public.contribution_status add value if not exists 'Received';
alter type public.contribution_status add value if not exists 'Accepted';
alter type public.contribution_status add value if not exists 'Rejected';
alter type public.contribution_status add value if not exists 'Canceled';
