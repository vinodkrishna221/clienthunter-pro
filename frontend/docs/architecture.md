# Architecture Overview

> **Last Updated**: 2026-05-28 | **Version**: 3.0

This document describes the **full end-to-end unified architecture** for ClientHunter Pro — a system with two stages: **Lead Outreach** (now fully running on the Python backend) and **AI Voice Calling** (LiveKit + Gemini).

---

## 1️⃣ Unified Architecture — High-Level

```
┌──────────────────────────────────────────────────────────────────────────┐
│                     CLIENTHUNTER PRO — UNIFIED ARCHITECTURE              │
│                                                                          │
│  STAGE 1: LEAD OUTREACH PIPELINE (Python/FastAPI — FULLY MIGRATED ✅)   │
│  Scraper → AI Scorer → HTML Preview → Outbound (Email/WhatsApp)          │
│  All running in Backend/LIvekitAIVoice/ — no Vercel timeout              │
│                                                                          │
│  STAGE 2: AI VOICE CALLING (Python/FastAPI — BUILT ✅)                   │
│  Call Scheduler → LiveKit Room → Gemini Live → SIP/PSTN (Vobiz)         │
│                                                                          │
│  FRONTEND (Vercel / Next.js 15)                                          │
│  ┌─────────────────────────────────────────────────────────────┐        │
│  │  Pipeline UI   calls /pipeline-api/* → proxy → backend:8000 │        │
│  │  Voice pages   calls /voice-api/*    → proxy → backend:8000 │        │
│  │  Lead data     reads directly from Supabase                  │        │
│  └─────────────────────────────────────────────────────────────┘        │
│                                                                          │
│  ┌─────────────────────────────────────────────────────────────┐        │
│  │              SUPABASE (Shared PostgreSQL)                    │        │
│  │  leads │ pipeline_runs │ templates │ call_logs │ campaigns   │        │
│  │  appointments │ settings │ agent_profiles │ error_logs       │        │
│  └─────────────────────────────────────────────────────────────┘        │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 2️⃣ Communication Channels

The frontend and backend share **one Supabase project** and interact via three channels:

| Channel | Direction | Purpose |
|---------|-----------|---------|
| **Supabase Direct** | Frontend → DB | Read leads, dashboard stats, lead management |
| **FastAPI `/pipeline-api/*`** | Frontend → Backend | Pipeline control (start, check, webhook, status) |
| **FastAPI `/voice-api/*`** | Frontend → Backend → LiveKit | Voice calls, campaigns, agent profiles, settings |

Both `/pipeline-api/*` and `/voice-api/*` proxy to the **same FastAPI server on port 8000** — just different prefix paths for clarity.

> **Proxy configuration** (already in `frontend/next.config.ts`):
> ```typescript
> source: '/pipeline-api/:path*' → backend:8000/api/:path*
> source: '/voice-api/:path*'    → backend:8000/api/:path*
> ```

---

## 3️⃣ Stage 1 — Lead Outreach Pipeline (Migrated ✅)

All pipeline stages now run as **async background tasks on FastAPI**. The Vercel 300-second timeout is no longer a constraint.

### Pipeline Flow

```
Stage 1: Scraper     → DB (status: 'new')         [pipeline_scraper.py]
Stage 2: AI Scorer   → DB (status: 'scored')       [pipeline_scorer.py + pipeline_ai.py]
Stage 3: Preview     → DB (status: 'ready_to_send')[pipeline_preview.py]
Stage 4: Outbound    → DB (status: 'sent')         [pipeline_outbound.py]
              ↓
        Email (Mailgun) → fallback → WhatsApp (Cloud API)
```

### Stage 1 – Lead Scraping
1. **Trigger**: Frontend pipeline page POSTs to `/pipeline-api/pipeline/start`.
2. **Tool**: **Apify Google Maps Scraper** actor (`nwua9Gu5YrADL7ZDj`).
3. **Process**: FastAPI starts Apify run → configures webhook → Apify POSTs back to `/api/pipeline/webhook/apify` when done → `pipeline_scraper.py` maps JSON → upserts to `leads` table.
4. **Skip-scrape mode**: Frontend can set `skipScrape: true` to re-run AI/Preview/Outbound on existing leads without re-scraping.

### Stage 2 – AI Scoring & Message Generation
1. **`pipeline_scorer.py`** — fetches leads with `status='new'`, applies programmatic weighted score (0–100), deletes leads scoring < 60, updates survivors to `status='scored'`.
2. **`pipeline_ai.py`** — fetches scored leads, calls OpenRouter LLM to generate personalized outreach messages, stores message on the lead.

### Stage 3 – Preview Generation
1. **`pipeline_preview.py`** — fetches leads with `status='scored'` and a message, looks up matching HTML template from Supabase `templates` table (3-tier: exact → fuzzy → default), fills placeholders, deploys to Vercel programmatic API, stores `preview_url`.

### Stage 4 – Outbound Messaging
1. **`pipeline_outbound.py`** — fetches `status='ready_to_send'` leads, tries email (Mailgun) first, falls back to WhatsApp (Meta Cloud API). 30s delay between sends.

### Orchestration
- **`pipeline_orchestrator.py`** — `run_full_pipeline()` runs all 4 stages sequentially, updating `pipeline_runs` table at each stage. Called via `asyncio.create_task()` (fire-and-forget).
- **Resumability**: Each stage reads leads by `status`, so if the server restarts, re-triggering resumes from the current stage.

---

## 4️⃣ Stage 2 — AI Voice Calling Pipeline (Built ✅)

### System Topology

```
┌─────────────────────────────────────────────────────────────────────┐
│                        SUPABASE (PostgreSQL)                        │
│  leads │ call_logs │ campaigns │ settings │ agent_profiles           │
│  appointments │ error_logs │ contact_memory                          │
└────────────────────┬──────────────────────┬─────────────────────────┘
                     │                      │
          ┌──────────▼──────────┐  ┌────────▼─────────────┐
          │   NEXT.JS FRONTEND  │  │  FASTAPI BACKEND     │
          │   (Port 3000)       │  │  (Port 8000)         │
          │                     │  │                      │
          │  /voice-api/*       │  │  • /api/call         │
          │   → backend:8000    │  │  • /api/calls        │
          │                     │  │  • /api/campaigns    │
          │  Voice Pages:       │  │  • /api/stats        │
          │  /voice             │  │  • /api/appointments │
          │  /voice/calls       │  │  • /api/agent-profiles│
          │  /voice/campaigns   │  │  • /api/settings     │
          │  /voice/agents      │  │  • /api/prompt       │
          │  /voice/prompt      │  │  • /api/crm          │
          │  /voice/crm         │  │  • /api/logs         │
          │  /voice/logs        │  │  • /api/setup/trunk  │
          └─────────────────────┘  └──────────┬───────────┘
                                              │
                                   ┌──────────▼───────────┐
                                   │  LIVEKIT AGENT WORKER │
                                   │  (agent.py)           │
                                   │  • Gemini Live AI     │
                                   │  • SIP Dialing (Vobiz)│
                                   │  • Appointment Tools  │
                                   │  • Contact Memory     │
                                   └───────────────────────┘
```

### Call Scheduler Flow

```
Campaign Manager → Pick next lead
       ↓
  Check System → Query DB for lead call status
       ↓
  ┌───────────────────────────┐
  │ Has lead been called?     │
  │                           │
  │ NOT DONE → Dispatch Call  │
  │   via AI Voice Agent      │
  │                           │
  │ DONE → Check outcome:     │
  │   • Booked → Skip         │
  │   • Not Interested → Skip │
  │   • No Answer → Retry?    │
  │     - Under max → Redial  │
  │     - Over max → Exhaust  │
  └───────────────────────────┘
       ↓
  Call completes → Save outcome to DB
       ↓
  Move to next lead → Loop
```

---

## 5️⃣ Database Schema

### Pipeline Tables

| Table | Purpose | Written By |
|-------|---------|------------|
| `leads` | Scraped business leads + pipeline status | Backend (pipeline modules) |
| `pipeline_runs` | Pipeline execution tracking | Backend (server.py) |
| `templates` | HTML preview templates (by business type) | Frontend (settings page) |

### Voice Tables

| Table | Purpose | Written By |
|-------|---------|------------|
| `call_logs` | AI agent call outcomes | Backend (agent.py) |
| `appointments` | Booked appointments | Backend (tools.py) |
| `settings` | Key-value config store | Backend + Frontend |
| `error_logs` | System/agent logs | Backend |
| `campaigns` | Outbound calling campaigns | Backend (server.py) |
| `contact_memory` | AI memory across calls | Backend (tools.py) |
| `agent_profiles` | Reusable agent personas | Backend (server.py) |

### Lead Status State Machine

```
new → scored → ready_to_send → sent → call_scheduled → called → booked/dead
                            ↘ failed
```

---

## 6️⃣ Backend API Endpoints

### Pipeline Endpoints (Migrated from Vercel)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `POST` | `/api/pipeline/start` | Start Apify scrape + full pipeline (or skip-scrape mode) |
| `POST` | `/api/pipeline/check` | Check if leads already exist for location + business type |
| `POST` | `/api/pipeline/webhook/apify` | Apify webhook — triggers processing after scrape |
| `POST` | `/api/pipeline/status/{run_id}` | Poll pipeline run progress |

### Voice Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `POST` | `/api/call` | Dispatch a single AI voice call |
| `GET` | `/api/calls` | List call logs (paginated) |
| `PATCH` | `/api/calls/{id}/notes` | Update call notes |
| `GET` | `/api/stats` | Dashboard statistics |
| `GET` | `/api/appointments` | List appointments |
| `DELETE` | `/api/appointments/{id}` | Cancel appointment |
| `GET/POST/DELETE` | `/api/prompt` | Get/Save/Reset system prompt |
| `GET/POST` | `/api/settings` | Get/Save backend settings |
| `POST` | `/api/setup/trunk` | Create SIP trunk (one-time) |
| `GET/DELETE` | `/api/logs` | Get/Clear system logs |
| `GET` | `/api/crm` | Get CRM contacts |
| `GET` | `/api/crm/calls` | Get call history for a contact |
| `GET/POST` | `/api/agent-profiles` | List/Create agent profiles |
| `GET/PUT/DELETE` | `/api/agent-profiles/{id}` | CRUD single profile |
| `POST` | `/api/agent-profiles/{id}/set-default` | Set default profile |
| `GET/POST` | `/api/campaigns` | List/Create campaigns |
| `DELETE` | `/api/campaigns/{id}` | Delete campaign |
| `POST` | `/api/campaigns/{id}/run` | Trigger campaign now |
| `PATCH` | `/api/campaigns/{id}/status` | Pause/Resume/Complete |
| `GET` | `/api/capacity` | Active call count vs. limit |

---

## 7️⃣ Deployment Architecture

### Production

```
┌─────────────┐     ┌──────────────────┐     ┌──────────────────┐
│   Vercel     │     │  Cloud VM / VPS  │     │  LiveKit Cloud   │
│  (Frontend)  │────▶│  (Backend)       │────▶│  (WebRTC/SIP)    │
│  Next.js 15  │     │  FastAPI :8000   │     │                  │
│  Port 443    │     │  Agent Worker    │     │  ──▶ Vobiz SIP   │
└──────┬───────┘     └────────┬─────────┘     └──────────────────┘
       │                      │
       └──────────┬───────────┘
                  ▼
        ┌─────────────────┐
        │    Supabase      │
        │  (PostgreSQL)    │
        └─────────────────┘
```

**Environment Variables Required:**
- Frontend: `NEXT_PUBLIC_VOICE_BACKEND_URL=https://your-backend.render.com`
- Backend: `PIPELINE_WEBHOOK_URL=https://your-backend.render.com/api/pipeline/webhook/apify`

---

## 8️⃣ Tech Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| **Frontend Framework** | Next.js 15 (App Router) | Deployed on Vercel |
| **Language (Frontend)** | TypeScript 5.8 (strict) | Used throughout frontend |
| **Styling** | Tailwind CSS v4 + shadcn/ui | CSS-first config |
| **Database** | Supabase (PostgreSQL) | Shared between frontend & backend |
| **Package Manager** | pnpm 9 | Hard-linked modules |
| **Lead Scraping** | Apify (Google Maps actor) | $5/mo free credits |
| **AI / LLM (Scoring + Messages)** | OpenRouter (GPT-3.5 / Gemini) | Free tier: 50 req/day |
| **AI / LLM (Voice)** | Gemini Live (real-time) | Sub-100ms latency |
| **Voice Platform** | LiveKit Cloud | WebRTC + SIP gateway |
| **SIP Provider** | Vobiz | Indian phone numbers (+91) |
| **Backend Framework** | FastAPI (Python) | REST API on port 8000 |
| **Email** | Mailgun sandbox | 5k emails/mo free |
| **WhatsApp** | Meta Cloud API | 1k messages/mo sandbox |
| **Preview Hosting** | Vercel programmatic API | Unique slugs per preview |

---

## 9️⃣ Glossary

- **Apify** – SaaS platform for running headless browser scrapers as an API.
- **OpenRouter** – LLM API gateway supporting multiple models (GPT, Gemini, Claude).
- **Gemini Live** – Google's real-time conversational AI model with ultra-low latency.
- **LiveKit** – Open-source WebRTC platform for real-time audio/video communication.
- **Vobiz** – SIP telephony provider for Indian phone numbers.
- **Supabase** – Open-source Firebase alternative (PostgreSQL + Auth + Realtime).
- **FastAPI** – Modern Python web framework for building REST APIs.
- **pipeline_runs** – Supabase table tracking each pipeline execution with stage/status/counts.
- **templates** – Supabase table storing HTML preview templates matched by business type array.

---

### TL;DR

**Stage 1 (Pipeline — Migrated to Python Backend):**
1. **Apify** → scrape leads → **Supabase** `leads` table.
2. **pipeline_scorer.py** → programmatic scoring (delete < 60, update ≥ 60 to `scored`).
3. **pipeline_ai.py** → OpenRouter AI → generate personalized messages.
4. **pipeline_preview.py** → look up template → fill → deploy to Vercel → store `preview_url`.
5. **pipeline_outbound.py** → send email/WhatsApp with preview link.

**Stage 2 (Voice — Built on FastAPI):**
6. **Campaign Manager** → pick qualified leads from campaigns.
7. **Check System** → verify call status, handle retries.
8. **AI Voice Agent** (LiveKit + Gemini) → make actual phone call via Vobiz SIP.
9. **Outcomes** → log results, book appointments, update CRM.

**Dashboard** → Next.js frontend shows leads, pipeline status, calls, campaigns, appointments, CRM — all in one place via two proxy paths.
