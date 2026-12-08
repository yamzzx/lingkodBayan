-- Ensure deployed projects have the contact fields used by the public
-- transport and evacuation request forms, then refresh PostgREST's cache.
alter table public.community_requests
  add column if not exists requester_contact text not null default '';

alter table public.request_matches
  add column if not exists responder_contact text not null default '';

notify pgrst, 'reload schema';
