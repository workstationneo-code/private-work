-- Track the final deployed website and proposal expiry.
alter table public.proposals
  add column if not exists final_url text,
  add column if not exists expires_at date;
