# ClientHunter Pro — Detailed Project Description

> **Last Updated**: 2026-06-12 | **Version**: 4.0

## What It Is

**ClientHunter Pro** is a multi-tenant, SaaS-ready lead-generation and outreach automation platform. Built for agency owners, it automates cold outreach using personalized website previews and real-time AI voice follow-ups, operating under a privacy-first, stateless User Bring-Your-Own-Keys (BYOK) model.

The platform coordinates outreach, calling, and scheduling across three core areas:

**Stage 1 — Lead Outreach Pipeline (FULLY BUILT ✅):**
1. **Scrape** local businesses from Google Maps by location + business type (via Apify).
2. **Score** each lead with a weighted programmatic algorithm (0-100). Delete leads scoring below 60.
3. **Generate** a personalized cold outreach message for each lead using OpenRouter LLM.
4. **Fetch** an HTML template from Supabase by business type, fill placeholders, deploy to Vercel.
5. **Send** a personalized WhatsApp or email message to each lead with their unique preview link.

**Stage 2 — AI Voice Calling Pipeline (FULLY BUILT & INTEGRATED ✅):**
6. **Schedule** outbound campaigns for automated phone calls via a visual campaign manager.
7. **Check** lead call status, retry no-answers with configurable delays, and log call events.
8. **Call** leads using an isolated real-time AI Voice Agent (LiveKit Cloud + Gemini Live API) via SIP trunking.
9. **Book** appointments automatically using built-in agent tool integrations (e.g., Cal.com).
10. **Track** all activity, live call states, statistics, and history via a unified dashboard.

**Centralized Admin & Waitlist System (FULLY BUILT ✅):**
11. **Register** potential users via a public multi-field waitlist questionnaire.
12. **Manage** user applications, approvals, magic-link invitations, and profile status (active/suspended) from an admin dashboard.
13. **Monitor** global resource usage (scrapes, pipeline runs, calls, emails, WhatsApp messages) across all user accounts.

The "wow factor" is the website preview link in the outreach: instead of "I build websites, interested?", the message says "Here's a free preview of what your website could look like: [link]". Combined with a follow-up AI voice call, this creates a multi-channel approach that converts significantly better than cold messages alone.

---

## Current Implementation Status

### Stage 1 — Lead Outreach Pipeline

| Component | Status | Notes |
|-----------|--------|-------|
| Next.js project scaffold | ✅ Done | TypeScript + Tailwind v4 + shadcn/ui |
| Supabase client helpers | ✅ Done | Server + browser clients |
| `pipeline_scraper.py` | ✅ Done | Apify Google Maps actor integration |
| `pipeline_scorer.py` | ✅ Done | Weighted programmatic scoring (0-100) |
| `pipeline_ai.py` | ✅ Done | OpenRouter LLM message generation |
| `pipeline_preview.py` | ✅ Done | Template lookup + Vercel deploy API |
| `pipeline_outbound.py` | ✅ Done | Mailgun email + Meta WhatsApp Cloud API |
| `pipeline_orchestrator.py` | ✅ Done | Sequential stage runner with resumability |
| FastAPI pipeline endpoints | ✅ Done | `/api/pipeline/start`, `/check`, `/webhook/apify`, `/status/:id` |
| Pipeline proxy rewrite | ✅ Done | `/pipeline-api/*` → backend:8000 in `next.config.ts` |
| Frontend pipeline page | ✅ Done | Trigger + monitor pipeline runs |
| Dashboard `/leads` page | ✅ Done | Sortable/filterable table |
| Settings page | ✅ Done | API key management (stored in Supabase `settings`) |
| Templates in Supabase | ✅ Done | 4 templates (default, home decor, interior designer, real estate) |
| Old Vercel routes deleted | ✅ Done | `src/app/api/pipeline/*`, TypeScript pipeline modules deleted |

### Stage 2 — AI Voice Calling Pipeline

| Component | Status | Notes |
|-----------|--------|-------|
| FastAPI backend | ✅ Done | 21 voice REST endpoints |
| LiveKit agent worker | ✅ Done | Gemini Live AI + SIP dialing |
| Supabase voice schema | ✅ Done | call_logs, appointments, campaigns, etc. |
| Agent tools | ✅ Done | Appointment booking, call logging, contact memory |
| Docker deployment | ✅ Done | Dockerfile + docker-compose.yml |
| Backend ↔ Frontend integration | ✅ Done | `voice-api.ts` client + proxy rewrite `/voice-api/*` → backend:8000 |
| Voice frontend pages | ✅ Done | `/voice/*` pages (dashboard, calls, campaigns, agents, crm, logs) |
| Call scheduler + Check System | ✅ Done | Campaign auto-runner with asyncio task spawner and call delay throttling |

### Waitlist & Admin System

| Component | Status | Notes |
|-----------|--------|-------|
| Public `/waitlist` form | ✅ Done | Multi-field application questionnaire with validation |
| `/admin/login` page | ✅ Done | Credentials login restricted to authenticated admins |
| `/admin/waitlist` panel | ✅ Done | Manage submissions, approval actions, and magic link generation |
| `/admin/users` panel | ✅ Done | List users, view profile details, and toggle active/suspended status |
| `/admin/usage` panel | ✅ Done | Global aggregate tracking of api usage across all user accounts |
| Admin Supabase Schema | ✅ Done | Waitlist submissions, user profiles, usage counters, and audit logs |
| Admin client helper | ✅ Done | SSR, Browser, and Server-side service-role Admin Supabase clients |

---

## Tech Stack & Database Architecture

### Dual Supabase Project Architecture

The platform operates as a SaaS application using a decoupled, privacy-first database architecture:

1. **Admin Supabase (Central Authority)**:
   - A single, centralized Supabase project controlled by the platform administrator.
   - Manages user authentication, user profiles, early-access waitlist submissions, and global usage statistics.
   - High-security policies (RLS) govern access, and the server-side Next.js routes use the service role key to invite users and manage profiles.

2. **User Supabase (BYOK - Bring Your Own Keys)**:
   - Separate, user-owned Supabase projects.
   - Stores all application-specific data including scraped leads, cold outreach templates, campaigns, call logs, and individual API keys (stored securely in the user's local `settings` table).
   - This ensures absolute data privacy, as the central admin never holds user data or API keys, and client-side operations interact directly with the user's own database.

### Frontend & Lead Pipeline

| Layer | Technology | Notes |
|---|---|---|
| **Framework** | Next.js 15 (App Router) | Deployed on Vercel, free tier |
| **Language** | TypeScript 5.8 (strict mode) | Used throughout frontend |
| **Styling** | Tailwind CSS v4 + shadcn/ui | CSS-first config via PostCSS |
| **Database** | Dual Supabase (PostgreSQL) | Central Admin Supabase + User BYOK Supabase |
| **Package Manager** | pnpm 9 | Hard-linked modules, fast installs |
| **Lead Scraping** | Apify (Google Maps actor `nwua9Gu5YrADL7ZDj`) | $5/mo free credits |
| **AI / LLM (Scoring + Messages)** | OpenRouter (GPT-3.5 / Gemini) | Free tier: 50 requests/day |
| **Outreach: Email** | Mailgun sandbox | 5k emails/month free |
| **Outreach: WhatsApp** | Meta WhatsApp Cloud API | 1k messages/month sandbox |
| **Preview Hosting** | Vercel programmatic API | Each preview gets a unique slug |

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

### Stage 1 — Lead Outreach Pipeline (Python Backend)

```
Frontend Pipeline Page
       │
       ▼ POST /pipeline-api/pipeline/start
FastAPI server.py
       │
       ├── skipScrape=false → start_apify_run() → Apify actor starts
       │       │
       │       └── Apify webhook → POST /api/pipeline/webhook/apify
       │                              │
       │       skipScrape=true ───────┘
       │
       ▼ asyncio.create_task(run_full_pipeline())
[1] pipeline_scraper.py    - fetch_and_save_leads()    → leads with status='new'
       │
[2] pipeline_scorer.py     - run_programmatic_scoring() → status='scored' (or DELETE if <60)
       │
[3] pipeline_ai.py         - run_ai_stage()             → message stored on lead
       │
[4] pipeline_preview.py    - run_preview_stage()        → status='ready_to_send', preview_url stored
       │
[5] pipeline_outbound.py   - run_outbound_stage()       → status='sent' (or 'failed')
       │
       └─── Update pipeline_runs table: stage='complete', status='done'
```

**Resumability**: Each stage reads leads by `status` column, not by run ID. If the server restarts mid-pipeline, re-triggering resumes from wherever the previous run left off.

### Stage 2 — AI Voice Calling Pipeline

```
[6] Campaign Manager (FastAPI /api/campaigns/:id/run)
       │
       ▼ For each lead in campaign:
[7] Check System: query call_logs for this lead
       │
       ├── NOT DONE → dispatch call
       ├── DONE + Booked → skip (success)
       ├── DONE + Not Interested → skip (dead lead)
       └── DONE + No Answer → retry if under max attempts
       │
       ▼ POST /api/call
[8] AI Voice Agent (agent.py)
       │
       ├── Create LiveKit room
       ├── Dial lead via Vobiz SIP
       ├── Gemini Live conducts conversation
       ├── Uses tools: book_appointment(), log_call(), save_contact_memory()
       └── Log outcome to call_logs, appointments tables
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
| `emails` | text[] (nullable) | All scraped emails |
| `website` | text (nullable) | Existing website URL |
| `rating` | numeric | Google Maps star rating |
| `reviews_count` | integer | Number of reviews |
| `business_type` | text (nullable) | e.g. "interior designer" |
| `category` | text (nullable) | Primary Maps category |
| `is_claimed` | boolean | Whether listing is claimed by owner |
| `instagram_url` | text (nullable) | Instagram profile URL |
| `facebook_url` | text (nullable) | Facebook page URL |
| `linkedin_url` | text (nullable) | LinkedIn URL |
| `maps_url` | text (nullable) | Google Maps URL |
| `price_level` | text (nullable) | "$" / "$$" / "$$$" / "$$$$" |
| `opening_hours` | jsonb (nullable) | Opening hours JSON |
| `review_tags` | text[] (nullable) | Review tag array |
| `permanently_closed` | boolean | Whether place is permanently closed |
| `score` | numeric (nullable) | Programmatic 0-100 relevance score |
| `message` | text (nullable) | AI-generated personalized outreach message |
| `html_template` | text (nullable) | Full HTML for the website preview page |
| `preview_url` | text (nullable) | Deployed Vercel URL for the preview |
| `status` | text | `new` → `scored` → `ready_to_send` → `sent` \| `failed` |
| `sent_date` | timestamp (nullable) | When the outreach was sent |
| `processed_at` | timestamp (nullable) | Last time this lead was processed |
| `last_scraped_at` | timestamp (nullable) | When this lead was last scraped |
| `created_at` | timestamp | Row creation time |

### `pipeline_runs` table

| Column | Type | Description |
|---|---|---|
| `id` | uuid (PK) | Auto-generated |
| `apify_run_id` | text | Apify actor run ID (or `skip-{timestamp}` for skip-scrape mode) |
| `dataset_id` | text | Apify dataset ID |
| `location` | text | Scraped location |
| `business_type` | text | Scraped business type |
| `stage` | text | Current stage: `scraping` / `ai` / `preview` / `outbound` / `complete` |
| `status` | text | `running` / `done` / `failed` |
| `scraped_count` | integer | Leads fetched from Apify |
| `scored_count` | integer | Leads that passed scoring (≥60) |
| `preview_count` | integer | Leads with preview URL generated |
| `sent_count` | integer | Leads with outreach sent |
| `failed_count` | integer | Total failures across all stages |
| `created_at` | timestamp | Pipeline start time |
| `completed_at` | timestamp (nullable) | Pipeline completion time |

### `templates` table

| Column | Type | Description |
|---|---|---|
| `id` | uuid (PK) | Auto-generated |
| `name` | text | Template name |
| `business_types` | text[] | Array of business types this template matches |
| `html_content` | text | Full HTML of the template |
| `is_default` | boolean | Fallback template if no match found |
| `created_at` | timestamp | Row creation time |

### Voice Tables (Stage 2)

| Table | Key Columns | Purpose |
|-------|-------------|---------|
| `call_logs` | id, phone_number, lead_name, outcome, reason, duration_seconds, recording_url, notes, timestamp | AI agent call outcomes |
| `appointments` | id, name, phone, date, time, service, status, created_at | Booked appointments |
| `campaigns` | id, name, status, contacts_json, schedule_type, schedule_time, call_delay_seconds | Outbound calling campaigns |
| `settings` | key, value | Key-value config store |
| `error_logs` | id, source, level, message, detail, timestamp | System/agent logs |
| `contact_memory` | id, phone_number, memory_data | AI memory across calls |
| `agent_profiles` | id, name, voice, model, system_prompt, enabled_tools, is_default | Reusable agent personas |

### Admin Supabase Tables (Central Authority)

#### `waitlist_submissions`

| Column | Type | Description |
|---|---|---|
| `id` | uuid (PK) | Auto-generated unique identifier |
| `full_name` | text | User's full name |
| `email` | text | Contact email address (unique) |
| `business_type` | text | Business type selection |
| `location` | text | User's geographical location |
| `revenue_range` | text | Monthly revenue bracket |
| `client_acquisition_methods` | text[] | Chosen lead acquisition methods |
| `biggest_pain_point` | text | Description of user pain point (max 200 chars) |
| `referral_source` | text | Traffic referral channel |
| `status` | text | Review status: `pending`, `approved`, `rejected` |
| `rejection_reason` | text (nullable) | Rejection detail if applicable |
| `reviewed_by` | uuid (FK) | Admin user ID who reviewed this application |
| `reviewed_at` | timestamp (nullable) | When this application was reviewed |
| `created_at` | timestamp | Creation timestamp |
| `updated_at` | timestamp | Last update timestamp |

#### `user_profiles`

| Column | Type | Description |
|---|---|---|
| `id` | uuid (PK) | Auto-generated profile identifier |
| `user_id` | uuid (unique, FK) | References central auth `auth.users.id` |
| `full_name` | text | User's full name |
| `email` | text | User's login email address |
| `business_type` | text | Business classification |
| `location` | text (nullable) | Location info |
| `revenue_range` | text (nullable) | User revenue info |
| `status` | text | Account state: `active`, `suspended`, `deleted` |
| `suspended_reason` | text (nullable) | Reason for account suspension |
| `waitlist_submission_id` | uuid (FK) | Links back to the waitlist row |
| `byok_configured` | boolean | Tracks if the user completed setting up their own keys |
| `approved_at` | timestamp | Timestamp of approval |
| `last_login_at` | timestamp (nullable) | Last user login timestamp |
| `created_at` | timestamp | Creation timestamp |
| `updated_at` | timestamp | Last update timestamp |

#### `user_usage`

| Column | Type | Description |
|---|---|---|
| `id` | uuid (PK) | Auto-generated usage identifier |
| `user_id` | uuid (unique, FK) | References central auth `auth.users.id` |
| `scrape_count` | integer | Total Google Maps scrapes executed |
| `pipeline_run_count` | integer | Total pipeline campaigns run |
| `call_count` | integer | Total outbound call volume |
| `email_sent_count` | integer | Total cold emails dispatched |
| `whatsapp_sent_count` | integer | Total WhatsApp messages dispatched |
| `last_active_at` | timestamp (nullable) | Timestamp of the user's last API activity |
| `created_at` | timestamp | Row creation time |
| `updated_at` | timestamp | Last increment timestamp |

#### `admin_actions_log`

| Column | Type | Description |
|---|---|---|
| `id` | uuid (PK) | Auto-generated action log identifier |
| `admin_id` | uuid (FK) | References central auth `auth.users.id` of the performing admin |
| `action` | text | Action type: `approve_user`, `reject_user`, `suspend_user`, etc. |
| `target_user_id` | uuid (nullable) | User ID affected |
| `target_email` | text (nullable) | Target email affected |
| `metadata` | jsonb | Additional action metadata (rejection reason, ip_address, etc.) |
| `ip_address` | text (nullable) | IP address of performing admin |
| `created_at` | timestamp | Log timestamp |

---

## AI Scoring Algorithm

`pipeline_scorer.py` scores each lead 0–100 using only local data (no API calls):

| Signal | Weight | Condition |
|--------|--------|-----------|
| No website | +30 | `website` is empty/null |
| Contactable | +20 | Has `email` OR `phone` |
| Established (full) | +15 | `reviews_count` ≥ 50 |
| Established (partial) | +7 | `reviews_count` ≥ 10 |
| Good rating | +10 | `rating` ≥ 4.0 |
| Social media presence | +10 | Has `instagram_url` OR `facebook_url` |
| Unclaimed listing | +10 | `is_claimed` is explicitly `False` |
| High price level | +5 | `price_level` is "$$$" or "$$$$" |

**Threshold**: Leads scoring < 60 are **deleted**. Leads scoring ≥ 60 are updated to `status='scored'`.

---

## Key Design Decisions

1. **Pipeline on FastAPI (no timeout)** — The Vercel 300s timeout was incompatible with the outbound stage (30 leads × 30s delay = 900s). Moving to FastAPI removed this constraint entirely.

2. **SaaS credential pattern** — All pipeline credentials (Apify token, OpenRouter key, Vercel token, etc.) are stored in Supabase `settings` table per user and passed as a `variables` dict in API requests — never as env vars. This allows multi-user support in the future.

3. **Supabase as message bus** — All pipeline stages are stateless and communicate only via Supabase tables. This means each stage can be run independently, tested in isolation, and the pipeline can be resumed at any stage.

4. **Status state machine on `leads`** — The `status` column acts as a lightweight workflow state machine: `new → scored → ready_to_send → sent`. This allows the pipeline to be re-run safely (idempotent at each stage).

5. **Rate limiting in outbound** — A 30-second delay is enforced between each outreach send to avoid WhatsApp/email rate limits and number bans.

6. **Template lookup with 3-tier fallback** — `pipeline_preview.py` tries exact match → fuzzy match → default template to find the best HTML template for each business type.

7. **TypeScript strict mode throughout** — All interfaces are typed end-to-end. `Lead` is the core domain type shared across frontend and backend (via `src/types/lead.ts`).

8. **Dual Supabase Architecture for SaaS Scaling & Data Privacy** — Decoupling metadata auth/waitlist from operational app data solves scaling bottlenecks and ensures data compliance. If a user leaves or wants to self-host, their app data remains entirely within their control, and the admin system never has access to their leads or campaigns.

9. **BYOK Key Management (Stateless Backend Operations)** — Rather than storing third-party keys (OpenRouter, Mailgun, Meta, Gemini, LiveKit, Vobiz) on the central server, they are stored in the user's local Supabase `settings` table and passed dynamically on a per-request basis via headers or JSON payloads. This eliminates server credential storage, makes the backend stateless, and significantly increases security.

---

## CLI Commands (Development)

Commands are formatted for PowerShell/Windows environment. Use `;` to chain commands (do NOT use `&&`).

```powershell
# Start the Next.js dashboard locally
cd frontend; pnpm dev   # → http://localhost:3000

# Start the FastAPI backend locally
cd Backend/LIvekitAIVoice; uvicorn server:app --host 0.0.0.0 --port 8000

# Typecheck + lint frontend
cd frontend; pnpm typecheck; pnpm lint

# Check backend imports
cd Backend/LIvekitAIVoice; python -c "from server import app; print('Server imports OK')"
```

---

## Environment Variables Reference

### Frontend (`.env.local`)

```env
# User BYOK Supabase Credentials (for fallback/development)
NEXT_PUBLIC_SUPABASE_URL=https://your-user-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_KEY=your-service-key
NEXT_PUBLIC_VOICE_BACKEND_URL=http://localhost:8000

# Central Admin Supabase Credentials
NEXT_PUBLIC_ADMIN_SUPABASE_URL=https://your-admin-project.supabase.co
NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY=your-admin-anon-key
ADMIN_SUPABASE_SERVICE_KEY=your-admin-service-key
NEXT_PUBLIC_ADMIN_EMAIL=admin@clienthunterpro.com
```

### Backend (`.env` or system env)

```env
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your-api-key
LIVEKIT_API_SECRET=your-api-secret
GOOGLE_API_KEY=your-gemini-api-key
PIPELINE_WEBHOOK_URL=https://your-backend.com/api/pipeline/webhook/apify
```

> All pipeline credentials (Apify, OpenRouter, Vercel, Mailgun, WhatsApp) are stored in Supabase `settings` table and sent per-request — not in `.env`.

---

## Future Roadmap (Post-MVP)

### Short-Term
- **Lead Warm-up Pipeline**: Automate sending personalized WhatsApp/email first, scheduling follow-up calls 24-48 hours later.
- **Call Time Windows**: Restrict calling times programmatically (e.g., 10:00 AM – 7:00 PM local time only) to comply with local regulations and ensure professional outreach.
- **Call Recording Storage**: Upload call recordings to secure storage buckets (S3 / Supabase Storage) linked directly in the call log details.

### Medium-Term
- **DND Registry Check**: Integrate India's TRAI National Customer Preference Register (NCPR) check to automatically skip DND-registered numbers.
- **Supabase Realtime Live Sync**: Push real-time call states, active agent status, and campaign progress logs straight to the frontend dashboard.
- **Unified Analytics**: Merge scraper, outreach, and voice call statistics into single-view reports (e.g., conversion funnel from Map scrape to booked appointment).

### Long-Term
- **Multi-Language Voice Support**: Extend the LiveKit voice agent profiles to support multi-language models (e.g., Hindi, Telugu, Tamil).
- **Auto-Follow-Up Sequences**: Define multi-step outreach schedules (e.g., email -> call -> WhatsApp follow-up if no reply in 3 days).
- **CRM Integrations**: Connect platform calendar data and lead profile details directly to third-party CRMs (HubSpot, Salesforce) and scheduling suites.
