-- Enforce the approved rule at the database level: one active proposal per client.
-- Rejected, expired and lost proposals remain as historical records.
create unique index if not exists proposals_one_active_per_client
  on public.proposals(client_id)
  where status not in ('rejected','expired','lost');

create index if not exists proposals_status_created_idx
  on public.proposals(status, created_at desc);

create index if not exists proposal_versions_history_idx
  on public.proposal_versions(proposal_id, version_number desc);
