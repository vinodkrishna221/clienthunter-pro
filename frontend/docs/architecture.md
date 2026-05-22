# Architecture Overview

> **Last Updated**: 2026-05-17 | **Version**: 2.0

This document describes the **full end-to-end pipeline** for ClientHunter Pro — a unified system with two stages: **Lead Outreach** (email/WhatsApp) and **AI Voice Calling** (LiveKit + Gemini).

---

## 1️⃣ Unified Pipeline — High-Level Flow

```
┌──────────────────────────────────────────────────────────────────────────┐
│                     CLIENTHUNTER PRO — UNIFIED PIPELINE                  │
│                                                                          │
│  STAGE 1: LEAD OUTREACH PIPELINE                                         │
│  ┌─────────┐    ┌─────────┐    ┌──────────┐    ┌───────────┐           │
│  │ SCRAPER  │───▶│  AI     │───▶│ PREVIEW  │───▶│ OUTBOUND  │           │
│  │ (Apify)  │    │ SCORER  │    │ (HTML)   │    │ (Email/WA)│           │
│  └─────────┘    └─────────┘    └──────────┘    └─────┬─────┘           │
│       │              │              │                  │                  │
│       ▼              ▼              ▼                  ▼                  │
│  ┌─────────────────────────────────────────────────────────────┐        │
│  │              SUPABASE (Shared PostgreSQL)                    │        │
│  │  leads │ call_logs │ campaigns │ appointments │ settings     │        │
│  └───────────────────────┬─────────────────────────────────────┘        │
│                           │                                              │
│  STAGE 2: AI VOICE CALLING PIPELINE                                      │
│                    ┌──────▼──────┐                                       │
│                    │   CALL      │     ┌────────────────────┐           │
│                    │ SCHEDULER   │────▶│  CHECK SYSTEM      │           │
│                    │ (Campaign)  │     │  (Status + Retry)  │           │
│                    └─────────────┘     └────────┬───────────┘           │
│                                                  │                       │
│                                           ┌──────▼──────┐               │
│                                           │  AI VOICE   │               │
│                                           │  AGENT      │               │
│                                           │  (LiveKit + │               │
│                                           │   Gemini)   │               │
│                                           └──────┬──────┘               │
│                                                  │                       │
│                                           ┌──────▼──────┐               │
│                                           │  SIP/PSTN   │               │
│                                           │  (Vobiz)    │               │
│                                           └─────────────┘               │
│                                                                          │
│  ┌─────────────────────────────────────────────────────────────┐        │
│  │            NEXT.JS FRONTEND (Dashboard)                      │        │
│  │  Lead Mgmt │ Voice Dashboard │ Campaigns │ CRM │ Settings    │        │
│  └─────────────────────────────────────────────────────────────┘        │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 2️⃣ Stage 1 — Lead Outreach Pipeline (Current)

This is the existing lead generation and outreach system.

### Pipeline Flow

```
Stage 1: Scraper     → DB (status: 'new')
Stage 2: AI Scorer   → DB (status: 'scored', + message)
Stage 3: Preview     → DB (status: 'ready_to_send', + preview_url)
Stage 4: Outbound    → DB (status: 'sent')
              ↓
        Email (Mailgun) → fallback → WhatsApp (Cloud API)
```

### Step 1 – Lead Scraping
1. **Trigger**: CLI command or Pipeline run with `location` and `business_type`.
2. **Tool**: **Apify Google Maps Scraper** – $5/month free credits.
3. **Process**: Calls Apify API → maps JSON to Lead objects → upserts to Supabase `leads` table.
4. **Output**: Leads stored with `status = 'new'`.

### Step 2 – AI Scoring & Message Generation
1. **Fetch** leads where `status = 'scored'` (after programmatic scoring).
2. **Process**: Builds structured prompt per lead → calls OpenRouter API → generates personalized outreach message.
3. **Enrichment signals**: hasWebsite, hasEmail, hasPhone, hasInstagram, hasFacebook, isUnclaimed, priceLevel, category.
4. **Output**: `message` saved, `status` remains `'scored'`.

### Step 3 – Preview Generation (HTML Deploy)
1. **Fetch** leads where `status = 'scored'` and have a message.
2. **Process**: Generates one-page HTML landing page → deploys to hosting → stores `preview_url`.
3. **Output**: `status = 'ready_to_send'`.

### Step 4 – Outbound Messaging
1. **Fetch** leads where `status = 'ready_to_send'`.
2. **Process**: Try email (Mailgun) first → fallback to WhatsApp (Meta Cloud API).
3. **Rate limiting**: 30-60 second delay between sends.
4. **Output**: `status = 'sent'` or `'failed'`.

---

## 3️⃣ Stage 2 — AI Voice Calling Pipeline (Next Stage)

This is the new AI-powered voice calling system using LiveKit + Gemini Live.

### System Topology

```
┌─────────────────────────────────────────────────────────────────────┐
│                        SUPABASE (PostgreSQL)                        │
│  ┌──────────┬───────────┬────────────┬──────────┬────────────────┐  │
│  │  leads   │ call_logs │ campaigns  │ settings │ agent_profiles │  │
│  │          │           │            │          │                │  │
│  │ appointments │ error_logs │ contact_memory                    │  │
│  └──────────┴───────────┴────────────┴──────────┴────────────────┘  │
└────────────────────┬──────────────────────┬─────────────────────────┘
                     │                      │
          ┌──────────▼──────────┐  ┌────────▼─────────────┐
          │   NEXT.JS FRONTEND  │  │  FASTAPI BACKEND     │
          │   (Port 3000)       │  │  (Port 8000)         │
          │                     │  │                      │
          │  • Dashboard UI     │  │  • /api/call         │
          │  • Lead Management  │  │  • /api/calls        │
          │  • Pipeline Runner  │  │  • /api/campaigns    │
          │  • Settings Page    │  │  • /api/stats        │
          │  • Voice Campaign   │  │  • /api/appointments │
          │    Control Panel    │  │  • /api/agent-profiles│
          │                     │  │  • /api/settings     │
          └─────────────────────┘  │  • /api/prompt       │
                                   │  • /api/crm          │
                                   │  • /api/logs         │
                                   │  • /api/setup/trunk  │
                                   └──────────┬───────────┘
                                              │
                                   ┌──────────▼───────────┐
                                   │  LIVEKIT AGENT WORKER │
                                   │  (agent.py)           │
                                   │                       │
                                   │  • Gemini Live AI     │
                                   │  • SIP Dialing (Vobiz)│
                                   │  • Appointment Tools  │
                                   │  • Contact Memory     │
                                   └───────────────────────┘
```

### Call Scheduler Flow

```
Call Scheduler → Pick next lead from campaign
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
   Call completes → Save outcome + reason to DB
       ↓
   Move to next lead → Loop
```

### Communication Channels

| Channel | Direction | Purpose |
|---------|-----------|---------|
| **Supabase Direct** | Frontend → DB | Read leads, dashboard stats, lead management |
| **FastAPI REST** | Frontend → Backend → LiveKit | Voice calls, campaigns, agent profiles, system settings |

---

## 4️⃣ Database Schema

### Existing Tables (Stage 1)

| Table | Purpose | Written By |
|-------|---------|------------|
| `leads` | All scraped leads + pipeline state | Scraper, AI, Preview, Outbound |

### New Tables (Stage 2 — Voice)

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

## 5️⃣ Deployment Architecture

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

---

## 6️⃣ Tech Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| **Frontend Framework** | Next.js 15 (App Router) | Deployed on Vercel |
| **Language (Frontend)** | TypeScript 5.8 (strict) | Used throughout frontend |
| **Styling** | Tailwind CSS v4 + shadcn/ui | CSS-first config |
| **Database** | Supabase (PostgreSQL) | Shared between frontend & backend |
| **Package Manager** | pnpm 9 | Hard-linked modules |
| **Lead Scraping** | Apify (Google Maps actor) | $5/mo free credits |
| **AI / LLM (Scoring)** | OpenRouter (GPT-3.5 / Gemini) | Free tier: 50 req/day |
| **AI / LLM (Voice)** | Gemini Live (real-time) | Sub-100ms latency |
| **Voice Platform** | LiveKit Cloud | WebRTC + SIP gateway |
| **SIP Provider** | Vobiz | Indian phone numbers (+91) |
| **Backend Framework** | FastAPI (Python) | REST API for voice features |
| **Email** | Mailgun sandbox | 5k emails/mo free |
| **WhatsApp** | Meta Cloud API | 1k messages/mo sandbox |
| **Preview Hosting** | Vercel programmatic API | Unique slugs per preview |

---

## 7️⃣ Glossary

- **Apify** – SaaS platform for running headless browser scrapers as an API.
- **OpenRouter** – LLM API gateway supporting multiple models (GPT, Gemini, Claude).
- **Gemini Live** – Google's real-time conversational AI model with ultra-low latency.
- **LiveKit** – Open-source WebRTC platform for real-time audio/video communication.
- **Vobiz** – SIP telephony provider for Indian phone numbers.
- **Supabase** – Open-source Firebase alternative (PostgreSQL + Auth + Realtime).
- **FastAPI** – Modern Python web framework for building REST APIs.

---

### TL;DR

**Stage 1 (Current):**
1. **Apify** → scrape leads → **Supabase**.
2. **OpenRouter AI** → score + message → store.
3. **HTML Preview** → deploy to Vercel → store URL.
4. **Mailgun / WhatsApp** → send outreach with preview link.

**Stage 2 (Next):**
5. **Call Scheduler** → pick qualified leads from DB.
6. **Check System** → verify call status, handle retries.
7. **AI Voice Agent** (LiveKit + Gemini) → make actual phone call via Vobiz SIP.
8. **Outcomes** → log results, book appointments, update CRM.

**Dashboard** → Next.js frontend shows leads, calls, campaigns, appointments, CRM — all in one place.
