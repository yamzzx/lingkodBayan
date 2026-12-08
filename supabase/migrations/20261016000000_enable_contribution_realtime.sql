-- Keep pledge updates in sync with resident and administrator workspaces.
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'contributions'
    ) then
    alter publication supabase_realtime add table public.contributions;
  end if;
end $$;
