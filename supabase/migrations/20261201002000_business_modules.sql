-- Clientflow: configurable modules and core business operations.
-- Tasks and finance tables exist but are disabled in workspace settings by default.

create table if not exists public.workspace_settings (
  id boolean primary key default true check (id),
  settings jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.workspace_settings (id, settings)
values (true, jsonb_build_object(
  'modules', jsonb_build_object(
    'clients', true, 'enquiries', true, 'proposals', true, 'follow_ups', true,
    'communication', true, 'partner_chat', true, 'support', true,
    'tasks', false, 'finance', false, 'ai', false, 'automations', false
  ),
  'locale', 'en', 'timezone', 'Africa/Cairo', 'default_currency', 'EGP'
))
on conflict (id) do nothing;

create table if not exists public.service_packages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'website',
  description text,
  currency_code text not null default 'EGP',
  price numeric(14,2) not null default 0 check (price >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sales_deals (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  title text not null,
  stage text not null default 'new',
  amount numeric(14,2) not null default 0 check (amount >= 0),
  currency_code text not null default 'EGP',
  probability integer not null default 10 check (probability between 0 and 100),
  expected_close_date date,
  outcome_reason text,
  owner_id uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  status text not null default 'todo' check (status in ('todo','in_progress','blocked','done','cancelled')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  due_at timestamptz,
  assigned_to uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  client_id uuid references public.clients(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete set null,
  subject text not null,
  description text,
  category text not null default 'general',
  status text not null default 'open' check (status in ('open','in_progress','waiting','resolved','closed')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  assigned_to uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  due_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete restrict,
  invoice_number text not null unique,
  currency_code text not null default 'EGP',
  subtotal numeric(14,2) not null default 0 check (subtotal >= 0),
  tax_amount numeric(14,2) not null default 0 check (tax_amount >= 0),
  total numeric(14,2) not null default 0 check (total >= 0),
  status text not null default 'draft' check (status in ('draft','sent','partially_paid','paid','overdue','void')),
  issued_at date,
  due_at date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.invoice_payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  amount numeric(14,2) not null check (amount > 0),
  currency_code text not null default 'EGP',
  method text,
  reference text,
  paid_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null
);

create index if not exists sales_deals_stage_idx on public.sales_deals(stage, created_at desc);
create index if not exists tasks_due_idx on public.tasks(status, due_at);
create index if not exists support_tickets_status_idx on public.support_tickets(status, priority, created_at desc);
create index if not exists invoices_client_idx on public.invoices(client_id, created_at desc);
create index if not exists invoice_payments_invoice_idx on public.invoice_payments(invoice_id, paid_at desc);

do $$
declare t text;
begin
  foreach t in array array['workspace_settings','service_packages','sales_deals','tasks','support_tickets','invoices','invoice_payments'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "authenticated workspace access" on public.%I', t);
    execute format('create policy "authenticated workspace access" on public.%I for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null)', t);
  end loop;
end $$;

grant select, insert, update, delete on public.workspace_settings, public.service_packages,
  public.sales_deals, public.tasks, public.support_tickets, public.invoices,
  public.invoice_payments to authenticated;

do $$
declare t text;
begin
  foreach t in array array['service_packages','sales_deals','tasks','support_tickets','invoices'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;
