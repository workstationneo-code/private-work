# Clientflow expansion — ten modules

This expansion adds the data foundation for the ten approved Veltrix modules.

## Modules
1. Leads & Marketing — campaign records and source attribution reporting built over the existing enquiry inbox.
2. Client Portal — invitation/access records; client-facing authentication and scoped views must be implemented before enabling invitations.
3. Project Management — projects and milestones linked to clients and proposals.
4. Services & Packages — uses the existing editable service_packages catalog.
5. Team Workspace — shared calendar/events alongside partner chat, tasks and activity.
6. Documents & Files — metadata records for private Supabase Storage objects; create a private bucket and signed-URL policies before upload UI.
7. Website Portfolio — website assets linked to proposals/projects, including repository and environment URLs.
8. Business Analytics — aggregate reports over enquiries, deals, campaigns, projects and sales_targets.
9. Automations — rules are stored disabled by default; no rule executes until a reviewed worker/trigger is implemented and enabled.
10. Global Search — clientflow_global_search RPC across clients, enquiries, projects and proposals, respecting RLS.

## Safety defaults
- Existing Beshoy and Omar shared-workspace access remains unchanged.
- No public client portal is activated by this migration.
- Automations remain disabled by default.
- Document storage must use a private bucket; never expose raw storage URLs.
- No external WhatsApp automation or paid AI provider is introduced.

## Deployment
Apply the new SQL migration to Supabase before deploying the matching app UI. The schema alone does not mean each user interface or workflow is complete.
