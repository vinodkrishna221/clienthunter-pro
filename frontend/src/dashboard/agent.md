# Dashboard Agent

*Context*: Provides the server-side logic for the Next.js UI. Reads lead data from Supabase and exposes pages/endpoints that the frontend consumes.

*Key responsibilities*:
- **Lead table view**: Fetch paginated leads with columns: `name`, `business_type`, `address`, `phone`, `website`, `rating`, `reviews_count`, `score`, `status`, `preview_url`, `sent_date`.
- **Single-lead detail**: Show AI-generated `message`, score breakdown, and render `html_template` (or `preview_url`) in an iframe.
- **Filters**: By `status` (new/scored/ready_to_send/sent/failed), by `score` range, by `business_type`.
- **Actions**: Trigger re-scrape, manually mark status, view preview.
- Default to **Server Components** (`app/` directory). Use `'use client'` only for interactive elements (filters, buttons).
- Read-only from Supabase — no direct calls to scraping, AI, or outbound services.

*Isolation*: No business logic — purely a read layer over Supabase. All mutation (scoring, sending, etc.) happens via the pipeline/agents.

*Pages*:
| Route | Purpose |
|-------|---------|
| `/` | Lead table with filters and pagination |
| `/leads/[id]` | Lead detail: score, message, preview, status history |

*Environment variables*:
- `SUPABASE_URL`, `SUPABASE_KEY` (read-only dashboard access)
