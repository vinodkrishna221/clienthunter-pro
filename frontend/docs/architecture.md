# Architecture Overview

> **Last Updated**: 2026-06-17 | **Version**: 4.0

This document describes the **full end-to-end unified architecture** for ClientHunter Pro — a platform featuring two core functional stages: **Lead Outreach** (fully running on the Python backend) and **AI Voice Calling** (LiveKit + Gemini), operating under a privacy-first, SaaS-ready Dual Supabase Database model.

---

## 1️⃣ Unified Architecture — High-Level

```
┌──────────────────────────────────────────────────────────────────────────┐
│                     CLIENTHUNTER PRO — UNIFIED ARCHITECTURE              │
│                                                                          │
│  STAGE 1: LEAD OUTREACH PIPELINE (Python/FastAPI — FULLY MIGRATED ✅)   │
│  Scraper ➔ AI Scorer ➔ HTML Preview ➔ Outbound (Email/WhatsApp)          │
│  All running in Backend/LIvekitAIVoice/ (No Vercel timeout limits)       │
│                                                                          │
│  STAGE 2: AI VOICE CALLING (Python/FastAPI — BUILT & INTEGRATED ✅)      │
│  Campaign Manager ➔ LiveKit Room ➔ Gemini Live AI ➔ SIP/PSTN (Vobiz)     │
│                                                                          │
│  FRONTEND (Next.js 15 + Tailwind CSS v4)                                 │
│  ┌─────────────────────────────────────────────────────────────┐        │
│  │  Marketing Landing & Waitlist signup                         │        │
│  │  Admin panel: manages registrations, approvals & usage       │        │
│  │  Client Dashboard: manages leads, campaigns & voice tools    │        │
│  │  Proxy paths: /pipeline-api/* & /voice-api/* ➔ backend:8000  │        │
│  └─────────────────────────────────────────────────────────────┘        │
│                                                                          │
│                       DECOUPLED DATABASE SYSTEMS                         │
│  ┌─────────────────────────────────┐   ┌───────────────────────────────┐ │
│  │    ADMIN SUPABASE (Central)     │   │     USER SUPABASE (BYOK)      │ │
│  │  • user_profiles                │   │  • leads                      │ │
│  │  • waitlist_submissions         │   │  • campaigns                  │ │
│  │  • user_usage (usage tracking)  │   │  • call_logs / appointments   │ │
│  │  • admin_actions_log            │   │  • settings (BYOK keys)       │ │
│  └─────────────────────────────────┘   └───────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 2️⃣ Decoupled Dual Supabase Architecture (SaaS Model)

To guarantee lead privacy and scale as a SaaS application, ClientHunter Pro splits concerns between two isolated database environments:

### A. Central Admin Supabase (Metadata & Administration)
- Owned by the platform administrator.
- **Purpose**: Authenticates admin and users, stores early-access waitlist signups, manages application approvals, issues magic invitation links, and keeps track of global API usage quotas.
- **Key Tables**:
  - `waitlist_submissions`: Registration profiles awaiting approval.
  - `user_profiles`: Active, suspended, or deleted user status definitions.
  - `user_usage`: Logs aggregate platform metrics (scrapes, pipeline runs, calls, emails, WhatsApp messages sent) for billing or rate-limiting.
  - `admin_actions_log`: Audit trail recording administrative decisions.

### B. User BYOK Supabase (Application Data)
- Owned and brought by individual users ("Bring Your Own Keys").
- **Purpose**: Hosts lead data, scraper templates, call logs, calendar events, campaigns, and private third-party integration keys.
- **Key Tables**:
  - `leads`: Scraped business prospects and their pipeline status state.
  - `pipeline_runs`: Progress records for running lead enrichment jobs.
  - `templates`: HTML preview page assets mapping to business categories.
  - `call_logs` & `appointments`: Outbound AI agent call transcripts and cal.com bookings.
  - `settings`: Secure key-value store containing the user's private API tokens (Apify, OpenRouter, Mailgun, Meta, Gemini, LiveKit, Vobiz).

---

## 3️⃣ Communication Channels

The frontend and backend interact via three communication paths:

| Channel | Direction | Purpose |
|---------|-----------|---------|
| **Supabase Client SDK** | Frontend ➔ Supabase DBs | Direct browser read/writes of client data and admin authentication |
| **FastAPI `/pipeline-api/*`** | Frontend ➔ Backend | Pipeline flow controls (skip-scrape triggers, webhook endpoints) |
| **FastAPI `/voice-api/*`** | Frontend ➔ Backend ➔ LiveKit | Initiating single calls, running campaigns, and agent prompt edits |

Both backend APIs proxy to the FastAPI server running on port `8000`. The configuration is handled in `frontend/next.config.ts`:
```typescript
source: '/pipeline-api/:path*' ➔ backend:8000/api/:path*
source: '/voice-api/:path*'    ➔ backend:8000/api/:path*
```

---

## 4️⃣ Stage 1 — Lead Outreach Pipeline

All lead discovery and communication operations execute as asynchronous, background celery-style jobs on FastAPI:

```
[1] Scraper (pipeline_scraper.py)   ➔ Starts Apify Google Maps Scraper ➔ Webhook returns leads (status='new')
[2] AI Scorer (pipeline_scorer.py)   ➔ Programmatic weighted scoring ➔ Deletes < 60, survivors (status='scored')
[3] AI Messaging (pipeline_ai.py)    ➔ Calls OpenRouter LLM ➔ Generates tailored outreach message
[4] HTML Preview (pipeline_preview.py)➔ Matches template from DB ➔ Deploys unique page to Vercel (status='ready_to_send')
[5] Outbound Sent (pipeline_outbound.py)➔ Mailgun / WhatsApp Cloud dispatch with 30s delays (status='sent')
```

- **Resumability**: The orchestrator (`pipeline_orchestrator.py`) processes batches based on the lead `status` column rather than the overall pipeline run ID. If the backend restarts, launching the pipeline will seamlessly pick up from the last uncompleted status state.
- **Stateless BYOK Integration**: The credentials necessary for Apify, OpenRouter, Vercel, Mailgun, and Meta WhatsApp are loaded from the user's Supabase `settings` table during execution, avoiding environment variable storage on the server.

---

## 5️⃣ Stage 2 — AI Voice Calling Pipeline

The voice system coordinates real-time audio rooms and SIP trunks to conduct interactive follow-up phone calls.

```
Campaign Triggered (FastAPI /api/campaigns/:id/run)
       │
       ▼ For each contact in JSON queue:
[1] Check System (server.py)
       ├── Lead BOOKED or NOT_INTERESTED ➔ Skip lead
       ├── Lead NO_ANSWER ➔ Queue retry (using 2h ➔ 24h backoff delays)
       └── Uncalled Lead ➔ Call /api/call
       │
       ▼
[2] LiveKit Agent Worker (agent.py)
       ├── Starts LiveKit WebRTC Room
       ├── Triggers SIP Dialing Gateway (Vobiz) to Indian number (+91)
       ├── Connects voice stream to Gemini Live AI (ultra-low latency)
       └── Conducts call using tools.py (books appointments, logs CRM summary, saves memory)
```

---

## 6️⃣ Backend API Endpoints Reference

### Pipeline Operations
- `POST /api/pipeline/start`: Trigger a new scraper run (or bypass scrape step with `skipScrape: true`).
- `POST /api/pipeline/check`: Perform lookup to verify if leads for a specific category and location already exist.
- `POST /api/pipeline/webhook/apify`: Receive callback data from Apify actors to proceed to scoring and outreach.
- `POST /api/pipeline/status/{run_id}`: Poll progress stats for a running batch.

### AI Voice & Campaign Operations
- `POST /api/call`: Dispatch a single real-time outbound call.
- `GET /api/calls`: View paginated transcripts, durations, and recording audio links.
- `PATCH /api/calls/{id}/notes`: Update descriptive summaries or tags.
- `GET /api/stats`: Aggregate dashboard charts (booking rate, call statuses).
- `GET/POST /api/campaigns`: Create, delete, pause, or run bulk outbound calling campaigns.
- `GET/POST/DELETE /api/prompt`: Fetch, save, or revert the system prompt definitions for the voice agent.
- `GET/POST /api/agent-profiles`: Manage agent voices, model selections, and active tool bindings.
- `POST /api/setup/trunk`: Configure the SIP Vobiz trunk.

---

## 7️⃣ Production Tech Stack

| Component | Technology | Description |
|---|---|---|
| **Frontend Framework** | Next.js 15 (App Router) | React 19 UI deployed on Vercel |
| **Styling & Motion** | Tailwind CSS v4 + GSAP + Lenis | Smooth scrolling and high-performance WebGL overlays |
| **Admin Database** | Central Supabase Project | Decoupled user auth, approvals, waitlist, and billing usage |
| **User Database** | BYOK Supabase Project | Leads, templates, settings, campaigns, and credentials |
| **Backend Engine** | FastAPI (Python 3.11+) | Asynchronous server running on Uvicorn |
| **Scraper Gateway** | Apify Google Maps Actor | Targeted local business lead scraping |
| **AI Text Engine** | OpenRouter API | Personalized outreach generation |
| **AI Voice Engine** | Gemini Live API | Real-time voice agent with <100ms response times |
| **Voice Streaming** | LiveKit Cloud / SIP Gateway | WebRTC audio channels routed via Vobiz trunks |
| **Outreach Gateways**| Mailgun (Email) + Meta Cloud API (WhatsApp) | Two-channel outreach with 30s rate-limiting |
