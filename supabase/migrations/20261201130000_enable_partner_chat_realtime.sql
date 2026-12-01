-- Enable Supabase Realtime events for the shared partner chat.
alter publication supabase_realtime add table public.partner_messages;
