# Project Folder Structure

> **Last Updated**: 2026-05-28 | **Version**: 3.0

## Root Structure

```
clienthunter-pro/
├── frontend/           # Next.js 15 dashboard + voice UI
├── Backend/            # Python FastAPI — voice agent + full pipeline
├── docs/               # Root-level integration & migration specs
├── .agents/            # Agent skills configuration
└── .claude/            # Claude Code configuration
```

---

## Frontend (`frontend/`)

> **Note**: After the pipeline migration, the TypeScript pipeline modules (`src/scraper/`, `src/ai/`, `src/preview/`, `src/outbound/`, `src/pipeline/`) and Vercel API routes (`src/app/api/pipeline/*`, `src/app/api/webhooks/`) have been **deleted**. The pipeline is now fully handled by the Python backend.

### Source Files (`frontend/src/`)

| Folder | Description |
|--------|-------------|
| `src/app/` | Next.js App Router pages — `/leads`, `/pipeline`, `/settings`, `/voice/*` |
| `src/app/api/` | Remaining API routes only (no pipeline routes — those are on the backend) |
| `src/components/` | React UI components (leads table, status chips, sidebar, stats cards, modals, etc.) |
| `src/lib/` | Shared utilities — Supabase client helpers, `cn()` class merger, `voice-api.ts` client |
| `src/hooks/` | Custom React hooks (e.g., `useLocalStorage`, `useVoiceStats`) |
| `src/types/` | Shared TypeScript interfaces (`Lead`, `ScoringInput`, etc.) |
| `src/utils/` | Common helper functions |
| `src/dashboard/` | Dashboard-specific server logic and Supabase client wrappers |
| `src/settings/` | Settings management logic (API key management, `database-schema.ts`) |
| `src/infra/` | One-time provisioning scripts for Supabase/Vercel/secrets |
| `src/scripts/` | Dev/CI helpers (seed data, cleanup scripts) |
| `src/tests/` | Unit/integration tests for each module using Jest or Vitest |

### Config Files

| File | Description |
|------|-------------|
| `next.config.ts` | Next.js config with **two proxy rewrites**: `/pipeline-api/*` → backend:8000, `/voice-api/*` → backend:8000 |
| `.env.local` | Environment variables (see below) |
| `tailwind.config.ts` | Tailwind CSS v4 config |
| `tsconfig.json` | TypeScript strict mode config |
| `components.json` | shadcn/ui component registry |

### Frontend Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Supabase anon key (for frontend reads) |
| `SUPABASE_SERVICE_KEY` | ✅ | Supabase service key (for server-side writes) |
| `NEXT_PUBLIC_VOICE_BACKEND_URL` | ✅ | FastAPI backend URL (e.g. `http://localhost:8000`) |

> **Note**: The pipeline credentials (Apify, OpenRouter, Vercel, Mailgun, WhatsApp) are stored per-user in the Supabase `settings` table and sent as a `variables` dict in the request body to the backend — they are NOT environment variables in the frontend.

---

## Backend (`Backend/LIvekitAIVoice/`)

The backend serves two purposes:
1. **AI Voice Pipeline**: LiveKit agent + voice API
2. **Lead Outreach Pipeline**: All 5 pipeline stages (scraper → scorer → AI → preview → outbound)

### Core Files

| File | Description |
|------|-------------|
| `server.py` | FastAPI REST API — 21 voice endpoints + 4 pipeline endpoints (25+ total) |
| `db.py` | Supabase helpers — `_adb(url, key)` async client, `_creds_to_url_key(creds)` extractor |
| `agent.py` | LiveKit agent worker — connects to Gemini Live AI, handles SIP dialing via Vobiz |
| `tools.py` | AI agent tools — appointment booking, call logging, contact memory, call transfer |
| `config.py` | Environment variable loading and validation |
| `prompts.py` | System prompt templates for the AI voice agent |
| `create_trunk.py` | LiveKit SIP trunk creation utility for Vobiz integration |
| `make_call.py` | Utility for dispatching individual outbound calls |
| `supabase_schema.sql` | SQL migration for voice-related tables |
| `requirements.txt` | Python dependencies (FastAPI, LiveKit, Supabase, aiohttp, etc.) |
| `Dockerfile` | Container definition for production deployment |
| `docker-compose.yml` | Docker Compose config for running backend + agent together |
| `dashboard/` | Built-in lightweight HTML dashboard (standalone, separate from Next.js) |

### Pipeline Modules (NEW — Migrated from Vercel)

| File | Description | Replaces |
|------|-------------|---------|
| `pipeline_scraper.py` | Apify Google Maps integration — start run, fetch dataset, upsert to Supabase | `src/scraper/*.ts` |
| `pipeline_scorer.py` | Weighted scoring algorithm (0-100) + delete low-quality leads | `src/ai/scorer.ts` |
| `pipeline_ai.py` | OpenRouter LLM calls — generate personalized outreach messages | `src/ai/client.ts`, `prompts.ts`, `index.ts` |
| `pipeline_preview.py` | Template lookup from Supabase, fill placeholders, deploy to Vercel API | `src/preview/*.ts` |
| `pipeline_outbound.py` | Email (Mailgun) + WhatsApp (Meta Cloud API) send with 30s rate limiting | `src/outbound/index.ts` |
| `pipeline_orchestrator.py` | Sequential pipeline runner — calls all 5 stages, updates `pipeline_runs` table | `src/pipeline/index.ts` |

### Backend Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `LIVEKIT_URL` | ✅ | LiveKit Cloud WebSocket URL |
| `LIVEKIT_API_KEY` | ✅ | LiveKit API key |
| `LIVEKIT_API_SECRET` | ✅ | LiveKit API secret |
| `GOOGLE_API_KEY` | ✅ | Google Gemini API key |
| `PIPELINE_WEBHOOK_URL` | ✅ | Public URL for Apify webhooks (`https://your-backend.com/api/pipeline/webhook/apify`) |

> **Note**: Supabase URL/key, Apify token, OpenRouter key, Vercel token, Mailgun key, and WhatsApp token are passed per-request in the `variables` dict (SaaS credential pattern). They are NOT env vars in the backend.

---

## Root Docs (`docs/`)

| File | Description |
|------|-------------|
| `instructions.md` | v3.0 complete integration guide (backend ↔ frontend) |
| `instructions_pipeline_migration.md` | Full pipeline migration spec (Parts 1–6) — **status: MIGRATION COMPLETE** |
| `PIPELINE_MIGRATION_PROMPTS.md` | Task prompts: PART 1 — Database Changes (templates table) |
| `PIPELINE_MIGRATION_PROMPTS_PART2.md` | Task prompts: PART 2 — Python pipeline modules (6 modules) |
| `PIPELINE_MIGRATION_PROMPTS_PART3.md` | Task prompts: PART 3 — FastAPI endpoints (4 endpoints) |
| `PIPELINE_MIGRATION_PROMPTS_PART4.md` | Task prompts: PARTS 4–6 — Frontend changes, cleanup, verification |
| `FR_BD_CONNECTION_PROMPT.md` | Build plan: Tasks 1–5 (voice backend ↔ frontend connection) |
| `FR_BD_CONNECTION_PROMPT_PART2.md` | Build plan: Tasks 6–10 (voice dashboard pages + scheduler) |

---

## Frontend Docs (`frontend/docs/`)

| File | Description |
|------|-------------|
| `architecture.md` | This unified architecture overview |
| `clienthunter-pro-roadmap.md` | Build roadmap (Weeks 1–8) |
| `clienthunter_pro_description.md` | Detailed project description for AI context |
| `folder-structure.md` | This file |
| `google_maps_scraper.md` | Apify Google Maps Scraper API reference |
| `plan-doc.md` | Detailed implementation plans for Scraper and AI agents |

---

## Key Path Reference

### Most Edited Files

| Path | What It Is |
|------|-----------|
| `frontend/src/app/pipeline/page.tsx` | Pipeline trigger UI — calls `/pipeline-api/*` |
| `frontend/src/app/leads/page.tsx` | Leads table — reads from Supabase directly |
| `frontend/src/app/voice/` | Voice dashboard pages |
| `frontend/src/lib/voice-api.ts` | TypeScript client for all voice API calls |
| `frontend/next.config.ts` | Proxy rewrites (pipeline-api + voice-api → backend) |
| `Backend/LIvekitAIVoice/server.py` | All FastAPI endpoints |
| `Backend/LIvekitAIVoice/pipeline_orchestrator.py` | Main pipeline runner |
| `Backend/LIvekitAIVoice/db.py` | Supabase helpers used by all backend modules |

### Database Migrations

| File | Purpose |
|------|---------|
| `Backend/LIvekitAIVoice/supabase_schema.sql` | Voice tables (call_logs, campaigns, appointments, etc.) |
| `frontend/src/settings/database-schema.ts` | Frontend schema reference (leads, templates, voice tables) |