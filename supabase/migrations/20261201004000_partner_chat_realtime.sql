-- Enable realtime updates for the private partner conversation.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'partner_messages'
    ) then
      alter publication supabase_realtime add table public.partner_messages;
    end if;
  end if;
end $$;

create index if not exists partner_messages_unread_idx
  on public.partner_messages(read_at, created_at)
  where read_at is null;
