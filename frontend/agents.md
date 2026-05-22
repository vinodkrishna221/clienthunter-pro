# Global Agents Overview

> **Last Updated**: 2026-05-17

ClientHunter Pro uses an **agent-based architecture** split into two stages. Stage 1 agents (TypeScript) handle lead generation and outreach. Stage 2 agents (Python) handle AI voice calling.

## Stage 1 — Lead Outreach Agents (TypeScript)

- Each functional area lives under `frontend/src/` with its own `agent.md` describing purpose and I/O.
- **Pipeline Agent** (`src/pipeline/agent.md`) orchestrates the flow: scrape → AI → preview → outbound.
- All Stage 1 agents communicate **only via Supabase** tables; no direct module imports.

### Execution Flow
1. Run Pipeline (CLI or GitHub Action) → triggers Scraper (`src/scraper/agent.md`).
2. AI Agent enriches leads with scores + messages (`src/ai/agent.md`).
3. Preview Agent deploys HTML previews and stores URLs (`src/preview/agent.md`).
4. Outbound Agent sends email/WhatsApp messages (`src/outbound/agent.md`).
5. Dashboard reads Supabase for UI (`src/dashboard/`).

### Lead Status State Machine
```
new → scored → ready_to_send → sent
                                 ↘ failed
```

## Stage 2 — AI Voice Calling Agents (Python)

- The voice system runs as a **separate Python backend** at `Backend/LIvekitAIVoice/`.
- It shares the **same Supabase database** as Stage 1.
- Frontend communicates with Stage 2 via **FastAPI REST API** (proxied through Next.js rewrites).

### Components
| Component | File | Purpose |
|-----------|------|---------|
| **FastAPI Server** | `server.py` | REST API — calls, campaigns, stats, CRM, agent profiles, settings, logs |
| **Agent Worker** | `agent.py` | LiveKit agent — Gemini Live AI + SIP dialing via Vobiz |
| **Database Ops** | `db.py` | Supabase CRUD for call_logs, appointments, campaigns, etc. |
| **Agent Tools** | `tools.py` | AI tools — appointment booking, call logging, contact memory |
| **Prompts** | `prompts.py` | Voice agent system prompt templates |

### Voice Pipeline Flow
1. Call Scheduler picks qualified leads from campaigns.
2. Check System verifies lead call status (skip already-called, retry no-answers).
3. AI Voice Agent (LiveKit + Gemini Live) makes the call via Vobiz SIP.
4. Agent tools log outcomes, book appointments, save contact memory to Supabase.
5. Voice Dashboard shows stats, call logs, campaigns, appointments, CRM.

### Call Status Flow
```
call_scheduled → calling → completed
                              ↓
                   ┌──────────┼──────────┐
                   ▼          ▼          ▼
                booked   not_interested  no_answer
                                           ↓
                                    retry (if < max)
```

## Key Commands

### Frontend
1. `pnpm dev` – start Turbopack dev server (port 3000).
2. `pnpm lint; pnpm typecheck` – run linting then TypeScript check before any commit.
3. `pnpm test` – execute full test suite.
4. `pnpm build; pnpm start` – production build and serve.

### Backend
1. `uvicorn server:app --host 0.0.0.0 --port 8000 --reload` – start FastAPI.
2. `python agent.py start` – start LiveKit agent worker.
3. `docker compose up --build` – start both via Docker.

## Conventions & Gotchas
- Use the `@/` alias for imports (`src/` root).
- Stage 1 agents must be **stateless**; rely on Supabase for persistence.
- Stage 2 backend uses Supabase **SERVICE key** (full access), not the anon key.
- Tests mock external services; ensure any new external calls are added to mocks.
- Infra scripts (`src/infra/`) are run once (or in CI) to provision Supabase/Vercel; do not invoke during normal runs.
- Scripts (`src/scripts/`) contain one-off helpers – not part of the production pipeline.
- Use `;` to chain PowerShell commands (not `&&`).

## Relevant Docs
- `frontend/docs/architecture.md` — Full unified pipeline diagram.
- `docs/instructions.md` — Backend ↔ Frontend integration guide (5 parts).
- `frontend/docs/clienthunter_pro_description.md` — Detailed schema and design decisions.
- `frontend/docs/clienthunter-pro-roadmap.md` — Week-by-week build plan.
- Individual `agent.md` files under each `src/*/` directory.
