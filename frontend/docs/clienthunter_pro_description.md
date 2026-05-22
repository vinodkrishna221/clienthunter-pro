# ClientHunter Pro — Detailed Project Description

> **Last Updated**: 2026-05-17 | **Version**: 2.0

## What It Is

**ClientHunter Pro** is a personal lead-generation and outreach automation tool built for a solo web development agency owner. The core problem it solves: the owner was manually sending 30–50 cold outreach messages per day to local businesses and receiving zero replies — because those messages were generic.

ClientHunter Pro automates the entire workflow in two stages:

**Stage 1 — Lead Outreach Pipeline:**
1. **Scrape** local businesses from Google Maps by location + business type.
2. **Analyze** each lead with AI to score their likelihood of needing a website and generate a personalized outreach message.
3. **Generate** a one-page HTML website preview tailored to each lead's specific business.
4. **Deploy** that preview to a public URL (Vercel).
5. **Send** a personalized WhatsApp or email message to each lead that includes their unique preview link.

**Stage 2 — AI Voice Calling Pipeline:**
6. **Schedule** qualified leads for automated phone calls.
7. **Check** lead call status — skip already-called, retry no-answers with backoff.
8. **Call** leads using an AI Voice Agent (LiveKit + Gemini Live) via SIP telephony (Vobiz).
9. **Book** appointments automatically during the call.
10. **Track** all activity via a unified Next.js dashboard.

The "wow factor" is the website preview link in the outreach: instead of "I build websites, interested?", the message says "Here's a free preview of what your website could look like: [link]". Combined with a follow-up AI voice call, this creates a multi-channel approach that converts significantly better than cold messages alone.

---

## Tech Stack

### Frontend & Lead Pipeline

| Layer | Technology | Notes |
|---|---|---|
| **Framework** | Next.js 15 (App Router) | Deployed on Vercel, free tier |
| **Language** | TypeScript 5.8 (strict mode) | Used throughout frontend |
| **Styling** | Tailwind CSS v4 + shadcn/ui | CSS-first config via PostCSS |
| **Database** | Supabase (PostgreSQL) | Shared between frontend & backend |
| **Package Manager** | pnpm 9 | Hard-linked modules, fast installs |
| **Lead Scraping** | Apify (Google Maps actor) | $5/mo free credits |
| **AI / LLM (Scoring)** | OpenRouter (GPT-3.5 / Gemini) | Free tier: 50 requests/day |
| **Outreach: Email** | Mailgun sandbox | 5k emails/month free |
| **Outreach: WhatsApp** | Meta WhatsApp Cloud API | 1k messages/month sandbox |
| **Preview Hosting** | Vercel programmatic API | Each preview gets a unique slug |
| **Runtime scripts** | tsx | Runs TypeScript CLI scripts directly |

### AI Voice Backend

| Layer | Technology | Notes |
|---|---|---|
| **Backend Framework** | FastAPI (Python) | REST API on port 8000 |
| **Voice Platform** | LiveKit Cloud | WebRTC + SIP gateway |
| **AI / LLM (Voice)** | Gemini Live (real-time) | Sub-100ms latency conversations |
| **SIP Provider** | Vobiz | Indian phone numbers (+91) |
| **Agent Worker** | LiveKit Agents SDK (Python) | Runs voice AI agent process |
| **Deployment** | Docker / Cloud VM | Docker Compose or systemd |

---

## Pipeline Architecture

### Stage 1 — Lead Outreach Pipeline

All agents communicate **only via Supabase** — no direct imports between modules.

```
Trigger (CLI / GitHub Action)
  │
  ▼
[1] Scraper Agent  ──────────────────────────────────────┐
    - Calls Apify Google Maps actor                       │
    - Maps JSON → Lead objects                            │
    - Upserts to Supabase `leads` table                   │
    - Sets status = 'new'                                 │
                                                          ▼
[2] AI Agent  ────────────────────────────────────────────┐
    - Fetches leads WHERE status = 'scored'               │
    - Builds a structured prompt per lead                 │
    - Calls OpenRouter API (GPT-3.5 / Gemini)             │
    - Generates personalized outreach message             │
    - Validates with Zod schema                           │
    - Upserts message back to lead row                    │
                                                          ▼
[3] Preview Agent ────────────────────────────────────────┐
    - Fetches leads WHERE status = 'scored' + has message │
    - Generates HTML landing page via AI                  │
    - Deploys to Vercel via programmatic API              │
    - Stores preview_url in lead row                      │
    - Sets status = 'ready_to_send'                       │
                                                          ▼
[4] Outbound Agent ───────────────────────────────────────┐
    - Fetches leads WHERE status = 'ready_to_send'        │
    - Sends personalized email (Mailgun) or WhatsApp      │
    - Message body = AI message + preview_url             │
    - 30-60s delay between sends (rate limit protection)  │
    - Sets status = 'sent' (or 'failed' on error)         │
                                                          ▼
[5] Dashboard (Next.js UI)
    - /leads — table of all leads with filters/sorting
    - /pipeline — trigger and monitor pipeline runs
    - /settings — configure API keys and credentials
```

The **Pipeline Agent** (`src/pipeline/index.ts`) orchestrates all 4 steps in sequence. It's designed so that:
- If the scraper fails → abort (nothing to process).
- If AI fails on one lead → that lead gets `status='failed'`, pipeline continues with others.
- If preview fails → skip (outbound still sends message without preview URL).
- If outbound fails → that lead gets `status='failed'`, continue with remaining.

### Stage 2 — AI Voice Calling Pipeline

The voice system runs as a **separate Python backend** that shares the same Supabase database.

```
[6] Call Scheduler (Campaign Manager)  ──────────────────┐
    - Picks qualified leads from campaigns                │
    - Enforces call time windows (10 AM – 7 PM IST)      │
    - Respects rate limits / concurrent call limits       │
                                                          ▼
[7] Check System  ───────────────────────────────────────┐
    - Queries DB for lead's call status                   │
    - NOT DONE → dispatch call                            │
    - DONE + Booked → skip (success)                      │
    - DONE + Not Interested → skip (dead lead)            │
    - DONE + No Answer → retry if under max attempts      │
                                                          ▼
[8] AI Voice Agent (LiveKit + Gemini Live)  ─────────────┐
    - Creates LiveKit room                                │
    - Dials lead via Vobiz SIP                            │
    - Gemini Live conducts real-time conversation         │
    - Uses tools to book appointments, log outcomes       │
    - Saves call_logs, appointments to Supabase           │
                                                          ▼
[9] Voice Dashboard (Next.js Frontend)
    - /voice — call stats, booking rates, timeline
    - /voice/calls — call log table
    - /voice/campaigns — create/manage calling campaigns
    - /voice/appointments — view booked appointments
    - /voice/crm — CRM contacts with call history
```

Frontend communicates with the voice backend via **FastAPI REST API**, proxied through Next.js rewrites (`/voice-api/*` → `localhost:8000/api/*`).

---

## Source Directory Structure

### Frontend (`frontend/src/`)

```
src/
├── ai/               # AI scoring & message generation agent
│   ├── types.ts      # ScoringInput, ScoringOutput, AIError
│   ├── prompts.ts    # Template strings for LLM prompt
│   ├── client.ts     # HTTP wrapper for OpenRouter API
│   ├── scorer.ts     # Programmatic scoring logic
│   ├── index.ts      # runAI() — fetches leads, generates messages
│   └── agent.md      # Agent contract / documentation
│
├── scraper/          # Google Maps lead scraping agent
│   ├── types.ts      # ScrapedLead interface
│   ├── client.ts     # Apify HTTP client with pagination
│   ├── index.ts      # runScrape(opts) orchestrator
│   ├── cli.ts        # `pnpm scrape` entry point
│   └── agent.md
│
├── preview/          # HTML preview generation + deployment agent
│   ├── deployer.ts   # Generates HTML, deploys to hosting
│   ├── templates.ts  # HTML template generation
│   ├── index.ts      # runPreview() orchestrator
│   └── agent.md
│
├── outbound/         # Email + WhatsApp outreach agent
│   ├── types.ts      # Lead, OutboundError
│   ├── index.ts      # Send logic with rate-limiting, E.164 normalization
│   └── agent.md
│
├── pipeline/         # Master orchestrator
│   ├── index.ts      # Sequences scraper → AI → preview → outbound
│   └── agent.md
│
├── app/              # Next.js App Router pages
│   ├── page.tsx      # Dashboard home
│   ├── leads/        # /leads — leads table
│   ├── pipeline/     # /pipeline — pipeline control
│   ├── settings/     # /settings — configuration
│   └── voice/        # /voice/* — voice dashboard (planned)
│
├── components/       # React UI components
├── lib/              # Supabase client, utils, voice-api client (planned)
├── hooks/            # Custom React hooks
├── types/            # Shared TypeScript interfaces
├── settings/         # Settings management logic
├── dashboard/        # Dashboard-specific server logic
├── infra/            # One-time provisioning scripts
├── scripts/          # Dev/CI helpers
└── tests/            # Unit/integration tests
```

### Backend (`Backend/LIvekitAIVoice/`)

```
LIvekitAIVoice/
├── agent.py          # LiveKit agent worker (Gemini Live + SIP dialing)
├── server.py         # FastAPI REST API (21 endpoints)
├── db.py             # Supabase database operations
├── tools.py          # AI agent tools (appointments, logging, memory)
├── config.py         # Environment variable management
├── prompts.py        # Voice agent system prompts
├── create_trunk.py   # SIP trunk creation utility
├── make_call.py      # Individual call dispatch utility
├── supabase_schema.sql  # Voice-related DB migrations
├── requirements.txt  # Python dependencies
├── Dockerfile        # Production container
└── docker-compose.yml # Multi-service orchestration
```

---

## Database Schema (Supabase / PostgreSQL)

### `leads` table (Stage 1)

| Column | Type | Description |
|---|---|---|
| `id` | uuid (PK) | Auto-generated |
| `name` | text | Business name |
| `address` | text | Full address |
| `phone` | text | Phone number |
| `email` | text (nullable) | Email if found |
| `website` | text (nullable) | Existing website URL |
| `rating` | numeric | Google Maps star rating |
| `reviews_count` | integer | Number of reviews |
| `business_type` | text (nullable) | e.g. "interior designer" |
| `category` | text (nullable) | Primary Maps category |
| `is_claimed` | boolean | Whether listing is claimed by owner |
| `score` | numeric (nullable) | AI-generated 0-100 relevance score |
| `message` | text (nullable) | AI-generated personalized outreach message |
| `html_template` | text (nullable) | Full HTML for the website preview page |
| `preview_url` | text (nullable) | Deployed Vercel URL for the preview |
| `status` | enum | `new` → `scored` → `ready_to_send` → `sent` \| `failed` |
| `sent_date` | timestamp (nullable) | When the outreach was sent |
| `created_at` | timestamp | Row creation time |

### Voice Tables (Stage 2)

| Table | Key Columns | Purpose |
|-------|-------------|--------|
| `call_logs` | id, phone_number, lead_name, outcome, reason, duration_seconds, recording_url, notes, timestamp | AI agent call outcomes |
| `appointments` | id, name, phone, date, time, service, status, created_at | Booked appointments |
| `campaigns` | id, name, status, contacts_json, schedule_type, schedule_time, call_delay_seconds | Outbound calling campaigns |
| `settings` | key, value | Key-value config store |
| `error_logs` | id, source, level, message, detail, timestamp | System/agent logs |
| `contact_memory` | id, phone_number, memory_data | AI memory across calls |
| `agent_profiles` | id, name, voice, model, system_prompt, enabled_tools, is_default | Reusable agent personas |

---

## AI Scoring Input Signals

The AI agent uses the following enrichment signals to produce a more accurate score and message:

- `name`, `businessType`, `rating`, `reviewsCount`, `address`
- `hasWebsite` — businesses without websites score higher (primary need)
- `hasEmail` — whether a contact email was scraped
- `hasPhone` — whether a phone number is available
- `hasInstagram` / `hasFacebook` — social presence signals
- `isUnclaimed` — unclaimed Google listing = owner less digitally engaged → higher priority
- `priceLevel` — "$" / "$$" / "$$$" / "$$$$"
- `category` — granular business category from Maps

---

## Key Design Decisions

1. **Supabase as message bus** — All agents are stateless and communicate only via Supabase tables. This means each agent can be run independently, tested in isolation, and the pipeline can be resumed at any stage.

2. **Status state machine on `leads`** — The `status` column acts as a lightweight workflow state machine: `new → scored → ready_to_send → sent`. This allows the pipeline to be re-run safely (idempotent at each stage).

3. **Rate limiting in outbound** — A 30-60 second delay is enforced between each outreach send to avoid WhatsApp/email rate limits and number bans.

4. **HTML sanitization** — All AI-generated HTML is sanitized (`sanitize-html`) with a whitelist of allowed tags before storage, to prevent script injection in preview iframes.

5. **Free-tier first** — Every external service is chosen to stay within free or near-free tiers: Apify ($5/mo credits), OpenRouter (50 req/day free), Mailgun (5k/mo free), Vercel (unlimited static builds).

6. **TypeScript strict mode throughout** — All interfaces are typed end-to-end. `Lead`, `ScoringInput`, `ScoringOutput`, `LeadAIResult`, and `OutboundResult` are the core domain types.

---

## CLI Commands

```bash
# Run just the scraper
pnpm scrape -- --location "Hyderabad" --type "interior designer"

# Run just the AI processor (batch of 20 leads)
pnpm run ai-process -- --batch 20

# Run the full end-to-end pipeline
pnpm pipeline

# Start the Next.js dashboard locally
pnpm dev   # → http://localhost:3000
```

---

## GitHub Actions / CI

- `pnpm lint && pnpm typecheck` must pass before any commit.
- A nightly GitHub Action can trigger the full pipeline automatically.
- Each agent module has its own `agent.md` contract file documenting purpose, inputs, outputs, and failure modes.

---

## Current Implementation Status

### Stage 1 — Lead Outreach Pipeline
- ✅ Next.js project scaffolded with full TypeScript + Tailwind v4 + shadcn/ui
- ✅ Supabase client helpers (server + browser) implemented
- ✅ Scraper agent: Apify client + CLI entry point + types
- ✅ AI agent: scoring + message generation with OpenRouter
- ✅ Preview agent: HTML generation + deployment
- ✅ Outbound agent: Email (Mailgun) + WhatsApp (Meta Cloud API) with rate limiting
- ✅ Pipeline orchestrator: sequences all 4 agents
- ✅ Dashboard: `/leads` page with sortable/filterable table
- ✅ Settings page: API key management
- ✅ Pipeline page: trigger and monitor pipeline runs

### Stage 2 — AI Voice Calling Pipeline
- ✅ FastAPI backend: 21 REST endpoints (calls, campaigns, stats, CRM, etc.)
- ✅ LiveKit agent worker: Gemini Live AI + SIP dialing
- ✅ Supabase schema: voice tables (call_logs, appointments, campaigns, etc.)
- ✅ Agent tools: appointment booking, call logging, contact memory
- ✅ Docker deployment: Dockerfile + docker-compose.yml
- ❌ Backend ↔ Frontend integration: NOT connected yet
- ❌ Voice frontend pages: NOT built yet
- ❌ Call scheduler + Check System: NOT built yet

### Integration Status
- ❌ Supabase voice schema migration not applied
- ❌ Frontend env var `NEXT_PUBLIC_VOICE_BACKEND_URL` not set
- ❌ Next.js proxy rewrite not configured
- ❌ Voice API client (`voice-api.ts`) not created
- ❌ Voice dashboard pages not built
- ❌ Sidebar navigation for Voice section not added

> See `docs/instructions.md` at project root for the complete integration guide.

---

## Future Roadmap (Post-MVP)

### Short-Term (Next to Build)
- Connect backend ↔ frontend (see `docs/instructions.md`)
- Build voice dashboard pages (stats, calls, campaigns)
- Build call scheduler + check system
- Add "Call Lead" button to existing leads table

### Medium-Term
- Lead warm-up pipeline (send WhatsApp/email first, call 24-48h later)
- DND registry check (TRAI compliance for India)
- Call time windows (10 AM – 7 PM IST only)
- Retry strategy with backoff (2h → 24h → 48h)
- Call recording storage (S3 / Supabase Storage)

### Long-Term
- Unified analytics dashboard (leads + calls merged)
- Supabase Realtime for live call status updates
- Multi-language voice agent (Hindi, Telugu, Tamil)
- Follow-up automation (auto-send if no reply in 3 days)
- CRM integration with appointment calendar
- Potential SaaS pivot (sell to other agency owners)
