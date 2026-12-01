create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  preferred_language text not null default 'en' check (preferred_language in ('en','ar')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(), display_name text not null, company_name text, email text, phone text,
  source text not null default 'manual',
  lifecycle_stage text not null default 'lead' check (lifecycle_stage in ('lead','prospect','client','inactive')),
  deal_value numeric(14,2), currency_code text not null default 'EGP', notes text, archived_at timestamptz,
  created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(), source_name text not null, source_external_id text,
  contact_name text, email text, phone text, company_name text, message text,
  source_payload jsonb not null default '{}'::jsonb,
  status text not null default 'new' check (status in ('new','reviewing','qualified','converted','invalid','archived')),
  assigned_to uuid references auth.users(id) on delete set null,
  converted_client_id uuid references public.clients(id) on delete set null,
  received_at timestamptz not null default now(), created_at timestamptz not null default now(),
  unique(source_name, source_external_id)
);
create table if not exists public.follow_ups (
  id uuid primary key default gen_random_uuid(), title text not null, description text, due_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','completed','snoozed','cancelled')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  client_id uuid references public.clients(id) on delete cascade,
  enquiry_id uuid references public.enquiries(id) on delete cascade,
  assigned_to uuid references auth.users(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null, completed_at timestamptz,
  created_at timestamptz not null default now(),
  check ((client_id is not null)::int + (enquiry_id is not null)::int = 1)
);
create table if not exists public.sales_deals (
  id uuid primary key default gen_random_uuid(), client_id uuid not null references public.clients(id) on delete cascade,
  title text not null, amount numeric(14,2) not null default 0, currency_code text not null default 'EGP',
  stage text not null default 'new', probability integer not null default 10 check (probability between 0 and 100),
  owner_id uuid references auth.users(id) on delete set null, created_by uuid references auth.users(id) on delete set null,
  expected_close_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(), client_id uuid not null references public.clients(id) on delete cascade,
  title text not null, proposal_url text, github_url text, preview_url text, quoted_amount numeric(14,2),
  currency text not null default 'EGP', quote_snapshot jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','sent','viewed','approved','rejected','expired','won','lost')),
  created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.proposal_versions (
  id uuid primary key default gen_random_uuid(), proposal_id uuid not null references public.proposals(id) on delete cascade,
  version_number integer not null, content jsonb not null default '{}'::jsonb, quoted_amount numeric(14,2),
  currency text not null default 'EGP', created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), unique(proposal_id, version_number)
);
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(), subject text not null, description text,
  client_id uuid references public.clients(id) on delete set null,
  status text not null default 'open' check (status in ('open','in_progress','waiting','resolved','closed')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  created_by uuid references auth.users(id) on delete set null, assigned_to uuid references auth.users(id) on delete set null,
  resolved_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.partner_messages (
  id uuid primary key default gen_random_uuid(), sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null, attachment_url text, read_at timestamptz, created_at timestamptz not null default now(),
  check (length(trim(body)) > 0 or attachment_url is not null)
);
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(), actor_id uuid references auth.users(id) on delete set null,
  entity_type text not null, entity_id uuid, action text not null, details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists clients_active_created_idx on public.clients (created_at desc) where archived_at is null;
create index if not exists clients_email_idx on public.clients (lower(email)) where archived_at is null and email is not null;
create index if not exists clients_phone_idx on public.clients (phone) where archived_at is null and phone is not null;
create index if not exists enquiries_received_idx on public.enquiries (received_at desc);
create index if not exists enquiries_status_idx on public.enquiries (status);
create index if not exists follow_ups_due_idx on public.follow_ups (due_at) where status = 'pending';
create index if not exists sales_deals_stage_idx on public.sales_deals (stage);
create index if not exists proposals_client_idx on public.proposals (client_id);
create index if not exists partner_messages_created_idx on public.partner_messages (created_at);
create index if not exists activity_logs_entity_idx on public.activity_logs (entity_type, entity_id, created_at desc);
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.enquiries enable row level security;
alter table public.follow_ups enable row level security;
alter table public.sales_deals enable row level security;
alter table public.proposals enable row level security;
alter table public.proposal_versions enable row level security;
alter table public.support_tickets enable row level security;
alter table public.partner_messages enable row level security;
alter table public.activity_logs enable row level security;
drop policy if exists "workspace members read profiles" on public.profiles;
create policy "workspace members read profiles" on public.profiles for select to authenticated using (auth.uid() is not null);
drop policy if exists "users update own profile" on public.profiles;
create policy "users update own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
do $$
declare t text;
begin
  foreach t in array array['clients','enquiries','follow_ups','sales_deals','proposals','proposal_versions','support_tickets','partner_messages','activity_logs']
  loop
    execute format('drop policy if exists %I on public.%I', 'shared authenticated access', t);
    execute format('create policy %I on public.%I for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null)', 'shared authenticated access', t);
  end loop;
end $$;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles, public.clients, public.enquiries, public.follow_ups, public.sales_deals, public.proposals, public.proposal_versions, public.support_tickets, public.partner_messages, public.activity_logs to authenticated;
