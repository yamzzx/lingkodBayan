-- Contact details make public transport requests and response offers actionable.
-- These values are visible through the existing public coordination feed.
alter table public.community_requests
  add column if not exists requester_contact text not null default '';

alter table public.request_matches
  add column if not exists responder_contact text not null default '';

