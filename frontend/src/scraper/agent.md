# Scraper Agent

*Context*: Pulls local-business listings from Google Maps using Apify and writes normalized records into the Supabase `leads` table.

*Key responsibilities*:
- Accept `location` and `business_type` parameters from CLI or pipeline.
- Invoke the Apify HTTP endpoint (`compass~crawler-google-places`), handle response.
- Capture **full signal** from Apify: `title`, `address`, `phone`, `website`, `totalScore` (rating), `reviewsCount`, `permanentlyClosed`, `businessStatus`, `url` (maps_url), `category` (business type).
- **Filter out closed businesses** before Supabase write: skip `permanentlyClosed=true` or `businessStatus='CLOSED'`.
- Normalize fields and upsert into Supabase with columns: `name`, `address`, `phone`, `website`, `rating`, `maps_url`, `business_type`, `reviews_count`, `permanently_closed`, `last_scraped_at`.
- Use `onConflict: 'name,address'` for idempotent upserts.
- Set `status='new'` on upsert so the AI agent can pick it up.

*Isolation*: No direct dependence on AI, outbound, or UI layers — only on Apify API and Supabase.

*Files in this agent*:
| File | Purpose |
|------|---------|
| `types.ts` | `Lead` interface with full Apify fields |
| `client.ts` | Apify API client with error types (`ScraperError`) |
| `cli.ts` | Commander CLI: `--location`, `--type` |
| `index.ts` | Main logic: fetch → filter closed → upsert to Supabase |
