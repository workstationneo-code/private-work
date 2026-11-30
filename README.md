# CLIENTFLOW CRM

Private client-management and business-operations CRM for Omar and Beshoy.

## Stack
- Next.js App Router
- TypeScript
- Tailwind CSS
- PostgreSQL (database integration to be configured)
- Independent CRM authentication

## Project principles
- Omar and Beshoy have separate accounts and equal full access.
- No role-based or partner-specific feature restrictions.
- Arabic and English interfaces with proper RTL support.
- Light and dark themes.
- Enquiries enter a central inbox before being converted into client records.
- WhatsApp communication is click-to-chat/manual send; no WhatsApp API automation.
- AI, Finance, and Tasks & Teamwork are included in the roadmap but disabled by default.
- AI provider restriction: NVIDIA API free tier only; no paid fallback or automatic spending.

## Development
Install dependencies with `npm install`, then run `npm run dev`.

This repository is the source of truth for the CRM application. Do not store credentials or API keys in source control.
