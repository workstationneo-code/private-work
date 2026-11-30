-- Clientflow CRM core schema
-- Apply only to the dedicated Clientflow Supabase project.
create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.workspace_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  business_title text not null,
  is_owner boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_workspace_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.workspace_members
    where user_id = (select auth.uid())
  );
$$;

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  company_name text,
  email text,
  phone text,
  whatsapp_phone text,
  website_url text,
  country text,
  city text,
  source text,
  lifecycle_stage text not null default 'lead'
    check (lifecycle_stage in ('lead','prospect','client','inactive','archived')),
  deal_value numeric(14,2),
  currency_code text not null default 'EGP',
  assigned_to uuid references public.workspace_members(user_id) on delete set null,
  tags text[] not null default '{}',
  archived_at timestamptz,
  created_by uuid references public.workspace_members(user_id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.client_contacts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  full_name text not null,
  job_title text,
  email text,
  phone text,
  whatsapp_phone text,
  is_primary boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.client_notes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  body text not null,
  created_by uuid references public.workspace_members(user_id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Incoming enquiries remain separate from clients until a partner converts them.
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  source_name text not null,
  source_external_id text,
  contact_name text,
  email text,
  phone text,
  company_name text,
  message text,
  source_payload jsonb not null default '{}'::jsonb,
  status text not null default 'new'
    check (status in ('new','reviewing','qualified','converted','invalid','archived')),
  assigned_to uuid references public.workspace_members(user_id) on delete set null,
  converted_client_id uuid references public.clients(id) on delete set null,
  received_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_name, source_external_id)
);

create table if not exists public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete cascade,
  enquiry_id uuid references public.enquiries(id) on delete cascade,
  title text not null,
  description text,
  due_at timestamptz not null,
  status text not null default 'pending'
    check (status in ('pending','completed','snoozed','cancelled')),
  priority text not null default 'normal'
    check (priority in ('low','normal','high','urgent')),
  assigned_to uuid references public.workspace_members(user_id) on delete set null,
  completed_at timestamptz,
  created_by uuid references public.workspace_members(user_id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (client_id is not null or enquiry_id is not null)
);

-- One current proposal per client; edits are preserved as immutable versions.
create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null unique references public.clients(id) on delete cascade,
  title text not null,
  proposal_url text,
  github_url text,
  preview_url text,
  status text not null default 'draft'
    check (status in ('draft','sent','viewed','negotiation','approved','rejected','expired')),
  currency_code text not null default 'EGP',
  total_amount numeric(14,2),
  expires_at timestamptz,
  created_by uuid references public.workspace_members(user_id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.proposal_versions (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.proposals(id) on delete cascade,
  version_number integer not null,
  snapshot jsonb not null,
  created_by uuid references public.workspace_members(user_id) on delete set null,
  created_at timestamptz not null default now(),
  unique (proposal_id, version_number)
);

create table if not exists public.communication_logs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete cascade,
  enquiry_id uuid references public.enquiries(id) on delete cascade,
  channel text not null check (channel in ('whatsapp','email','phone','meeting','other')),
  direction text not null check (direction in ('outbound','inbound','internal')),
  subject text,
  message text,
  external_url text,
  sent_at timestamptz,
  created_by uuid references public.workspace_members(user_id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.partner_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.workspace_members(user_id) on delete cascade,
  body text not null,
  attachment_path text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.workspace_members(user_id) on delete set null,
  entity_type text not null,
  entity_id uuid,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists clients_stage_idx on public.clients(lifecycle_stage);
create index if not exists clients_assigned_idx on public.clients(assigned_to);
create index if not exists enquiries_status_received_idx on public.enquiries(status, received_at desc);
create index if not exists follow_ups_due_status_idx on public.follow_ups(due_at, status);
create index if not exists partner_messages_created_idx on public.partner_messages(created_at desc);
create index if not exists activity_logs_entity_idx on public.activity_logs(entity_type, entity_id, created_at desc);

do $$
declare
  t text;
begin
  foreach t in array array[
    'workspace_members','clients','client_contacts','client_notes','enquiries',
    'follow_ups','proposals','proposal_versions','partner_messages'
  ] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    if exists (
      select 1 from information_schema.columns
      where table_schema='public' and table_name=t and column_name='updated_at'
    ) then
      execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
    end if;
  end loop;
end $$;

alter table public.workspace_members enable row level security;
alter table public.clients enable row level security;
alter table public.client_contacts enable row level security;
alter table public.client_notes enable row level security;
alter table public.enquiries enable row level security;
alter table public.follow_ups enable row level security;
alter table public.proposals enable row level security;
alter table public.proposal_versions enable row level security;
alter table public.communication_logs enable row level security;
alter table public.partner_messages enable row level security;
alter table public.activity_logs enable row level security;

-- Both approved partners are members of one shared workspace with equal data access.
do $$
declare t text;
begin
  foreach t in array array[
    'clients','client_contacts','client_notes','enquiries','follow_ups',
    'proposals','proposal_versions','communication_logs','partner_messages'
  ] loop
    execute format('drop policy if exists "workspace members full access" on public.%I', t);
    execute format(
      'create policy "workspace members full access" on public.%I for all to authenticated using (public.is_workspace_member()) with check (public.is_workspace_member())',
      t
    );
  end loop;
end $$;

drop policy if exists "workspace members can read member list" on public.workspace_members;
create policy "workspace members can read member list"
on public.workspace_members for select to authenticated
using (public.is_workspace_member());

drop policy if exists "members can update own profile" on public.workspace_members;
create policy "members can update own profile"
on public.workspace_members for update to authenticated
using (user_id = (select auth.uid()) and public.is_workspace_member())
with check (user_id = (select auth.uid()) and public.is_workspace_member());

drop policy if exists "workspace members can read activity" on public.activity_logs;
create policy "workspace members can read activity"
on public.activity_logs for select to authenticated
using (public.is_workspace_member());

drop policy if exists "workspace members can append activity" on public.activity_logs;
create policy "workspace members can append activity"
on public.activity_logs for insert to authenticated
with check (public.is_workspace_member());

grant usage on schema public to authenticated;
grant select, update on public.workspace_members to authenticated;
grant select, insert, update, delete on public.clients, public.client_contacts,
  public.client_notes, public.enquiries, public.follow_ups, public.proposals,
  public.proposal_versions, public.communication_logs, public.partner_messages to authenticated;
grant select, insert on public.activity_logs to authenticated;
