# Preview Agent

*Context*: Generates personalized preview URLs for leads that have been scored by the AI agent. Uses **per-industry HTML templates** and deploys each lead's filled HTML to Vercel via the Vercel API, giving each lead a unique deployment URL that looks like a real website.

**Pipeline-only**: This agent is only called from the pipeline orchestrator (`src/pipeline/index.ts`). Standalone execution is disabled.

*Key responsibilities*:
- Read leads where `status='scored'` and `score >= 80` (high-quality leads only).
- Use `business_type` to pick the correct industry template from `src/preview/templates/` (e.g., `home_decor_template.html` for home decor leads).
- Substitute `{{BUSINESS_NAME}}`, `{{BUSINESS_TYPE}}`, `{{CITY}}`, `{{PHONE}}` placeholders in the selected template.
- Deploy the filled HTML to Vercel via the **Vercel API** (`src/preview/deployer.ts`) — each lead gets a unique `vercel.app` URL.
- Store the filled HTML in `html_template` column and the Vercel URL in `preview_url` column.
- Update lead `status` to `ready_to_send`.

*Isolation*: No AI calls, no message sending. Reads from Supabase, deploys to Vercel, writes `preview_url` back to Supabase. Can be bypassed in MVP (dashboard renders template inline).

*Template selection*:
- `src/preview/templates.ts` maps `business_type` strings to template files.
- Supports fuzzy matching (spaces ↔ underscores, partial matches).
- Falls back to `default_template.html` for unknown business types.

*Environment variables*:
- `VERCEL_TOKEN` — Vercel access token (get from https://vercel.com/account/tokens)
- `VERCEL_PROJECT_ID` — Vercel project ID for preview deployments
- `VERCEL_TEAM_ID` — (Optional) Vercel team ID if using Teams

*Files in this agent*:
| File | Purpose |
|------|---------|
| `templates/home_decor_template.html` | Home decor industry template |
| `templates/interior_designer_template.html` | Interior designer industry template |
| `templates/real_estate_template.html` | Real estate industry template |
| `templates/default_template.html` | Fallback template for unknown types |
| `templates.ts` | Template picker — maps `business_type` to template file |
| `deployer.ts` | Vercel API deployment — uploads HTML, polls for ready URL |
| `index.ts` | Main logic: read scored leads → pick template → fill → deploy → update Supabase |
| `agent.md` | This file |
