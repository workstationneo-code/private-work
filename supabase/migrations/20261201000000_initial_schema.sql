-- Clientflow CRM core schema
-- Only the two approved partner accounts should be created in Supabase Auth.
-- All authenticated partners have equal access; no role-based restrictions.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  preferred_language text not null default 'en' check (preferred_language in ('en','ar')),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  company_name text,
  email text,
  phone text,
  whatsapp_phone text,
  website_url text,
  social_links jsonb not null default '{}'::jsonb,
  preferred_language text not null default 'en' check (preferred_language in ('en','ar')),
  source text,
  status text not null default 'lead' check (status in ('lead','prospect','active','inactive','archived')),
  tags text[] not null default '{}',
  notes text,
  assigned_to uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  source_name text not null,
  source_external_id text,
  contact_name text not null,
  company_name text,
  email text,
  phone text,
  message text,
  source_payload jsonb not null default '{}'::jsonb,
  status text not null default 'new' check (status in ('new','reviewing','contacted','converted','dismissed')),
  client_id uuid references public.clients(id) on delete set null,
  assigned_to uuid references public.profiles(id) on delete set null,
  received_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists enquiries_source_external_unique
  on public.enquiries(source_name, source_external_id)
  where source_external_id is not null;

create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  title text not null,
  proposal_url text,
  github_url text,
  preview_url text,
  final_url text,
  status text not null default 'draft' check (status in ('draft','sent','viewed','approved','rejected','expired','won','lost')),
  currency text not null default 'EGP',
  quoted_amount numeric(14,2),
  quote_snapshot jsonb not null default '{}'::jsonb,
  expires_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.proposal_versions (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.proposals(id) on delete cascade,
  version_number integer not null check (version_number > 0),
  content jsonb not null default '{}'::jsonb,
  quoted_amount numeric(14,2),
  currency text not null default 'EGP',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (proposal_id, version_number)
);

create table if not exists public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  title text not null,
  description text,
  due_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','completed','snoozed','cancelled')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  assigned_to uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.communication_logs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete set null,
  channel text not null check (channel in ('whatsapp','email','phone','meeting','note','other')),
  direction text not null default 'outbound' check (direction in ('inbound','outbound','internal')),
  subject text,
  body text,
  outcome text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.partner_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  attachment_url text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  entity_type text not null,
  entity_id uuid,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists clients_status_idx on public.clients(status);
create index if not exists clients_name_idx on public.clients using gin (to_tsvector('simple', full_name || ' ' || coalesce(company_name,'')));
create index if not exists enquiries_status_received_idx on public.enquiries(status, received_at desc);
create index if not exists proposals_client_idx on public.proposals(client_id, created_at desc);
create index if not exists follow_ups_due_idx on public.follow_ups(status, due_at);
create index if not exists communication_client_idx on public.communication_logs(client_id, created_at desc);
create index if not exists partner_messages_created_idx on public.partner_messages(created_at desc);
create index if not exists activity_events_created_idx on public.activity_events(created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['profiles','clients','enquiries','proposals','follow_ups'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.enquiries enable row level security;
alter table public.proposals enable row level security;
alter table public.proposal_versions enable row level security;
alter table public.follow_ups enable row level security;
alter table public.communication_logs enable row level security;
alter table public.partner_messages enable row level security;
alter table public.activity_events enable row level security;

-- Equal workspace access for the two manually provisioned authenticated accounts.
do $$
declare t text;
begin
  foreach t in array array['profiles','clients','enquiries','proposals','proposal_versions','follow_ups','communication_logs','partner_messages','activity_events'] loop
    execute format('drop policy if exists "authenticated workspace access" on public.%I', t);
    execute format('create policy "authenticated workspace access" on public.%I for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null)', t);
  end loop;
end $$;

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles, public.clients, public.enquiries,
  public.proposals, public.proposal_versions, public.follow_ups, public.communication_logs,
  public.partner_messages, public.activity_events to authenticated;
