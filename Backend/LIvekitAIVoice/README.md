# ClientHunter Pro — Python Backend 🚀

A production-ready **FastAPI + LiveKit AI Voice** backend that powers the complete ClientHunter Pro platform:

- **Lead Outreach Pipeline** — Scrape → Score → AI Message → HTML Preview → Email/WhatsApp
- **AI Voice Calling** — Outbound SIP calls via LiveKit + Gemini Live + Vobiz
- **Dashboard API** — REST endpoints for call logs, campaigns, CRM, settings, agent profiles

> **Version**: 2.0 · **Last Updated**: 2026-05-28
> **Runtime**: Python 3.10+ · **Framework**: FastAPI + Uvicorn · **Deploy**: Render / Docker

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────────────────────┐
│                     CLIENTHUNTER PRO — UNIFIED ARCHITECTURE              │
│                                                                          │
│  FRONTEND (Vercel / Next.js 15)                                          │
│  ┌─────────────────────────────────────────────────────────────┐        │
│  │  Dashboard │ Lead Mgmt │ Pipeline UI │ Voice │ Settings      │        │
│  │                                                               │        │
│  │  Pipeline calls  /pipeline-api/* → proxy → backend:8000      │        │
│  │  Voice calls     /voice-api/*    → proxy → backend:8000      │        │
│  │  Lead data       reads directly from Supabase                │        │
│  └───────────────────────────┬───────────────────────────────────┘        │
│                               │                                          │
│  BACKEND (Render / FastAPI :8000)                                        │
│  ┌───────────────────────────▼───────────────────────────────────┐      │
│  │                                                                │      │
│  │  PIPELINE ENDPOINTS                  VOICE ENDPOINTS           │      │
│  │  POST /api/pipeline/start            POST /api/call            │      │
│  │  POST /api/pipeline/check            GET  /api/calls           │      │
│  │  POST /api/pipeline/webhook/apify    GET  /api/stats           │      │
│  │  POST /api/pipeline/status/:id       GET  /api/appointments    │      │
│  │                                      POST /api/campaigns       │      │
│  │  PIPELINE MODULES                    GET  /api/agent-profiles  │      │
│  │  pipeline_scraper.py                 POST /api/setup/trunk     │      │
│  │  pipeline_scorer.py                  ...etc                    │      │
│  │  pipeline_ai.py                                                │      │
│  │  pipeline_preview.py                                           │      │
│  │  pipeline_outbound.py                                          │      │
│  │  pipeline_orchestrator.py                                      │      │
│  └───────────────────────────┬───────────────────────────────────┘      │
│                               │                                          │
│  ┌───────────────────────────▼───────────────────────────────────┐      │
│  │              SUPABASE (Shared PostgreSQL)                      │      │
│  │  leads │ pipeline_runs │ templates │ call_logs │ campaigns     │      │
│  │  appointments │ settings │ agent_profiles │ error_logs         │      │
│  └────────────────────────────────────────────────────────────────┘      │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 📂 Project Structure

```
Backend/LIvekitAIVoice/
├── server.py                  # FastAPI app — all REST endpoints
├── agent.py                   # LiveKit agent worker (AI voice calls)
├── agent_launcher.py          # Subprocess manager for concurrent agents
├── db.py                      # Supabase helpers (async, per-request creds)
├── prompts.py                 # System prompt builder
├── tools.py                   # AgentTools (appointment booking, memory)
├── config.py                  # Static config constants
│
├── pipeline_scraper.py        # Stage 0: Apify Google Maps scraper
├── pipeline_scorer.py         # Stage 1a: Programmatic lead scoring (0-100)
├── pipeline_ai.py             # Stage 1b: OpenRouter AI message generation
├── pipeline_preview.py        # Stage 2: HTML preview + Vercel deployment
├── pipeline_outbound.py       # Stage 3: Email (Mailgun) + WhatsApp sending
├── pipeline_orchestrator.py   # Coordinates all pipeline stages
│
├── make_call.py               # CLI: initiate a single outbound call
├── create_trunk.py            # CLI: create Vobiz SIP trunk
├── list_trunks.py             # CLI: list all SIP trunks
├── setup_trunk.py             # CLI: interactive trunk setup
│
├── requirements.txt           # Python dependencies
├── Dockerfile                 # Container definition
├── docker-compose.yml         # Run FastAPI + Agent together
├── start.sh                   # Entrypoint for Docker
├── .env.example               # Environment variable template
├── supabase_schema.sql        # DB schema for voice tables
└── ui/                        # Built-in web dashboard
```

---

## 🛠️ Setup & Installation

### Prerequisites
- Python 3.10+
- A [LiveKit Cloud](https://cloud.livekit.io/) account
- A [Google AI Studio](https://aistudio.google.com/) API key (Gemini Live)
- A [Vobiz](https://vobiz.ai/) SIP account (for outbound calls)
- A [Supabase](https://supabase.com/) project (shared with frontend)
- [Apify](https://apify.com/) account (for lead scraping)
- [OpenRouter](https://openrouter.ai/) account (for AI messages)
- [Mailgun](https://mailgun.com/) and/or WhatsApp Meta Cloud API (for outbound)
- [Vercel](https://vercel.com/) account + project (for HTML preview deployments)

### 1. Clone & Install

```bash
# From the repo root
cd Backend/LIvekitAIVoice

# Create a virtual environment
python -m venv venv

# Activate it
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 2. Configure Environment

```bash
cp .env.example .env
# Open .env and fill in your credentials
```

See the [Environment Variables](#-environment-variables) section below for all required keys.

### 3. Run the Database Schema

In your Supabase Dashboard → SQL Editor, run:
1. `supabase_schema.sql` — creates voice tables (`call_logs`, `appointments`, `campaigns`, etc.)
2. The pipeline schema (from `docs/instructions_pipeline_migration.md` Part 1) — creates `pipeline_runs` and `templates`

### 4. Start the Backend

**Option A: Development (separate processes)**
```powershell
# Terminal 1 — FastAPI REST server (includes all pipeline endpoints)
cd d:\clienthunter-pro\Backend\LIvekitAIVoice
uvicorn server:app --host 0.0.0.0 --port 8000 --reload

# Terminal 2 — LiveKit agent worker (for AI voice calls)
cd d:\clienthunter-pro\Backend\LIvekitAIVoice
python agent.py start
```

**Option B: Docker (production)**
```bash
cd Backend/LIvekitAIVoice
docker compose up --build
# Starts both uvicorn + agent.py via start.sh
```

---

## 🔑 Environment Variables

Copy `.env.example` → `.env` and fill in:

```env
# ── REQUIRED: LiveKit Cloud (cloud.livekit.io → Project → Keys)
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=APIxxxxxxxxxxxxxxxxx
LIVEKIT_API_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# ── REQUIRED: Google Gemini (aistudio.google.com/app/apikey)
GOOGLE_API_KEY=AIzaSyxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
GEMINI_MODEL=gemini-3.1-flash-live-preview
GEMINI_TTS_VOICE=Aoede
USE_GEMINI_REALTIME=true

# ── REQUIRED: Vobiz SIP Telephony (vobiz.ai)
VOBIZ_SIP_DOMAIN=xxxxxxxx.sip.vobiz.ai
VOBIZ_USERNAME=your_username
VOBIZ_PASSWORD=your_password
VOBIZ_OUTBOUND_NUMBER=+919876543210
OUTBOUND_TRUNK_ID=ST_xxxxxxxxxxxxxxxx   # Set after /api/setup/trunk
DEFAULT_TRANSFER_NUMBER=+919876543210

# ── REQUIRED: Supabase (same project as frontend)
SUPABASE_URL=https://xxxxxxxxxxxxxxxx.supabase.co
SUPABASE_SERVICE_KEY=eyJ...             # ⚠ SERVICE key, not anon key

# ── REQUIRED for Pipeline: Apify scraper
# (passed per-request via credentials; no .env needed unless running standalone)
# APIFY_API_TOKEN=apify_api_xxxxxxxx

# ── REQUIRED for Pipeline: Pipeline webhook URL
PIPELINE_WEBHOOK_URL=https://YOUR_RENDER_URL/api/pipeline/webhook/apify

# ── OPTIONAL: S3 / Supabase Storage (call recordings)
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
S3_ENDPOINT_URL=
S3_REGION=ap-northeast-1
S3_BUCKET=call-recordings

# ── OPTIONAL: Cal.com (appointment booking sync)
CALCOM_API_KEY=
CALCOM_EVENT_TYPE_ID=
CALCOM_TIMEZONE=Asia/Kolkata

# ── OPTIONAL: Twilio SMS (confirmation texts)
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_FROM_NUMBER=

# ── OPTIONAL: Deepgram (pipeline fallback STT)
DEEPGRAM_API_KEY=
```

> **⚠ Important**: The backend uses the Supabase **SERVICE role key** (bypasses RLS).
> The frontend uses the **anon/public key**. These are different keys from the same project.

---

## 🚀 API Reference

### Pipeline Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/pipeline/start` | Start scrape + run full pipeline (or skip-scrape mode) |
| `POST` | `/api/pipeline/check` | Check if leads already exist for location + type |
| `POST` | `/api/pipeline/webhook/apify` | Apify webhook — triggers processing after scrape |
| `POST` | `/api/pipeline/status/{run_id}` | Poll pipeline run progress |

### Voice Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/call` | Dispatch a single AI voice call |
| `GET`  | `/api/calls` | List call logs (paginated) |
| `PATCH`| `/api/calls/{id}/notes` | Update call notes |
| `GET`  | `/api/stats` | Dashboard statistics |
| `GET`  | `/api/appointments` | List appointments |
| `DELETE`| `/api/appointments/{id}` | Cancel appointment |
| `GET/POST/DELETE` | `/api/prompt` | Get/Save/Reset system prompt |
| `GET/POST` | `/api/settings` | Get/Save backend settings |
| `POST` | `/api/setup/trunk` | Create SIP trunk (one-time) |
| `GET/DELETE` | `/api/logs` | Get/Clear system logs |
| `GET`  | `/api/crm` | CRM contact list |
| `GET`  | `/api/crm/calls` | Call history for a contact |
| `GET/POST` | `/api/agent-profiles` | List/Create agent profiles |
| `GET/PUT/DELETE` | `/api/agent-profiles/{id}` | CRUD single profile |
| `POST` | `/api/agent-profiles/{id}/set-default` | Set default profile |
| `GET/POST` | `/api/campaigns` | List/Create campaigns |
| `DELETE` | `/api/campaigns/{id}` | Delete campaign |
| `POST` | `/api/campaigns/{id}/run` | Trigger campaign now |
| `PATCH` | `/api/campaigns/{id}/status` | Pause/Resume/Complete |
| `GET`  | `/api/capacity` | Active call count vs. limit |

> **Frontend Proxy**: The Next.js frontend proxies:
> - `/pipeline-api/*` → `{BACKEND_URL}/api/*`
> - `/voice-api/*` → `{BACKEND_URL}/api/*`

---

## 🔄 Lead Outreach Pipeline

The pipeline runs entirely on this backend (no Vercel timeout). Stages:

```
Apify Scrape → DB (leads: status='new')
     ↓
Programmatic Scoring (score 0-100, delete < 60) → status='scored'
     ↓
AI Message Generation (OpenRouter) → message field filled, status stays 'scored'
     ↓
HTML Preview + Vercel Deploy → status='ready_to_send'
     ↓
Outbound (Email via Mailgun OR WhatsApp via Meta API) → status='sent'
```

**Resumability**: Each stage reads leads by `status` — if the server restarts mid-run, re-triggering picks up exactly where it left off.

**Scoring weights** (`pipeline_scorer.py`):

| Signal | Points |
|--------|--------|
| No website (core opportunity) | +30 |
| Has email OR phone | +20 |
| 50+ Google reviews | +15 (or +7 for 10+) |
| Rating ≥ 4.0★ | +10 |
| Instagram or Facebook presence | +10 |
| Unclaimed Google listing | +10 |
| Price level $$$ or $$$$ | +5 |
| **Threshold to keep lead** | **≥ 60** |

---

## 📞 AI Voice Calling

The `agent.py` LiveKit worker:
- Connects to a LiveKit room after `server.py` spawns a subprocess via `agent_launcher.py`
- Dials via Vobiz SIP using `create_sip_participant(wait_until_answered=True)`
- Starts **Gemini Live realtime** (with silence-prevention config) only after the call is answered
- Handles tool calls: appointment booking (Cal.com), contact memory, call transfer
- Records to S3/Supabase Storage if credentials are present

---

## 🔧 Troubleshooting

### ❌ Pipeline: Leads not saved after Apify scrape
**Cause:** The `PIPELINE_WEBHOOK_URL` in `.env` points to a wrong or inaccessible URL.
**Fix:** Set `PIPELINE_WEBHOOK_URL=https://YOUR_RENDER_URL/api/pipeline/webhook/apify` and redeploy.

### ❌ Pipeline: No templates found for preview stage
**Cause:** The `templates` table is empty or missing in Supabase.
**Fix:** Run the templates SQL from `docs/instructions_pipeline_migration.md` Part 1 in Supabase SQL Editor.

### ❌ Voice: `model_decommissioned` (Gemini)
**Cause:** The configured Gemini model is no longer supported.
**Fix:** Update `GEMINI_MODEL` in `.env` to `gemini-3.1-flash-live-preview` and restart.

### ❌ Voice: `404 Not Found` (SIP Trunk)
**Cause:** `OUTBOUND_TRUNK_ID` is incorrect or missing.
**Fix:**
1. Hit `POST /api/setup/trunk` to create a new trunk.
2. The trunk ID is automatically saved to Supabase settings.
3. Or run `python list_trunks.py` to see existing trunks.

### ❌ Voice: `Address already in use` (Port 8000)
```powershell
# Find and kill the process
netstat -ano | findstr :8000
taskkill /PID <PID> /F
```

### ❌ Voice: Call connects but no audio
**Fix:** Check logs for `APIStatusError`. Ensure `USE_GEMINI_REALTIME=true` and your `GOOGLE_API_KEY` has Gemini Live access.

### ❌ Import errors / missing modules
```bash
# Ensure venv is active, then reinstall
pip install -r requirements.txt
```

---

## 🏃 First-Time Setup Checklist

```
[ ] 1. Run supabase_schema.sql in Supabase Dashboard → SQL Editor
[ ] 2. Run pipeline_runs + templates SQL (see docs/instructions_pipeline_migration.md Part 1)
[ ] 3. Seed templates table with your HTML templates
[ ] 4. Copy .env.example → .env and fill in ALL required credentials
[ ] 5. Set PIPELINE_WEBHOOK_URL to your Render/backend public URL
[ ] 6. pip install -r requirements.txt
[ ] 7. uvicorn server:app --port 8000
[ ] 8. python agent.py start  (in a separate terminal)
[ ] 9. POST /api/setup/trunk (one-time SIP trunk creation)
[ ] 10. Test voice: POST /api/call with a test phone number
[ ] 11. Test pipeline: POST /api/pipeline/start with location + businessType
```
