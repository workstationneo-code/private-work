-- Align the initial schema with the application modules and add profile support tables.
-- This is additive so it can be safely applied after 20261201000000_initial_schema.sql.

alter table public.clients
  add column if not exists display_name text,
  add column if not exists lifecycle_stage text not null default 'lead',
  add column if not exists deal_value numeric(14,2),
  add column if not exists currency_code text not null default 'EGP',
  add column if not exists website_url text,
  add column if not exists archived_at timestamptz;

update public.clients set display_name = coalesce(display_name, full_name) where display_name is null;
alter table public.clients alter column display_name set not null;
alter table public.clients alter column full_name drop not null;

alter table public.enquiries
  alter column contact_name drop not null,
  add column if not exists converted_client_id uuid references public.clients(id) on delete set null;
alter table public.enquiries drop constraint if exists enquiries_status_check;
alter table public.enquiries add constraint enquiries_status_check
  check (status in ('new','reviewing','qualified','converted','invalid','archived'));

alter table public.follow_ups
  alter column client_id drop not null,
  add column if not exists enquiry_id uuid references public.enquiries(id) on delete set null;
alter table public.follow_ups add constraint follow_ups_exactly_one_parent
  check ((client_id is not null)::int + (enquiry_id is not null)::int = 1);

alter table public.communication_logs
  add column if not exists message text,
  add column if not exists sent_at timestamptz;

create table if not exists public.client_notes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  body text not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.client_contacts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  full_name text not null,
  job_title text,
  email text,
  phone text,
  whatsapp_phone text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  entity_type text not null,
  entity_id uuid,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists activity_logs_entity_idx on public.activity_logs(entity_type, entity_id, created_at desc);
create index if not exists client_notes_client_idx on public.client_notes(client_id, created_at desc);
create index if not exists client_contacts_client_idx on public.client_contacts(client_id, created_at);

alter table public.client_notes enable row level security;
alter table public.client_contacts enable row level security;
alter table public.activity_logs enable row level security;

drop policy if exists "authenticated workspace access" on public.client_notes;
create policy "authenticated workspace access" on public.client_notes for all to authenticated
  using (auth.uid() is not null) with check (auth.uid() is not null);
drop policy if exists "authenticated workspace access" on public.client_contacts;
create policy "authenticated workspace access" on public.client_contacts for all to authenticated
  using (auth.uid() is not null) with check (auth.uid() is not null);
drop policy if exists "authenticated workspace access" on public.activity_logs;
create policy "authenticated workspace access" on public.activity_logs for all to authenticated
  using (auth.uid() is not null) with check (auth.uid() is not null);

grant select, insert, update, delete on public.client_notes, public.client_contacts, public.activity_logs to authenticated;
