# Scripts Agent

*Context*: Utility CLI helpers used during development, testing, and CI.

*Key responsibilities*:
- `seed-leads.ts`: Populate Supabase with synthetic lead data for testing all pipeline stages (scraper → AI → preview → outbound). Include varied scenarios: with/without website, high/low rating, open/closed businesses.
- `cleanup.ts`: Purge old leads, reset `status` for failed/stale leads (`processed_at` older than 24h with `status='processing'`), delete test data.
- `verify-env.ts`: Check all required env vars are set for each agent (scraper, AI, preview, outbound).
- `run-pipeline.ts`: Thin wrapper that executes the full pipeline: scraper → AI → preview → outbound with configurable stages (e.g., skip outbound for testing).

*Isolation*: Purely procedural helpers; does not contain core business logic. Scripts may call agent entry points but should not duplicate agent logic.

*Files in this agent*:
| File | Purpose |
|------|---------|
| `seed-leads.ts` | Generate test leads with all fields (including business_type, reviews_count, etc.) |
| `cleanup.ts` | Reset stale processing states, purge test data |
| `verify-env.ts` | Validate env vars for all agents |
| `run-pipeline.ts` | CLI wrapper for full or partial pipeline execution |
| `agent.md` | This file |
