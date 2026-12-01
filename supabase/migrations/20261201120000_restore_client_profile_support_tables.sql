-- Restore the supporting tables used by the client profile page.
create table if not exists public.client_notes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 5000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.client_contacts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 120),
  job_title text,
  email text,
  phone text,
  whatsapp_phone text,
  created_at timestamptz not null default now()
);
create table if not exists public.communication_logs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  channel text not null check (channel in ('whatsapp','email','phone','meeting','other')),
  direction text not null check (direction in ('outbound','inbound','internal')),
  subject text,
  message text not null check (char_length(message) between 1 and 10000),
  sent_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.client_notes enable row level security;
alter table public.client_contacts enable row level security;
alter table public.communication_logs enable row level security;
create policy "approved partner workspace access" on public.client_notes for all to authenticated using (public.is_clientflow_member()) with check (public.is_clientflow_member());
create policy "approved partner workspace access" on public.client_contacts for all to authenticated using (public.is_clientflow_member()) with check (public.is_clientflow_member());
create policy "approved partner workspace access" on public.communication_logs for all to authenticated using (public.is_clientflow_member()) with check (public.is_clientflow_member());
grant select, insert, update, delete on public.client_notes, public.client_contacts, public.communication_logs to authenticated;
