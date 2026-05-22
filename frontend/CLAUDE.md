# CLAUDE.md

> **Last Updated**: 2026-05-17

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ClientHunter Pro is a lead generation, outreach automation, and AI voice calling tool for web agency owners. It has **two main systems**:

1. **Stage 1 — Lead Outreach Pipeline** (TypeScript/Next.js): Scrapes local businesses from Google Maps, scores them with AI, generates personalized website previews, and sends outreach via email/WhatsApp.
2. **Stage 2 — AI Voice Calling Pipeline** (Python/FastAPI): Makes automated AI phone calls to qualified leads using LiveKit + Gemini Live via Vobiz SIP telephony.

Both systems share a single **Supabase (PostgreSQL)** database.

**Frontend Stack**: Next.js 15 (App Router, Turbopack), TypeScript 5.8 (strict), Tailwind CSS v4, shadcn/ui (New York style), pnpm 9.
**Backend Stack**: FastAPI (Python), LiveKit Agents SDK, Gemini Live, Vobiz SIP.

## Common Commands

### Frontend (`frontend/`)

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start Turbopack dev server (port 3000) |
| `pnpm build` | Production build |
| `pnpm start` | Start production server |
| `pnpm lint` | Run ESLint checks |
| `pnpm lint:fix` | Auto-fix ESLint issues |
| `pnpm typecheck` | TypeScript type checking (`tsc --noEmit`) |
| `pnpm format` | Format code with Prettier |
| `pnpm format:check` | Check formatting without writing |
| `pnpm scrape` | Run scraper CLI (`tsx src/scraper/cli.ts`) |
| `pnpm test` | Execute test suite |

**Scraper CLI usage**: `tsx src/scraper/cli.ts --location "Hyderabad" --type "interior designer"`

### Backend (`Backend/LIvekitAIVoice/`)

| Command | Description |
|---------|-------------|
| `uvicorn server:app --host 0.0.0.0 --port 8000 --reload` | Start FastAPI server |
| `python agent.py start` | Start LiveKit agent worker |
| `docker compose up --build` | Start both via Docker |

## Architecture

### Unified Pipeline — Two Stages

```
STAGE 1 — LEAD OUTREACH (TypeScript/Next.js):
Lead Scraper → AI Scorer → HTML Preview → Outbound (Email/WhatsApp)
     ↓              ↓               ↓                ↓
  Supabase DB ←─────────────────────────────────────┘

STAGE 2 — AI VOICE CALLING (Python/FastAPI):
Call Scheduler → Check System → AI Voice Agent → SIP Call (Vobiz)
     ↓              ↓               ↓                ↓
  Supabase DB ←─────────────────────────────────────┘

DASHBOARD (Next.js):
Lead Mgmt │ Voice Dashboard │ Campaigns │ CRM │ Settings
```

### Stage 1 Agent Responsibilities

| Agent | Path | Purpose |
|-------|------|---------|
| **Pipeline** | `src/pipeline/` | Orchestrator: triggers scraper → AI → preview → outbound in sequence |
| **Scraper** | `src/scraper/` | Pulls business listings from Apify Google Maps API, upserts to Supabase `leads` table |
| **AI** | `src/ai/` | Scores leads, generates personalized messages via OpenRouter API |
| **Preview** | `src/preview/` | Deploys HTML templates to hosting, stores preview URLs in Supabase |
| **Outbound** | `src/outbound/` | Sends messages via Mailgun or WhatsApp (Meta Cloud API), updates lead status |

### Stage 2 Backend Components

| Component | File | Purpose |
|-----------|------|---------|
| **FastAPI Server** | `server.py` | REST API — 21 endpoints for calls, campaigns, stats, CRM, agent profiles, settings, logs |
| **Agent Worker** | `agent.py` | LiveKit agent — Gemini Live AI + SIP dialing via Vobiz |
| **Database Ops** | `db.py` | Supabase CRUD for call_logs, appointments, campaigns, settings, contact_memory |
| **Agent Tools** | `tools.py` | AI tools — appointment booking, call logging, contact memory |
| **Config** | `config.py` | Environment variable loading and validation |
| **Prompts** | `prompts.py` | Voice agent system prompt templates |

### Communication Pattern

| Channel | Direction | Purpose |
|---------|-----------|---------|
| **Supabase Direct** | Frontend → DB | Read leads, dashboard stats, lead management |
| **FastAPI REST** | Frontend → Backend → LiveKit | Voice calls, campaigns, agent profiles, settings |
| **Next.js Proxy** | `/voice-api/*` → `localhost:8000/api/*` | CORS-free frontend → backend communication |

### Database Schema (Supabase `leads` table)

```sql
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  phone text not null,
  website text,
  rating numeric not null,
  maps_url text,
  created_at timestamp with time zone default now()
);
-- Unique index for upsert: (name, address)
```

Key columns added by pipeline agents: `score`, `message`, `html_template`, `preview_url`, `status`, `sent_date`.

Voice tables: `call_logs`, `appointments`, `campaigns`, `settings`, `error_logs`, `contact_memory`, `agent_profiles`.

### Path Aliases

`@/` maps to `src/` (configured in `tsconfig.json` and `components.json`). Example: `import { supabase } from '@/lib/supabase'`.

## Environment Variables

### Frontend (`.env` / `.env.local`)

```
APIFY_API_TOKEN=            # Apify Google Maps scraper token
SUPABASE_URL=               # Supabase project URL
SUPABASE_KEY=               # Supabase anon key
SCRAPER_BATCH_SIZE=100      # Batch size for Supabase upserts
OPENROUTER_API_KEY=         # OpenRouter API key (50 free daily requests)
MAILGUN_API_KEY=            # Mailgun sandbox key (5k emails/mo)
MAILGUN_DOMAIN=             # Mailgun domain
WHATSAPP_TOKEN=             # Meta WhatsApp Cloud API token (1k msgs/mo)
WHATSAPP_PHONE_ID=          # WhatsApp phone number ID
NEXT_PUBLIC_VOICE_BACKEND_URL=http://localhost:8000  # Voice backend URL
```

### Backend (`Backend/LIvekitAIVoice/.env`)

```
LIVEKIT_URL=                # LiveKit Cloud WebSocket URL
LIVEKIT_API_KEY=            # LiveKit API key
LIVEKIT_API_SECRET=         # LiveKit API secret
GOOGLE_API_KEY=             # Gemini Live API key
VOBIZ_SIP_DOMAIN=           # Vobiz SIP domain
VOBIZ_USERNAME=             # Vobiz credentials
VOBIZ_PASSWORD=             # Vobiz password
VOBIZ_OUTBOUND_NUMBER=      # Caller ID (+91 number)
SUPABASE_URL=               # Same Supabase project as frontend
SUPABASE_SERVICE_KEY=       # ⚠ SERVICE role key (not anon key)
```

> **⚠ Critical**: Backend uses Supabase SERVICE key (full access). Frontend uses anon/public key. Different keys, same project.

## Key Conventions

- **Agent isolation**: Stage 1 agents are stateless, rely on Supabase for persistence. No direct imports between agent modules.
- **Server Components**: Default for Next.js pages. Add `'use client'` only when using hooks/event handlers/browser APIs.
- **Formatting**: Single quotes, semicolons, trailing commas (es5), LF line endings (see `.prettierrc`).
- **TypeScript**: Strict mode enabled, `noUnusedLocals`/`noUnusedParameters` on, `noUncheckedIndexedAccess` enabled.
- **Tests**: Mock all external services (Apify, OpenRouter, Mailgun, Vercel, LiveKit). See `src/tests/agent.md`.
- **Outbound rate limits**: 30-60 second delay between sends to avoid WhatsApp/email bans.
- **RLS**: Row Level Security is disabled on `leads` table for MVP.
- **PowerShell**: Use `;` to chain commands (not `&&`).

## Adding shadcn/ui Components

```bash
pnpm dlx shadcn@latest add [component-name]
```

Components install to `src/components/ui/`. Configure via `components.json` (New York style, base color zinc).

## Integration Status (Backend ↔ Frontend)

The voice backend and frontend share a Supabase database but are **not yet connected via REST API**. See `docs/instructions.md` at the project root for the complete 5-part integration guide.

Key pending steps:
- Run `supabase_schema.sql` in Supabase SQL Editor
- Add `NEXT_PUBLIC_VOICE_BACKEND_URL` to frontend `.env.local`
- Configure Next.js proxy rewrites in `next.config.ts`
- Create `src/lib/voice-api.ts` API client
- Build `/voice/*` pages

## Free Tier Services

| Service | Free Quota |
|---------|------------|
| Apify | $5/mo free credits (~300 requests) |
| OpenRouter | 50 daily requests |
| Mailgun | 5k emails/mo (sandbox) |
| Meta WhatsApp | 1k messages/mo (sandbox) |
| Supabase | 500MB storage |
| Vercel | Unlimited static builds |
| LiveKit | Free tier available |
