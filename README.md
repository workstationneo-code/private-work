# CLIENTFLOW CRM

Private client-management and business-operations CRM for Omar and Beshoy.

## Stack
- Next.js 15 App Router + TypeScript
- Tailwind CSS
- Supabase Postgres, Auth, and Realtime
- Vercel hosting

## Product rules
- Omar and Beshoy have separate accounts and equal full access.
- No role-based or partner-specific feature restrictions.
- Shared client and business records.
- Arabic and English interfaces with proper RTL support.
- Enquiries enter a central inbox before being converted into client records.
- WhatsApp communication is click-to-chat/manual send; no WhatsApp API automation.
- AI, Finance, and Tasks & Teamwork are included in the roadmap but disabled by default.
- AI provider restriction: NVIDIA API free tier only; no paid fallback or automatic spending.

## Local setup
1. Install Node.js 20.9+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Add the dedicated Clientflow Supabase project URL and publishable key.
5. Run `npm run dev`.

## Authentication and data safety
- Supabase Auth uses server-managed cookies through `@supabase/ssr`.
- Protected routes validate JWT claims; an unconfigured deployment is sent to the setup screen.
- Only publishable Supabase keys belong in browser-exposed environment variables.
- Never commit service-role/secret keys, database passwords, client records, or real credentials.
- Create only the two approved partner accounts; public sign-up must remain disabled.
- All exposed database tables must have Row Level Security policies before application access is enabled.

## Integrations
- SAT Proposal enquiries: `https://sat-proposal-1.vercel.app/admin` is the source admin URL; integration requires a secured webhook/API on the source system.
- Vercel deployment must be connected to this repository's `main` branch.
- This repository is the source of truth for the CRM application.
