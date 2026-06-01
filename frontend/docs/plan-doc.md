# Implementation Plans

> **Last Updated**: 2026-05-28 | **Version**: 3.0

---

## Plan 1 — Scraper Agent ✅ COMPLETE

**Status**: Done — implemented as `pipeline_scraper.py` in FastAPI backend.

> **Note**: This was originally planned as a TypeScript module (`src/scraper/*.ts`). It has been **migrated to Python** and now runs as a FastAPI backend module. See the Python implementation below.

### What Was Built

**`pipeline_scraper.py`** — Apify Google Maps integration:

- `start_apify_run(creds, location, business_type, webhook_url) → dict`
  - Starts Apify actor `nwua9Gu5YrADL7ZDj` with webhook config
  - Returns `{id, defaultDatasetId}`
- `fetch_and_save_leads(creds, dataset_id, business_type) → int`
  - Fetches dataset items, filters permanently closed, maps 20+ fields to Supabase `leads` table
  - Upserts in batches of 100 with `onConflict: 'name,address'`
  - Returns count of leads upserted
- `check_existing_leads(creds, location, business_type) → dict`
  - ILIKE query on `address` + `business_type`
  - Returns `{exists: bool, count: int}`

### Apify Field Mapping

| Apify Field | Leads Column | Notes |
|-------------|-------------|-------|
| `title` | `name` | Required |
| `address` | `address` | Required |
| `phone` | `phone` | May be empty |
| `emails[0]` | `email` | First email |
| `emails` | `emails` | Full array |
| `socialMedia.instagram` or `instagramUrl` | `instagram_url` | |
| `socialMedia.facebook` or `facebookUrl` | `facebook_url` | |
| `website` | `website` | |
| `totalScore` | `rating` | Cast to number |
| `url` | `maps_url` | |
| `category` or `categoryName` | `category` | |
| `reviewsCount` | `reviews_count` | Cast to number |
| `claimed` | `is_claimed` | Boolean |
| `priceLevel` | `price_level` | |
| `openingHours` | `opening_hours` | JSON |
| `reviewTags` | `review_tags` | Array |
| `now()` | `last_scraped_at` | |
| `'new'` | `status` | Initial status |

---

## Plan 2 — AI Agent ✅ COMPLETE

**Status**: Done — implemented as `pipeline_scorer.py` + `pipeline_ai.py` in FastAPI backend.

> **Note**: Originally planned as a TypeScript module (`src/ai/*.ts`). Migrated to Python.

### What Was Built

**`pipeline_scorer.py`** — Programmatic scoring:

- `calculate_local_score(lead: dict) → int` — pure synchronous function, no API calls
  - Score 0-100 based on 7 weighted signals
  - Capped at 100
- `run_programmatic_scoring(creds) → dict`
  - Fetches leads with `status='new'`, `permanently_closed=false`
  - Scores each lead; deletes < 60, updates ≥ 60 to `status='scored'`
  - Returns `{scored, deleted, failed}`

**Scoring Algorithm** (implemented EXACTLY as spec):

```python
SCORE_THRESHOLD = 60

def calculate_local_score(lead: dict) -> int:
    score = 0
    website = (lead.get("website") or "").strip()
    if not website:
        score += 30  # No website

    has_email = bool(lead.get("email") or (isinstance(lead.get("emails"), list) and len(lead["emails"]) > 0))
    has_phone = bool((lead.get("phone") or "").strip())
    if has_email or has_phone:
        score += 20  # Contactable

    reviews_count = lead.get("reviews_count", 0) or 0
    if reviews_count >= 50:
        score += 15  # Established (full)
    elif reviews_count >= 10:
        score += 7   # Established (partial)

    rating = lead.get("rating", 0) or 0
    if rating >= 4.0:
        score += 10  # Good rating

    if lead.get("instagram_url") or lead.get("facebook_url"):
        score += 10  # Social media presence

    if lead.get("is_claimed") is False:  # Explicitly False, not None
        score += 10  # Unclaimed listing

    price_level = lead.get("price_level") or ""
    if price_level in ("$$$", "$$$$"):
        score += 5   # High price level

    return min(score, 100)
```

**`pipeline_ai.py`** — AI message generation:

- `build_user_prompt(lead: dict) → str` — builds context-rich prompt string
- `call_openrouter(creds, lead, retries=2) → str` — calls OpenRouter API
  - Retry logic: 429 → wait 5s×(attempt+1), other → wait 1s×(attempt+1), 401/403 → immediate throw
  - Validates `message` field exists and is ≤100 words
- `run_ai_stage(creds) → dict`
  - Fetches `status='scored'` leads with no message
  - Sorts: no-website first → has-email → rating desc → reviews_count desc
  - 2000ms pace delay between requests (configurable via `AI_REQUEST_DELAY_MS` in creds)
  - Returns `{messaged, failed}`

---

## Plan 3 — Preview Agent ✅ COMPLETE

**Status**: Done — implemented as `pipeline_preview.py` in FastAPI backend.

> **Note**: Originally planned as a TypeScript module (`src/preview/*.ts`). Migrated to Python.

### What Was Built

**`pipeline_preview.py`** — Template lookup + Vercel deploy:

- `get_template_for_business_type(creds, business_type) → str` (async)
  - 3-tier lookup: exact match (PostgreSQL ANY()) → fuzzy match (substring) → default template
- `fill_template(html_content, lead) → str`
  - Replaces: `{{BUSINESS_NAME}}`, `{{BUSINESS_TYPE}}`, `{{CITY}}`, `{{PHONE}}`, `{{RATING}}`, `{{REVIEWS_COUNT}}`, `{{SOCIAL_PROOF}}`
- `deploy_to_vercel(creds, html, lead_id) → str` (async)
  - Creates deployment via Vercel API v13
  - Polls for `readyState === "READY"` (max 30 attempts, 2s delay)
  - Returns `https://{url}`
- `run_preview_stage(creds) → dict`
  - Fetches leads with `status='scored'` + score ≥ threshold + has message
  - Updates lead with `html_template`, `preview_url`, `status='ready_to_send'`
  - Returns `{ready, failed}`

---

## Plan 4 — Outbound Agent ✅ COMPLETE

**Status**: Done — implemented as `pipeline_outbound.py` in FastAPI backend.

> **Note**: Originally planned as a TypeScript module (`src/outbound/index.ts`). Migrated to Python.

### What Was Built

**`pipeline_outbound.py`** — Email + WhatsApp sending:

- `normalise_phone_e164(raw: str) → str` — normalizes to E.164 format
  - 10-digit → `+91{digits}` (Indian local)
  - 12-digit starting with `91` → `+{digits}`
  - Otherwise → `+{digits}` or return original
- `send_email(creds, lead) → None` — Mailgun API
  - `Authorization: Basic base64("api:" + MAILGUN_API_KEY)`
  - Subject: `Website proposal for {lead["name"]}`
  - Body: message + rating/reviews context + preview URL
- `send_whatsapp(creds, lead) → None` — Meta WhatsApp Cloud API
  - `graph.facebook.com/v18.0/{WHATSAPP_PHONE_ID}/messages`
  - Uses `normalise_phone_e164()` for phone number
- `process_outbound_lead(creds, lead) → str`
  - Tries email first, falls back to WhatsApp
  - Returns `"sent"` or `"failed"`
  - Updates lead `status='sent'` or `'failed'`
- `run_outbound_stage(creds) → dict`
  - Fetches `status='ready_to_send'` leads
  - 30s delay between sends (configurable via `OUTBOUND_DELAY_MS`)
  - Returns `{sent, failed}`

---

## Plan 5 — Pipeline Orchestrator ✅ COMPLETE

**Status**: Done — implemented as `pipeline_orchestrator.py` in FastAPI backend.

### What Was Built

**`pipeline_orchestrator.py`** — `run_full_pipeline(creds, dataset_id, skip_scrape=False) → None`

Runs all stages sequentially:
1. Programmatic scoring (`pipeline_scorer.py`)
2. AI message generation (`pipeline_ai.py`)
3. Preview generation + Vercel deploy (`pipeline_preview.py`)
4. Outbound email/WhatsApp (`pipeline_outbound.py`)

Updates `pipeline_runs` table at each stage transition. Called via `asyncio.create_task()` for fire-and-forget execution.

**Resumability**: Each stage reads by `status` column, so server restarts don't lose progress.

---

## Plan 6 — FastAPI Pipeline Endpoints ✅ COMPLETE

**Status**: Done — 4 new endpoints added to `server.py`.

### Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/api/pipeline/start` | Start pipeline (with Apify scrape or skip-scrape mode) |
| `POST` | `/api/pipeline/check` | Check if leads exist for location + business type |
| `POST` | `/api/pipeline/webhook/apify` | Receive Apify webhook, trigger pipeline |
| `POST` | `/api/pipeline/status/{run_id}` | Poll pipeline run progress |

### Request Models (added to `server.py`)

```python
class PipelineStartRequest(BaseModel):
    location: str
    businessType: str
    skipScrape: bool = False
    variables: dict = {}

class PipelineCheckRequest(BaseModel):
    location: str
    businessType: str
    variables: dict = {}

class PipelineWebhookPayload(BaseModel):
    runId: str = ""
    datasetId: str = ""
    status: str = ""
    businessType: str = ""
    location: str = ""
    variables: dict = {}

class PipelineStatusRequest(BaseModel):
    variables: dict = {}
```

---

## Plan 7 — Voice Backend Integration

**Status**: In Progress

### Task 1: Apply Supabase Voice Schema Migration

Apply `Backend/LIvekitAIVoice/supabase_schema.sql` to your Supabase project.

**Tables created by migration**: `call_logs`, `appointments`, `campaigns`, `settings`, `error_logs`, `contact_memory`, `agent_profiles`

```sql
-- Run in Supabase Dashboard → SQL Editor
-- Or: supabase db push
```

### Task 2: Configure Frontend Environment

```env
# frontend/.env.local
NEXT_PUBLIC_VOICE_BACKEND_URL=http://localhost:8000
```

### Task 3: Add Voice API Proxy Rewrite

Add to `frontend/next.config.ts`:

```typescript
{
  source: '/voice-api/:path*',
  destination: `${VOICE_BACKEND_URL}/api/:path*`,
}
```

### Task 4: Create `voice-api.ts` Client

Create `frontend/src/lib/voice-api.ts` — typed API client for all voice endpoints.

```typescript
const VOICE_API_BASE = '/voice-api';

export async function getVoiceStats() { /* ... */ }
export async function makeSingleCall(params: CallParams) { /* ... */ }
export async function listCallLogs(limit?: number) { /* ... */ }
export async function listCampaigns() { /* ... */ }
// ... etc
```

### Task 5: Test Connection

```bash
# Backend must be running
curl http://localhost:8000/api/capacity

# Frontend proxy (pnpm dev must be running)
curl http://localhost:3000/voice-api/capacity
```

---

## Plan 8 — Voice Dashboard Pages

**Status**: Not Started

### Pages to Build

| Route | Purpose | Key Components |
|-------|---------|----------------|
| `/voice` | Call stats overview | Stats cards, booking rate, timeline chart |
| `/voice/calls` | Call log table | DataTable with outcome filters |
| `/voice/campaigns` | Campaign management | Create/list/run/pause campaigns |
| `/voice/appointments` | Appointment list | Table with status, date, actions |
| `/voice/crm` | CRM contacts | Contact cards with call history |
| `/voice/agents` | Agent profile editor | CRUD for agent personas |
| `/voice/prompt` | System prompt editor | Textarea + save/reset |
| `/voice/logs` | Error logs | Log viewer with clear action |

### Sidebar Navigation Updates

Add Voice section to sidebar: `/voice`, `/voice/calls`, `/voice/campaigns`, `/voice/appointments`, `/voice/crm`, `/voice/agents`

---

## Plan 9 — Call Scheduler + Check System

**Status**: Not Started

### What to Build

1. **Campaign auto-runner** — Reads active campaigns, iterates contacts, enforces:
   - Business hours window (10 AM – 7 PM IST)
   - Concurrent call limits (check via `/api/capacity`)
   - Per-lead delay (configurable `call_delay_seconds` on campaign)

2. **Check System** — Before each call:
   - Query `call_logs` for lead's phone number
   - If BOOKED → skip
   - If NOT_INTERESTED → skip
   - If NO_ANSWER → check `attempts` count, retry if under max
   - If no prior call → dispatch

3. **Retry Strategy**
   - 1st no-answer → retry after 2h
   - 2nd no-answer → retry after 24h
   - 3rd no-answer → mark as exhausted

---

## API Contract Summary (Pipeline)

### POST `/pipeline-api/pipeline/start`

**Request:**
```json
{
  "location": "Hyderabad",
  "businessType": "interior designer",
  "skipScrape": false,
  "variables": { "SUPABASE_URL": "...", "APIFY_API_TOKEN": "...", ... }
}
```

**Response (normal mode):**
```json
{ "success": true, "runId": "abc123", "datasetId": "xyz789" }
```

**Response (skip-scrape mode):**
```json
{ "success": true, "runId": "skip-1748568000000", "skipScrape": true }
```

---

### POST `/pipeline-api/pipeline/check`

**Request:**
```json
{ "location": "Hyderabad", "businessType": "interior designer", "variables": {...} }
```

**Response:**
```json
{ "exists": true, "count": 42 }
```

---

### POST `/pipeline-api/pipeline/status/{run_id}`

**Request:**
```json
{ "variables": { "SUPABASE_URL": "...", "SUPABASE_SERVICE_KEY": "..." } }
```

**Response:**
```json
{
  "stage": "preview",
  "status": "running",
  "scraped_count": 87,
  "scored_count": 45,
  "preview_count": 12,
  "sent_count": 0,
  "failed_count": 2,
  "created_at": "2026-05-28T10:00:00",
  "completed_at": null
}
```
