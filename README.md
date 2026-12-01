# Clientflow

Clientflow is the shared client and business-operations workspace for Veltrix. Beshoy and Omar use separate sign-in accounts with equal access to the same records.

## Technology

- Next.js 15 App Router and TypeScript
- Supabase Postgres, Auth, Row Level Security and Realtime
- Vercel production hosting
- Warm, responsive interface designed for desktop and mobile

## Available modules

- **Dashboard** — shared business overview, key counts and recent activity
- **Clients** — client directory, profiles, contacts, notes and relationship history
- **Enquiry inbox** — central intake, review and manual conversion to clients
- **Follow-ups** — due dates, priorities, overdue tracking and completion
- **Communication** — WhatsApp click-to-chat, email/call/meeting notes and a shared conversation timeline
- **Sales pipeline** — opportunities, values, probabilities and stage updates
- **Proposals & websites** — proposal records, repository/preview/live links, status and version history
- **Service pricing** — shared package catalogue, editable prices and cost-based gross-margin estimates
- **Partner chat** — private, realtime conversation between the two approved workspace accounts
- **Customer support** — support tickets, priorities and status tracking
- **Activity log and notifications** — shared change history and new-enquiry/support alerts
- **Tasks and finance** — available as optional modules; both are disabled by default and must be enabled in Workspace Settings

AI assistance and automations are intentionally unavailable until a free provider and safe execution rules are configured. No paid AI fallback or automated WhatsApp sending is enabled.

## Localization status

Workspace Settings now supports English/Arabic language preference, Cairo and other timezone choices, and seven default currencies. Arabic enables right-to-left document direction and Arabic navigation labels. The communication composer includes editable English and Arabic templates. Individual module page content is not yet fully translated.

## Product rules

- Beshoy and Omar have separate accounts and equal workspace capabilities.
- Only the two approved partner accounts can access workspace data.
- Enquiries enter the central inbox first; conversion into a client is always a deliberate action.
- WhatsApp opens a prefilled chat for manual sending. Clientflow does not send WhatsApp messages automatically.
- Financial records are internal tracking only; the CRM does not process card or bank payments.
- One active proposal per client; revisions are stored as proposal versions.
- Optional Tasks and Finance modules are disabled by default.

## Local development

1. Install Node.js 20.9 or later.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Add the dedicated Clientflow Supabase URL and publishable key.
5. Run `npm run dev`.

## Environment variables

Browser-safe variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_APP_URL`

Server-only variables for the enquiry webhook:

- `SUPABASE_SERVICE_ROLE_KEY` — never expose with a `NEXT_PUBLIC_` prefix
- `ENQUIRY_WEBHOOK_SECRET` — a long random secret shared only with trusted proposal-site servers

Never commit secrets, database passwords, real client records or credentials.

## Authentication and data security

- Supabase Auth sessions are managed with `@supabase/ssr`.
- Database Row Level Security restricts shared workspace records to the two approved partner emails.
- Public sign-up should remain disabled; create partner accounts through Supabase Auth administration.
- Use only the Supabase publishable key in browser code.
- Enable Supabase leaked-password protection in Auth password security settings.
- Do not store the Supabase service-role key in GitHub, browser code or client-side environment variables.

## Enquiry integration

Clientflow exposes `POST /api/enquiries` for trusted proposal websites. It validates a shared secret, stores submissions in the central inbox, and never creates clients automatically.

See [the enquiry webhook integration guide](docs/enquiry-webhook.md) for the request format and setup steps.

The SAT Math and Gabr Academy proposal forms now include server-side forwarding code into Clientflow. They are **not considered connected** until the matching Production environment secrets are configured and test enquiries are confirmed in Clientflow. See `docs/enquiry-webhook.md` for setup. Mohamed Ismail and Maximo Gold still need integration from their active source repositories.

## Database migrations

Database schema changes are tracked under `supabase/migrations`. Apply the migrations to the dedicated Clientflow Supabase project before deploying changes that depend on new tables or columns.

## Deployment

The Vercel project is connected to the `main` branch. A GitHub push may trigger a deployment, but production is considered live only after Vercel reports the deployment as **Ready** and the deployed application passes a sign-in and core-workflow smoke test.
