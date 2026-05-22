# Project Folder Structure

> **Last Updated**: 2026-05-17

## Root Structure

```
clienthunter-pro/
├── frontend/           # Next.js 15 dashboard + lead pipeline agents
├── Backend/            # Python-based AI voice calling system
├── docs/               # Root-level integration docs (backend ↔ frontend)
├── .agents/            # Agent configuration
└── .claude/            # Claude Code configuration
```

## Frontend (`frontend/`)

| Folder | Description |
|--------|-------------|
| `src/scraper/` | Apify Google Maps integration that pulls local-business data and writes raw lead JSON into Supabase. |
| `src/ai/` | OpenRouter prompt templates, request helpers, and logic that scores leads and generates personalized outreach messages. |
| `src/outbound/` | Outreach layer — email (Mailgun) and WhatsApp (Meta Cloud API) — with rate-limit handling and status updates. |
| `src/preview/` | HTML preview generation and deployment to Vercel/Netlify, returning a `preview_url` stored back in Supabase. |
| `src/pipeline/` | Orchestrator that sequences all 4 agents: scraping → AI → preview → outbound → DB updates. |
| `src/dashboard/` | Dashboard-specific server logic and Supabase client wrappers. |
| `src/app/` | Next.js App Router pages — `/leads`, `/pipeline`, `/settings`, and upcoming `/voice/*` routes. |
| `src/components/` | React UI components (leads table, status chips, sidebar, stats cards, etc.). |
| `src/lib/` | Shared utilities — Supabase client helpers, `cn()` class merger, and upcoming `voice-api.ts` client. |
| `src/hooks/` | Custom React hooks (e.g., `useLocalStorage`, upcoming `useVoiceStats`). |
| `src/types/` | Shared TypeScript interfaces (Lead, ScoringInput, etc.). |
| `src/utils/` | Common helper functions. |
| `src/infra/` | One-time provisioning scripts for Supabase/Vercel/secrets. |
| `src/scripts/` | Dev/CI helpers (seed data, cleanup scripts, CLI wrappers). |
| `src/tests/` | Unit/integration tests for each module using Jest or Vitest. |
| `src/settings/` | Settings management logic (env vars, credentials). |
| `docs/` | Frontend-specific documentation — architecture, roadmap, plan docs, scraper reference. |

## Backend (`Backend/LIvekitAIVoice/`)

| File/Folder | Description |
|-------------|-------------|
| `agent.py` | LiveKit agent worker — connects to Gemini Live AI, handles SIP dialing via Vobiz, conducts voice conversations. |
| `server.py` | FastAPI REST API — endpoints for calls, campaigns, stats, appointments, CRM, agent profiles, settings, logs. |
| `db.py` | Supabase database operations — CRUD for call_logs, appointments, campaigns, settings, contact_memory. |
| `tools.py` | AI agent tools — appointment booking, call logging, contact memory, call transfer. |
| `config.py` | Environment variable loading and validation. |
| `prompts.py` | System prompt templates for the AI voice agent. |
| `create_trunk.py` | LiveKit SIP trunk creation utility for Vobiz integration. |
| `make_call.py` | Utility for dispatching individual outbound calls. |
| `supabase_schema.sql` | SQL migration for voice-related tables (call_logs, appointments, campaigns, etc.). |
| `requirements.txt` | Python dependencies (FastAPI, LiveKit, Supabase, etc.). |
| `Dockerfile` | Container definition for production deployment. |
| `docker-compose.yml` | Docker Compose config for running backend + agent together. |
| `dashboard/` | Built-in lightweight HTML dashboard (standalone, separate from Next.js). |

## Root Docs (`docs/`)

| File | Description |
|------|-------------|
| `instructions.md` | Complete backend ↔ frontend integration guide (5 parts: architecture, config, API client, pages, deployment). |