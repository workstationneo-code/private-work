-- Clientflow expansion: ten Veltrix operating-system modules.
create table if not exists public.marketing_campaigns (
 id uuid primary key default gen_random_uuid(), name text not null, channel text not null default 'other',
 budget numeric(14,2) not null default 0, currency_code text not null default 'EGP',
 starts_on date, ends_on date, status text not null default 'draft',
 notes text, created_by uuid references public.profiles(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.projects (
 id uuid primary key default gen_random_uuid(), client_id uuid not null references public.clients(id) on delete cascade,
 proposal_id uuid references public.proposals(id) on delete set null, name text not null,
 description text, status text not null default 'planning',
 progress integer not null default 0 check(progress between 0 and 100),
 start_date date, due_date date, budget numeric(14,2) not null default 0,
 currency_code text not null default 'EGP', owner_id uuid references public.profiles(id) on delete set null,
 created_by uuid references public.profiles(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.project_milestones (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete cascade,
 title text not null, status text not null default 'pending', due_date date, completed_at timestamptz,
 sort_order integer not null default 0, created_at timestamptz not null default now()
);
create table if not exists public.client_portal_access (
 id uuid primary key default gen_random_uuid(), client_id uuid not null references public.clients(id) on delete cascade,
 email text not null, access_token_hash text unique, is_active boolean not null default false,
 invited_at timestamptz, last_seen_at timestamptz, created_at timestamptz not null default now(),
 unique(client_id,email)
);
create table if not exists public.team_events (
 id uuid primary key default gen_random_uuid(), title text not null, description text,
 starts_at timestamptz not null, ends_at timestamptz, location text,
 created_by uuid references public.profiles(id) on delete set null,
 created_at timestamptz not null default now()
);
create table if not exists public.client_documents (
 id uuid primary key default gen_random_uuid(), client_id uuid references public.clients(id) on delete cascade,
 project_id uuid references public.projects(id) on delete cascade, name text not null,
 storage_path text not null, mime_type text, file_size bigint, visibility text not null default 'internal',
 uploaded_by uuid references public.profiles(id) on delete set null,
 created_at timestamptz not null default now(), check(client_id is not null or project_id is not null)
);
create table if not exists public.website_assets (
 id uuid primary key default gen_random_uuid(), proposal_id uuid references public.proposals(id) on delete cascade,
 project_id uuid references public.projects(id) on delete cascade, label text not null,
 asset_type text not null default 'website', url text, repository_url text, environment text,
 status text not null default 'active', notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.automation_rules (
 id uuid primary key default gen_random_uuid(), name text not null, trigger_event text not null,
 conditions jsonb not null default '{}'::jsonb, actions jsonb not null default '[]'::jsonb,
 is_enabled boolean not null default false, last_run_at timestamptz,
 created_by uuid references public.profiles(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.sales_targets (
 id uuid primary key default gen_random_uuid(), label text not null, period_start date not null,
 period_end date not null, target_amount numeric(14,2) not null default 0,
 currency_code text not null default 'EGP', created_by uuid references public.profiles(id) on delete set null,
 created_at timestamptz not null default now(), check(period_end >= period_start)
);
create index if not exists projects_client_idx on public.projects(client_id,created_at desc);
create index if not exists milestones_project_idx on public.project_milestones(project_id,sort_order);
create index if not exists campaigns_status_idx on public.marketing_campaigns(status,starts_on);
create index if not exists documents_client_idx on public.client_documents(client_id,created_at desc);
create index if not exists events_start_idx on public.team_events(starts_at);
create index if not exists assets_proposal_idx on public.website_assets(proposal_id);
create index if not exists automation_enabled_idx on public.automation_rules(is_enabled);
do $$ declare t text; begin
 foreach t in array array['marketing_campaigns','projects','project_milestones','client_portal_access','team_events','client_documents','website_assets','automation_rules','sales_targets'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('drop policy if exists "approved partner workspace access" on public.%I',t);
  execute format('create policy "approved partner workspace access" on public.%I for all to authenticated using (public.is_clientflow_member()) with check (public.is_clientflow_member())',t);
  execute format('grant select,insert,update,delete on public.%I to authenticated',t);
 end loop;
end $$;
-- Global search across key CRM records. Results remain constrained by each table's RLS.
create or replace function public.clientflow_global_search(search_term text)
returns table(result_type text,result_id uuid,title text,subtitle text,href text)
language sql stable security invoker set search_path=public
as $$
 select 'client',c.id,c.display_name,coalesce(c.company_name,'Client'),'/clients/'||c.id::text
 from public.clients c where c.archived_at is null and
 (c.display_name ilike '%'||search_term||'%' or coalesce(c.company_name,'') ilike '%'||search_term||'%' or coalesce(c.email,'') ilike '%'||search_term||'%')
 union all
 select 'enquiry',e.id,coalesce(e.contact_name,'New enquiry'),coalesce(e.source_name,'Website enquiry'),'/enquiries'
 from public.enquiries e where coalesce(e.contact_name,'') ilike '%'||search_term||'%' or coalesce(e.email,'') ilike '%'||search_term||'%'
 union all
 select 'project',p.id,p.name,coalesce(p.status,'Project'),'/projects'
 from public.projects p where p.name ilike '%'||search_term||'%'
 union all
 select 'proposal',pr.id,pr.title,coalesce(pr.status,'Proposal'),'/proposals'
 from public.proposals pr where pr.title ilike '%'||search_term||'%'
 limit 30;
$$;
revoke all on function public.clientflow_global_search(text) from public;
grant execute on function public.clientflow_global_search(text) to authenticated;
