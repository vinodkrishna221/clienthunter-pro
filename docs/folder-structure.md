# Project Folder Structure

| Folder | Description |
|-------|-------------|
| `scraper/` | Contains the Apify/SerpAPI integration code that pulls local‑business data from Google Maps and writes raw lead JSON into Supabase. |
| `ai/` | Holds the OpenRouter prompt templates, request helpers and logic that scores leads, generates personalized messages and HTML website previews. |
| `outbound/` | Implements the outreach layer – email (Mailgun/Gmail) and WhatsApp (Meta Cloud API) – with rate‑limit handling and status updates. |
| `preview/` | Scripts that take the generated HTML, bundle it and deploy to Vercel/Netlify, returning a preview URL stored back in Supabase. |
| `dashboard/` | Next.js (or Bolt/Lovable) UI code, Supabase client wrappers and page components for viewing leads, preview links and outreach status. |
| `pipeline/` | Orchestrator (`pipeline.js` / GitHub Action workflow) that wires together scraping → AI → preview → outreach → DB updates. |
| `infra/` | Terraform or simple shell scripts for provisioning Supabase, Vercel projects and secret management. |
| `tests/` | Minimal unit/integration tests for each module (scraper, AI, outbound, preview) using Jest or Vitest. |
| `docs/` | Project documentation – this folder, architecture diagram, roadmap, usage guides, and future feature specs. |
| `scripts/` | Helper utilities (e.g., seed data, cleanup scripts, CLI wrappers) used during development and CI. |

These directories form the backbone of the MVP and will be populated gradually in upcoming sessions.