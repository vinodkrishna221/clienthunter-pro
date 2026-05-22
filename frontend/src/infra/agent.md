# Infra Agent

*Context*: Holds scripts for provisioning and configuring cloud resources used by the MVP.

*Key responsibilities*:
- **Supabase**: Apply migrations (`supabase/migrations/`), verify `leads` table has all columns (`business_type`, `reviews_count`, `score`, `message`, `preview_url`, `html_template`, `status`, `sent_date`, `permanently_closed`, `last_scraped_at`).
- **Preview app deployment**: Deploy the single dynamic preview app to Vercel (Phase 2). For MVP, dashboard renders `template.html` inline — no deployment needed.
- **Secrets management**: Push required env vars to each platform:
  - Scraper: `APIFY_API_TOKEN`, `SCRAPER_BATCH_SIZE`
  - AI: `OPENROUTER_API_KEY`
  - Preview: `PREVIEW_BASE_URL` (the Vercel deployment URL)
  - Outbound: `MAILGUN_API_KEY`, `MAILGUN_DOMAIN`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `OUTBOUND_DELAY_MS`
  - Dashboard: `SUPABASE_URL`, `SUPABASE_KEY`
- Provides a `setup.sh` entry point for bootstrapping the stack.

*Isolation*: No business logic — solely infrastructure provisioning and configuration.

*Files in this agent*:
| File | Purpose |
|------|---------|
| `setup.sh` | Bootstrap: apply migrations, deploy preview app, set secrets |
| `verify-schema.ts` | Check all required Supabase columns exist |
| `agent.md` | This file |
