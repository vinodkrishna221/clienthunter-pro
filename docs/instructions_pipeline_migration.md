# ClientHunter Pro — Pipeline Migration Guide (Vercel → Python Backend)

> **Version**: 2.0 · **Last Updated**: 2026-05-28
> **Status**: ✅ **MIGRATION COMPLETE** — All pipeline modules and FastAPI endpoints are implemented and live.
> **Scope**: Moving the entire Lead Outreach Pipeline (Scraping → AI → Preview → Outbound) from Vercel serverless functions (`frontend/src/app/api/pipeline/*`) to the Python FastAPI backend (`Backend/LIvekitAIVoice/`).

> [!IMPORTANT]
> This migration is **done**. The pipeline now runs fully on the Python/FastAPI backend with no Vercel timeout constraints. This document serves as a reference for the implemented architecture, API contracts, and database schema. See `docs/instructions.md` (v3.0) for the current unified integration guide.

## WHY THIS MIGRATION

The lead pipeline currently runs as Vercel API routes with a **hard 300-second timeout**. The math doesn't work:

```
Outbound stage: 30 leads × 30s delay = 900s  ← EXCEEDS 300s LIMIT
AI stage: 30 leads × 3s delay = 90s
Preview polling: 30 leads × 2s × 30 attempts max
─────────────────────────────────────────────
TOTAL: Can easily exceed 15+ minutes
```

The Python FastAPI backend on Render has **no timeout limit**. Moving the pipeline there eliminates the 300s wall entirely.

## UNIFIED ARCHITECTURE AFTER MIGRATION

```
┌──────────────────────────────────────────────────────────────────────────┐
│                     CLIENTHUNTER PRO — POST-MIGRATION                    │
│                                                                          │
│  FRONTEND (Vercel / Next.js 15)                                          │
│  ┌─────────────────────────────────────────────────────────────┐        │
│  │  Dashboard │ Lead Mgmt │ Pipeline UI │ Voice │ Settings      │        │
│  │                                                               │        │
│  │  Pipeline page calls /pipeline-api/* (proxy → backend:8000)   │        │
│  │  Voice page  calls /voice-api/*     (proxy → backend:8000)    │        │
│  │  Lead data   reads directly from Supabase                     │        │
│  └───────────────────────────┬───────────────────────────────────┘        │
│                               │                                          │
│  BACKEND (Render / FastAPI :8000)                                        │
│  ┌───────────────────────────▼───────────────────────────────────┐      │
│  │                                                                │      │
│  │  PIPELINE ENDPOINTS (NEW)         VOICE ENDPOINTS (EXISTING)   │      │
│  │  POST /api/pipeline/start         POST /api/call               │      │
│  │  POST /api/pipeline/check         GET  /api/calls              │      │
│  │  POST /api/pipeline/webhook/apify POST /api/campaigns          │      │
│  │  POST /api/pipeline/status/:id    GET  /api/stats              │      │
│  │                                   GET  /api/appointments       │      │
│  │  PIPELINE MODULES (NEW)           etc.                         │      │
│  │  pipeline_scraper.py                                           │      │
│  │  pipeline_scorer.py                                            │      │
│  │  pipeline_ai.py                                                │      │
│  │  pipeline_preview.py                                           │      │
│  │  pipeline_outbound.py                                          │      │
│  │  pipeline_orchestrator.py                                      │      │
│  └───────────────────────────┬───────────────────────────────────┘      │
│                               │                                          │
│  ┌───────────────────────────▼───────────────────────────────────┐      │
│  │              SUPABASE (Shared PostgreSQL)                      │      │
│  │  leads │ pipeline_runs │ templates (NEW) │ call_logs │ etc.    │      │
│  └────────────────────────────────────────────────────────────────┘      │
│                                                                          │
│  EXTERNAL APIS (called by backend)                                       │
│  ┌──────────┐ ┌────────────┐ ┌─────────┐ ┌──────────┐ ┌──────────┐    │
│  │  Apify   │ │ OpenRouter │ │ Vercel  │ │ Mailgun  │ │ WhatsApp │    │
│  │ (Scrape) │ │ (AI/LLM)   │ │(Deploy) │ │ (Email)  │ │(Meta API)│    │
│  └──────────┘ └────────────┘ └─────────┘ └──────────┘ └──────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## TABLE OF CONTENTS

| Part | Title |
|------|-------|
| **1** | Database Changes (Templates Table) |
| **2** | Python Pipeline Modules — Complete Code Reference |
| **3** | FastAPI Endpoints — API Contracts |
| **4** | Frontend Changes (Proxy + Pipeline Page) |
| **5** | Cleanup — Files to Delete |
| **6** | Deployment & Verification |

---

# PART 1 — Database Changes

## 1.1 New `templates` Table

The preview stage needs HTML templates. Currently they live as files on the filesystem (`frontend/public/templates/`). After migration, they live in Supabase so both frontend and backend can access them.

### SQL Migration

```sql
-- Add to Supabase Dashboard → SQL Editor
-- Also add to frontend/src/settings/database-schema.ts

CREATE TABLE IF NOT EXISTS templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    business_types TEXT[] NOT NULL DEFAULT '{}',
    html_content TEXT NOT NULL,
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_templates_business_types ON templates USING GIN (business_types);
ALTER TABLE templates DISABLE ROW LEVEL SECURITY;
```

### Seed Data

Insert the 4 existing templates. The `business_types` column is an array — one template can serve multiple business types.

```sql
-- 1. Default template (fallback for any unmatched business type)
INSERT INTO templates (name, business_types, html_content, is_default)
VALUES (
    'Default Template',
    '{}',
    '<full HTML content of frontend/public/templates/default_template.html>',
    true
);

-- 2. Home Decor template
INSERT INTO templates (name, business_types, html_content, is_default)
VALUES (
    'Home Decor Template',
    '{"home decor","home decor store","home furnishings","interior decor","interior decorations"}',
    '<full HTML content of frontend/public/templates/home_decor_template.html>',
    false
);

-- 3. Interior Designer template
INSERT INTO templates (name, business_types, html_content, is_default)
VALUES (
    'Interior Designer Template',
    '{"interior designer","interior design","interior design studio","interior decorator","interior styling"}',
    '<full HTML content of frontend/public/templates/interior_designer_template.html>',
    false
);

-- 4. Real Estate template
INSERT INTO templates (name, business_types, html_content, is_default)
VALUES (
    'Real Estate Template',
    '{"real estate","real estate agent","realtor","realty","property dealer","property agent","housing consultant"}',
    '<full HTML content of frontend/public/templates/real_estate_template.html>',
    false
);
```

## 1.2 Update `database-schema.ts`

Add the templates table definition to `frontend/src/settings/database-schema.ts` inside the `CONSOLIDATED_SCHEMA_SQL` string, after the `agent_profiles` table definition (around line 170):

```sql
-- ── 4. TEMPLATES TABLE (Preview Pipeline) ──────────────────
CREATE TABLE IF NOT EXISTS templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    business_types TEXT[] NOT NULL DEFAULT '{}',
    html_content TEXT NOT NULL,
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_templates_business_types ON templates USING GIN (business_types);
ALTER TABLE templates DISABLE ROW LEVEL SECURITY;
```

---

# PART 2 — Python Pipeline Modules

All new files go in `Backend/LIvekitAIVoice/`. They follow the existing backend patterns:
- Async functions using `aiohttp` for HTTP calls
- Supabase access via `db.py` helpers (`_adb()`, `_creds_to_url_key()`)
- Credentials passed as a `dict` per-request (SaaS pattern)

## 2.1 `pipeline_scraper.py` — Apify Integration

This module replaces:
- `frontend/src/scraper/client.ts` (fetchLeads)
- `frontend/src/scraper/index.ts` (runScrape)
- `frontend/src/app/api/pipeline/start/route.ts` (Apify trigger)
- `frontend/src/app/api/webhooks/apify/route.ts` (webhook handler)

### Functions to implement

**`start_apify_run(creds, location, business_type, webhook_url) → dict`**

Starts the Apify Google Maps scraper actor asynchronously.

- Actor ID: `nwua9Gu5YrADL7ZDj`
- API: `POST https://api.apify.com/v2/acts/nwua9Gu5YrADL7ZDj/runs?token={APIFY_API_TOKEN}&webhooks={base64_webhook_config}`
- Credentials needed: `APIFY_API_TOKEN` from `creds`
- Webhook config: Two webhook entries (SUCCEEDED + FAILED/TIMED_OUT/ABORTED) pointing to `webhook_url`
- Request body:

```json
{
    "searchStringsArray": ["<businessType>"],
    "locationQuery": "<location>",
    "maxCrawledPlacesPerSearch": 100,
    "scrapeContacts": true,
    "scrapeSocialMediaProfiles": {
        "facebooks": true,
        "instagrams": true,
        "youtubes": true,
        "tiktoks": true,
        "twitters": true
    },
    "maximumLeadsEnrichmentRecords": 10,
    "skipClosedPlaces": true,
    "language": "en",
    "website": "withoutWebsite",
    "placeMinimumStars": "three"
}
```

- Returns: `{"id": "<run_id>", "defaultDatasetId": "<dataset_id>"}`

The webhook payload template (sent as base64-encoded JSON in the `webhooks` query param):

```json
[
    {
        "eventTypes": ["ACTOR.RUN.SUCCEEDED"],
        "requestUrl": "<webhook_url>",
        "shouldInterpolateStrings": true,
        "payloadTemplate": "{\"runId\": \"{{resource.id}}\", \"datasetId\": \"{{resource.defaultDatasetId}}\", \"status\": \"{{resource.status}}\", \"businessType\": \"<businessType>\", \"location\": \"<location>\", \"variables\": <credentials_json>}"
    },
    {
        "eventTypes": ["ACTOR.RUN.FAILED", "ACTOR.RUN.TIMED_OUT", "ACTOR.RUN.ABORTED"],
        "requestUrl": "<webhook_url>",
        "shouldInterpolateStrings": true,
        "payloadTemplate": "{\"runId\": \"{{resource.id}}\", \"datasetId\": \"{{resource.defaultDatasetId}}\", \"status\": \"{{resource.status}}\", \"businessType\": \"<businessType>\", \"location\": \"<location>\", \"variables\": <credentials_json>}"
    }
]
```

**`fetch_and_save_leads(creds, dataset_id, business_type) → int`**

Fetches dataset items from Apify and upserts to Supabase.

- API: `GET https://api.apify.com/v2/datasets/{dataset_id}/items?token={APIFY_API_TOKEN}`
- Filtering: Skip items where `title` or `address` is missing, `permanentlyClosed` is True, or `businessStatus` is `PERMANENTLY_CLOSED`
- Field mapping (Apify → Supabase `leads` table):

| Apify field | Leads column | Notes |
|-------------|-------------|-------|
| `title` | `name` | Required |
| `address` | `address` | Required |
| `phone` | `phone` | String, may be empty |
| `emails[0]` | `email` | First email from array |
| `emails` | `emails` | Full array, or null |
| `socialMedia.instagram` or `instagramUrl` | `instagram_url` | |
| `socialMedia.facebook` or `facebookUrl` | `facebook_url` | |
| `socialMedia.linkedin` or `linkedinUrl` | `linkedin_url` | |
| `website` | `website` | |
| `totalScore` | `rating` | Cast to number, default 0 |
| `url` | `maps_url` | |
| `<param>` | `business_type` | From function param |
| `category` or `categoryName` | `category` | |
| `reviewsCount` | `reviews_count` | Cast to number, default 0 |
| `false` | `permanently_closed` | Already filtered |
| `claimed` | `is_claimed` | Boolean or null |
| `priceLevel` | `price_level` | |
| `openingHours` | `opening_hours` | JSON |
| `reviewTags` | `review_tags` | Array of strings |
| `now()` | `last_scraped_at` | |
| `'new'` | `status` | Initial status |

- Upsert in batches of 100, with `onConflict: 'name,address'`
- Returns: number of leads upserted

**`check_existing_leads(creds, location, business_type) → dict`**

- Supabase query: `SELECT count(*) FROM leads WHERE address ILIKE '%{location}%' AND business_type ILIKE '%{business_type}%'`
- Returns: `{"exists": bool, "count": int}`

## 2.2 `pipeline_scorer.py` — Programmatic Scoring

This module replaces `frontend/src/ai/scorer.ts`.

### Scoring Algorithm (port EXACTLY)

```python
SCORE_THRESHOLD = 60

def calculate_local_score(lead: dict) -> int:
    """
    Score a lead 0-100 using only local data (no API calls).

    Weights:
      +30  No website (core opportunity signal)
      +20  Contactable (has email OR phone)
      +15  Established (50+ reviews)  [+7 partial for 10+ reviews]
      +10  Good rating (4.0+)
      +10  Social media presence (Instagram or Facebook)
      +10  Unclaimed Google listing
      + 5  High price level ($$$ or $$$$)
    """
    score = 0

    # +30: No website
    website = (lead.get("website") or "").strip()
    if not website:
        score += 30

    # +20: Contactable (email OR phone)
    has_email = bool(
        lead.get("email")
        or (isinstance(lead.get("emails"), list) and len(lead["emails"]) > 0)
    )
    has_phone = bool((lead.get("phone") or "").strip())
    if has_email or has_phone:
        score += 20

    # +15: Established (50+ reviews), +7 partial (10+ reviews)
    reviews_count = lead.get("reviews_count", 0) or 0
    if reviews_count >= 50:
        score += 15
    elif reviews_count >= 10:
        score += 7

    # +10: Good rating (4.0+)
    rating = lead.get("rating", 0) or 0
    if rating >= 4.0:
        score += 10

    # +10: Social media presence
    if lead.get("instagram_url") or lead.get("facebook_url"):
        score += 10

    # +10: Unclaimed listing
    if lead.get("is_claimed") is False:  # Must be explicitly False, not None
        score += 10

    # +5: High price level
    price_level = lead.get("price_level") or ""
    if price_level in ("$$$", "$$$$"):
        score += 5

    return min(score, 100)
```

**`run_programmatic_scoring(creds) → dict`**

- Fetch all leads with `status='new'` and `permanently_closed=false`
- For each lead:
  - Calculate score using `calculate_local_score()`
  - If score < 60: DELETE the lead from Supabase
  - If score >= 60: UPDATE the lead with `score=<score>`, `status='scored'`, `processed_at=now()`
- Returns: `{"scored": int, "deleted": int, "failed": int}`

## 2.3 `pipeline_ai.py` — AI Message Generation

This module replaces `frontend/src/ai/client.ts`, `frontend/src/ai/prompts.ts`, and `frontend/src/ai/index.ts`.

### System Prompt (port EXACTLY)

```python
SYSTEM_PROMPT = """You are an outreach specialist for a web design agency.
Your job is to write a concise, personalized cold outreach message for a business that does NOT have a website.

Rules:
- Maximum 80 words
- Sound human and conversational, not salesy
- Mention one specific detail about the business (name, category, or location)
- Explain the specific value a website would bring THEM
- End with a soft call-to-action
- Do NOT use hollow phrases like "in today's digital age" or "take your business to the next level"

Respond with a JSON object only, no markdown or extra text. Schema:
{"message": "<personalized outreach message under 80 words>"}"""
```

### User Prompt Builder

```python
def build_user_prompt(lead: dict) -> str:
    email_status = "✅ Email available" if (
        lead.get("email") or
        (isinstance(lead.get("emails"), list) and len(lead["emails"]) > 0)
    ) else "No email"

    phone_status = "✅ Phone available" if (
        (lead.get("phone") or "").strip()
    ) else "No phone"

    social_parts = []
    if lead.get("instagram_url"):
        social_parts.append("Instagram")
    if lead.get("facebook_url"):
        social_parts.append("Facebook")
    social_status = f"Has social: {', '.join(social_parts)}" if social_parts else "No social media found"

    category = lead.get("category") or ""
    category_line = f"\nCategory: {category}" if category else ""

    business_type = lead.get("business_type") or "Unknown"
    rating = lead.get("rating", 0) or 0
    reviews_count = lead.get("reviews_count", 0) or 0

    return f"""Business: {lead['name']}
Type: {business_type}{category_line}
Rating: {rating} ({reviews_count} reviews)
Contact: {email_status} | {phone_status}
Social: {social_status}
Address: {lead['address']}

Write a personalized outreach message for this business (they have NO website)."""
```

### OpenRouter API Call

**`call_openrouter(creds, lead, retries=2) → str`**

- API: `POST https://openrouter.ai/api/v1/chat/completions`
- Headers:
  - `Authorization: Bearer {OPENROUTER_API_KEY}`
  - `Content-Type: application/json`
  - `HTTP-Referer: https://clienthunter-pro.local`
  - `X-Title: ClientHunter Pro`
- Body:

```json
{
    "model": "<OPENROUTER_MODEL or default 'google/learnlm-2.0-flash-experimental'>",
    "messages": [
        {"role": "system", "content": "<SYSTEM_PROMPT>"},
        {"role": "user", "content": "<user_prompt>"}
    ],
    "response_format": {"type": "json_object"},
    "max_tokens": 300
}
```

- Parse response: `response["choices"][0]["message"]["content"]` → JSON parse → validate `message` field exists and is ≤100 words
- Retry logic: max 2 retries. On 429 (rate limit): wait `5000 * (attempt + 1)` ms. On other errors: wait `1000 * (attempt + 1)` ms. On 401/403: throw immediately, no retry.
- Returns: the `message` string

**`run_ai_stage(creds) → dict`**

- Fetch leads with `status='scored'` AND (`message IS NULL` OR `message = ''`)
- Prioritize: sort by no-website first, then has-email, then rating desc, then reviews_count desc
- For each lead:
  - Call `call_openrouter(creds, lead)`
  - On success: UPDATE lead with `message=<result>`, `processed_at=now()` (keep status as 'scored')
  - On failure: UPDATE lead with `status='failed'`, `processed_at=now()`
  - Pace delay: `AI_REQUEST_DELAY_MS` from creds (default `2000` ms) between requests. Skip delay after last lead.
- Returns: `{"messaged": int, "failed": int}`

## 2.4 `pipeline_preview.py` — Preview Generation & Deployment

This module replaces `frontend/src/preview/index.ts`, `frontend/src/preview/templates.ts`, and `frontend/src/preview/deployer.ts`.

### Template Lookup

**`get_template_for_business_type(creds, business_type) → str`**

- Query Supabase `templates` table:
  1. Try: `SELECT html_content FROM templates WHERE '{business_type_lower}' = ANY(business_types) LIMIT 1`
  2. Fuzzy: iterate templates, check if any `business_types` entry contains the search term or vice versa
  3. Fallback: `SELECT html_content FROM templates WHERE is_default = true LIMIT 1`
- Returns: HTML content string

### Template Filling

**`fill_template(html_content, lead) → str`**

String replacements (same as TypeScript version):

| Placeholder | Value |
|-------------|-------|
| `{{BUSINESS_NAME}}` | `lead["name"]` |
| `{{BUSINESS_TYPE}}` | `lead["business_type"]` or `"Business"` |
| `{{CITY}}` | Last part of `lead["address"]` after last comma, trimmed |
| `{{PHONE}}` | `lead["phone"]` |
| `{{RATING}}` | `f"{lead['rating']}★"` if rating > 0, else `""` |
| `{{REVIEWS_COUNT}}` | `str(lead["reviews_count"])` |
| `{{SOCIAL_PROOF}}` | `"{rating} · {reviews_count} reviews"` joined, non-empty parts only |

### Vercel Deploy API

**`deploy_to_vercel(creds, html, lead_id) → str`**

- Credentials needed: `VERCEL_TOKEN`, `VERCEL_PROJECT_ID`, optionally `VERCEL_TEAM_ID`
- Step 1 — Create deployment:
  - API: `POST https://api.vercel.com/v13/deployments`
  - Headers: `Authorization: Bearer {VERCEL_TOKEN}`, `Content-Type: application/json`
  - Body:

```json
{
    "name": "clienthunter-preview-<lead_id[:8]>",
    "files": [
        {
            "file": "index.html",
            "data": "<base64-encoded HTML>"
        }
    ],
    "project": "<VERCEL_PROJECT_ID>",
    "teamId": "<VERCEL_TEAM_ID if set>"
}
```

  - Returns: `{"id": "<deployment_id>", "url": "<url>", "readyState": "<state>"}`

- Step 2 — Poll for READY:
  - API: `GET https://api.vercel.com/v13/deployments/{deployment_id}?teamId={team_id}`
  - Max 30 attempts, 2s delay between
  - Success when `readyState === "READY"` → return `https://{url}`
  - Failure when `readyState === "ERROR"` → throw

**`run_preview_stage(creds) → dict`**

- Read `PREVIEW_SCORE_THRESHOLD` from creds (default: `60`)
- Fetch leads with `status='scored'` AND `score >= threshold` AND (`message IS NOT NULL` AND `message != ''`)
- For each lead:
  - Get template via `get_template_for_business_type()`
  - Fill template via `fill_template()`
  - Deploy via `deploy_to_vercel()`
  - UPDATE lead with `html_template=<filled_html>`, `preview_url=<url>`, `status='ready_to_send'`
  - On failure: log error, continue to next lead
- Returns: `{"ready": int, "failed": int}`

## 2.5 `pipeline_outbound.py` — Email & WhatsApp Sending

This module replaces `frontend/src/outbound/index.ts`.

### Phone Normalization

```python
import re

def normalise_phone_e164(raw: str) -> str:
    """Normalise phone to E.164 format for WhatsApp API."""
    digits = re.sub(r'\D', '', raw)
    if len(digits) == 10:
        return f"+91{digits}"            # Indian local
    if len(digits) == 12 and digits.startswith("91"):
        return f"+{digits}"
    if len(digits) > 10:
        return f"+{digits}"
    return raw  # return original if can't normalise
```

### Email Sending (Mailgun)

**`send_email(creds, lead) → None`**

- Credentials needed: `MAILGUN_API_KEY`, `MAILGUN_DOMAIN`
- API: `POST https://api.mailgun.net/v3/{MAILGUN_DOMAIN}/messages`
- Headers: `Authorization: Basic {base64("api:" + MAILGUN_API_KEY)}`
- Form data:
  - `from`: `ClientHunter <mailgun@{MAILGUN_DOMAIN}>`
  - `to`: `lead["email"]`
  - `subject`: `Website proposal for {lead["name"]}`
  - `text`: message + context line (rating/reviews/address) + preview link
- Email body format:

```
{lead["message"]}

[{rating} · {reviews_count} reviews · Location: {address}]

View your website preview: {lead["preview_url"]}
```

### WhatsApp Sending (Meta Cloud API)

**`send_whatsapp(creds, lead) → None`**

- Credentials needed: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`
- API: `POST https://graph.facebook.com/v18.0/{WHATSAPP_PHONE_ID}/messages`
- Headers: `Authorization: Bearer {WHATSAPP_TOKEN}`, `Content-Type: application/json`
- Body:

```json
{
    "messaging_product": "whatsapp",
    "to": "<e164_phone>",
    "type": "text",
    "text": {
        "body": "<message + preview link>"
    }
}
```

### Process Lead

**`process_outbound_lead(creds, lead) → str`**

- If lead has email: try `send_email()` first
- If email fails or no email: try `send_whatsapp()`
- On success: UPDATE lead with `status='sent'`, `sent_date=now()`
- On failure: UPDATE lead with `status='failed'`
- Returns: `"sent"` or `"failed"`

**`run_outbound_stage(creds) → dict`**

- Fetch leads with `status='ready_to_send'`
- Read `OUTBOUND_DELAY_MS` from creds (default: `30000` ms = 30 seconds)
- For each lead:
  - Call `process_outbound_lead()`
  - Wait `OUTBOUND_DELAY_MS` between sends (skip after last)
- Returns: `{"sent": int, "failed": int}`

## 2.6 `pipeline_orchestrator.py` — Pipeline Coordinator

This module replaces `frontend/src/app/api/pipeline/process/route.ts` and `frontend/src/pipeline/index.ts`.

**`run_full_pipeline(creds, dataset_id, skip_scrape=False) → None`**

This is the main async function called via `asyncio.create_task()`. It runs all stages sequentially:

```python
async def run_full_pipeline(creds: dict, dataset_id: str, skip_scrape: bool = False):
    """
    Runs the complete pipeline sequentially.
    Each stage is resumable — reads leads by status from Supabase.
    If server restarts, re-triggering picks up where it left off.
    """
    from db import _adb, _creds_to_url_key

    url, key = _creds_to_url_key(creds)

    # ── Stage 1a: Programmatic Scoring ──────────────────────
    # Update pipeline_runs stage
    try:
        db = await _adb(url, key)
        await db.table("pipeline_runs").update(
            {"stage": "ai"}
        ).eq("dataset_id", dataset_id).execute()
    except Exception:
        pass

    scoring_result = await run_programmatic_scoring(creds)
    logger.info(f"Scoring: {scoring_result}")

    # ── Stage 1b: AI Message Generation ─────────────────────
    ai_result = await run_ai_stage(creds)
    logger.info(f"AI: {ai_result}")

    # Update pipeline_runs
    try:
        db = await _adb(url, key)
        await db.table("pipeline_runs").update(
            {"stage": "preview", "scored_count": scoring_result["scored"]}
        ).eq("dataset_id", dataset_id).execute()
    except Exception:
        pass

    # ── Stage 2: Preview Generation ─────────────────────────
    preview_result = await run_preview_stage(creds)
    logger.info(f"Preview: {preview_result}")

    # Update pipeline_runs
    try:
        db = await _adb(url, key)
        await db.table("pipeline_runs").update(
            {"stage": "outbound", "preview_count": preview_result["ready"]}
        ).eq("dataset_id", dataset_id).execute()
    except Exception:
        pass

    # ── Stage 3: Outbound ───────────────────────────────────
    outbound_result = await run_outbound_stage(creds)
    logger.info(f"Outbound: {outbound_result}")

    # ── Final update ────────────────────────────────────────
    try:
        db = await _adb(url, key)
        await db.table("pipeline_runs").update({
            "stage": "complete",
            "status": "done",
            "sent_count": outbound_result["sent"],
            "failed_count": (
                ai_result["failed"] +
                preview_result["failed"] +
                outbound_result["failed"]
            ),
            "completed_at": datetime.now().isoformat(),
        }).eq("dataset_id", dataset_id).execute()
    except Exception:
        pass

    logger.info("✅ Pipeline complete")
```

### Resumability Design

Each stage reads leads by **status**, not by run ID. This means:
- If the server restarts during AI stage → re-trigger → scoring stage sees no `'new'` leads (already scored), AI stage picks up `'scored'` leads that still have no message
- If restart during outbound → re-trigger → outbound picks up remaining `'ready_to_send'` leads
- Leads that already reached `'sent'` are never re-processed

---

# PART 3 — FastAPI Endpoints

## 3.1 New Request Models

Add these to `server.py`:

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

## 3.2 Endpoint: `POST /api/pipeline/start`

```python
@app.post("/api/pipeline/start")
async def api_pipeline_start(req: PipelineStartRequest):
    creds = req.variables

    if req.skipScrape:
        # ── Skip-scrape mode: reuse existing leads ────────────
        fake_run_id = f"skip-{int(time.time() * 1000)}"

        url, key = _creds_to_url_key(creds)
        db = await _adb(url, key)

        # Insert pipeline_runs row
        await db.table("pipeline_runs").insert({
            "apify_run_id": fake_run_id,
            "dataset_id": fake_run_id,
            "location": req.location,
            "business_type": req.businessType,
            "stage": "ai",
            "status": "running",
        }).execute()

        # Reset 'scored' leads back to 'new' for this business type
        await db.table("leads").update(
            {"status": "new"}
        ).eq("status", "scored").ilike(
            "business_type", f"%{req.businessType}%"
        ).execute()

        # Fire and forget — run pipeline in background
        asyncio.create_task(
            run_full_pipeline(creds, fake_run_id, skip_scrape=True)
        )

        return {"success": True, "runId": fake_run_id, "skipScrape": True}

    else:
        # ── Normal mode: start Apify scraper ──────────────────
        # Build webhook URL pointing to THIS backend
        webhook_url = f"https://<RENDER_URL>/api/pipeline/webhook/apify"
        # OR read from env: os.getenv("PIPELINE_WEBHOOK_URL", "...")

        result = await start_apify_run(
            creds, req.location, req.businessType, webhook_url
        )

        url, key = _creds_to_url_key(creds)
        db = await _adb(url, key)
        await db.table("pipeline_runs").insert({
            "apify_run_id": result["id"],
            "dataset_id": result["defaultDatasetId"],
            "location": req.location,
            "business_type": req.businessType,
            "stage": "scraping",
            "status": "running",
        }).execute()

        return {
            "success": True,
            "runId": result["id"],
            "datasetId": result["defaultDatasetId"],
        }
```

## 3.3 Endpoint: `POST /api/pipeline/check`

```python
@app.post("/api/pipeline/check")
async def api_pipeline_check(req: PipelineCheckRequest):
    creds = req.variables
    result = await check_existing_leads(
        creds,
        req.location.strip().lower(),
        req.businessType.strip().lower()
    )
    return result
```

## 3.4 Endpoint: `POST /api/pipeline/webhook/apify`

```python
@app.post("/api/pipeline/webhook/apify")
async def api_pipeline_webhook_apify(req: PipelineWebhookPayload):
    creds = req.variables

    # Update pipeline_runs
    url, key = _creds_to_url_key(creds)
    db = await _adb(url, key)
    await db.table("pipeline_runs").update({
        "stage": "processing_webhook",
        "status": "running" if req.status == "SUCCEEDED" else "failed"
    }).eq("dataset_id", req.datasetId).execute()

    if req.status != "SUCCEEDED":
        return {"received": True, "status": "run_failed"}

    # Fetch and save leads from Apify dataset
    leads_count = await fetch_and_save_leads(
        creds, req.datasetId, req.businessType
    )

    # Update pipeline_runs
    await db.table("pipeline_runs").update({
        "stage": "ai", "scraped_count": leads_count
    }).eq("dataset_id", req.datasetId).execute()

    # Run full pipeline in background
    asyncio.create_task(
        run_full_pipeline(creds, req.datasetId)
    )

    return {"received": True, "leads": leads_count}
```

## 3.5 Endpoint: `POST /api/pipeline/status/{run_id}`

```python
@app.post("/api/pipeline/status/{run_id}")
async def api_pipeline_status(run_id: str, req: PipelineStatusRequest):
    creds = req.variables
    url, key = _creds_to_url_key(creds)
    db = await _adb(url, key)

    # Try matching by apify_run_id first, then dataset_id
    result = await db.table("pipeline_runs").select("*").or_(
        f"apify_run_id.eq.{run_id},dataset_id.eq.{run_id}"
    ).maybe_single().execute()

    if not result or not result.data:
        return {"error": "Pipeline run not found"}, 404

    run = result.data
    return {
        "stage": run.get("stage"),
        "status": run.get("status"),
        "scraped_count": run.get("scraped_count", 0),
        "scored_count": run.get("scored_count", 0),
        "preview_count": run.get("preview_count", 0),
        "sent_count": run.get("sent_count", 0),
        "failed_count": run.get("failed_count", 0),
        "created_at": run.get("created_at"),
        "completed_at": run.get("completed_at"),
    }
```

## 3.6 API Contract Summary

| Method | Path | Request Body | Response |
|--------|------|-------------|----------|
| `POST` | `/api/pipeline/start` | `{location, businessType, skipScrape?, variables}` | `{success, runId, datasetId?, skipScrape?}` |
| `POST` | `/api/pipeline/check` | `{location, businessType, variables}` | `{exists, count}` |
| `POST` | `/api/pipeline/webhook/apify` | `{runId, datasetId, status, businessType, location, variables}` | `{received, leads?}` |
| `POST` | `/api/pipeline/status/{run_id}` | `{variables}` | `{stage, status, scraped_count, scored_count, preview_count, sent_count, failed_count, ...}` |

---

# PART 4 — Frontend Changes

## 4.1 Next.js Proxy Configuration

Update `frontend/next.config.ts` to add a pipeline proxy:

```typescript
import type { NextConfig } from 'next';

const rawUrl = process.env.NEXT_PUBLIC_VOICE_BACKEND_URL || 'http://localhost:8000';
const VOICE_BACKEND_URL = rawUrl.replace(/\/$/, '');

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        // Existing: voice API proxy
        source: '/voice-api/:path*',
        destination: `${VOICE_BACKEND_URL}/api/:path*`,
      },
      {
        // NEW: pipeline API proxy
        source: '/pipeline-api/:path*',
        destination: `${VOICE_BACKEND_URL}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
```

## 4.2 Pipeline Page Updates

Update `frontend/src/app/pipeline/page.tsx`:

### Change 1: API URL in `executePipeline()`

```typescript
// BEFORE:
const response = await fetch('/api/pipeline/start', {

// AFTER:
const response = await fetch('/pipeline-api/pipeline/start', {
```

### Change 2: API URL in `handleSubmit()`

```typescript
// BEFORE:
const checkRes = await fetch('/api/pipeline/check', {

// AFTER:
const checkRes = await fetch('/pipeline-api/pipeline/check', {
```

### Change 3: Add request body `variables` field

The backend expects `variables` (credentials dict). The existing code already builds this from `loadSettings()` and sends it. No change needed here — the `variables` field is already in the request body.

### Change 4: Poll progress via backend status endpoint

In the `pollProgress` function, replace the direct Supabase query for `pipeline_runs` with a call to the backend status endpoint:

```typescript
// BEFORE (inside pollProgress):
if (runId) {
  const { data: pipelineRun } = await supabase
    .from('pipeline_runs')
    .select('stage, status')
    .eq('apify_run_id', runId)
    .single();
  // ...
}

// AFTER:
if (runId) {
  const settings = loadSettings();
  const variables = settings.reduce((acc, curr) => {
    if (curr.value && /^[A-Z_][A-Z0-9_]*$/.test(curr.key)) {
      acc[curr.key] = curr.value;
    }
    return acc;
  }, {} as Record<string, string>);

  const statusRes = await fetch(`/pipeline-api/pipeline/status/${runId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ variables }),
  });
  const pipelineRun = await statusRes.json();
  // ... rest of stage mapping logic stays the same
}
```

The lead status counts (new/scored/ready_to_send/sent/failed) can still be polled directly from Supabase since that's efficient and doesn't involve the pipeline API.

---

# PART 5 — Cleanup (Files to Delete)

After the migration is working and verified, delete these files and directories from the frontend:

### API Routes (Vercel serverless functions)

```
DELETE: frontend/src/app/api/pipeline/route.ts
DELETE: frontend/src/app/api/pipeline/start/route.ts
DELETE: frontend/src/app/api/pipeline/process/route.ts
DELETE: frontend/src/app/api/pipeline/check/route.ts
DELETE: frontend/src/app/api/webhooks/apify/route.ts
```

After deletion, also remove the empty directories:
```
DELETE: frontend/src/app/api/pipeline/start/
DELETE: frontend/src/app/api/pipeline/process/
DELETE: frontend/src/app/api/pipeline/check/
DELETE: frontend/src/app/api/pipeline/
DELETE: frontend/src/app/api/webhooks/apify/
DELETE: frontend/src/app/api/webhooks/
```

### TypeScript Pipeline Modules

```
DELETE: frontend/src/scraper/          (entire directory — client.ts, index.ts, cli.ts, types.ts, agent.md)
DELETE: frontend/src/ai/              (entire directory — client.ts, index.ts, prompts.ts, scorer.ts, types.ts, agent.md)
DELETE: frontend/src/preview/         (entire directory — index.ts, deployer.ts, templates.ts, agent.md)
DELETE: frontend/src/outbound/        (entire directory — index.ts, types.ts, agent.md)
DELETE: frontend/src/pipeline/        (entire directory — index.ts, agent.md)
```

### Safety Check Before Deletion

Run this grep to make sure no remaining frontend code imports from the deleted modules:

```powershell
cd d:\clienthunter-pro\frontend
pnpm exec grep -r "from '@/scraper" src/app/ src/components/ src/hooks/ src/lib/ src/dashboard/ src/types/ src/utils/ src/settings/
pnpm exec grep -r "from '@/ai" src/app/ src/components/ src/hooks/ src/lib/ src/dashboard/ src/types/ src/utils/ src/settings/
pnpm exec grep -r "from '@/preview" src/app/ src/components/ src/hooks/ src/lib/ src/dashboard/ src/types/ src/utils/ src/settings/
pnpm exec grep -r "from '@/outbound" src/app/ src/components/ src/hooks/ src/lib/ src/dashboard/ src/types/ src/utils/ src/settings/
pnpm exec grep -r "from '@/pipeline" src/app/ src/components/ src/hooks/ src/lib/ src/dashboard/ src/types/ src/utils/ src/settings/
```

If any imports are found outside the deleted modules, update those files first.

**IMPORTANT**: Do NOT delete `frontend/src/types/lead.ts` — it is shared by the dashboard and other components.

---

# PART 6 — Deployment & Verification

## 6.1 Render Backend Configuration

### Environment Variable (Render Dashboard)

Add one new env var to your Render service:

```env
# URL where Apify webhooks should POST to
# This is YOUR Render service's public URL
PIPELINE_WEBHOOK_URL=https://your-app-name.onrender.com/api/pipeline/webhook/apify
```

### No New Dependencies

All required Python packages are already in `requirements.txt`:
- `aiohttp` — for HTTP calls to Apify, OpenRouter, Mailgun, WhatsApp, Vercel APIs
- `httpx` — alternative HTTP client (already installed)
- `supabase` — Supabase client
- `fastapi` — web framework

## 6.2 Vercel Frontend Configuration

No new env vars needed. The existing `NEXT_PUBLIC_VOICE_BACKEND_URL` is reused by the new `/pipeline-api/` proxy.

## 6.3 Verification Steps

### Step 1: Build Check

```powershell
# Frontend builds without import errors from deleted modules
cd d:\clienthunter-pro\frontend
pnpm run build

# Backend starts without errors
cd d:\clienthunter-pro\Backend\LIvekitAIVoice
python -c "from server import app; print('Server imports OK')"
```

### Step 2: Endpoint Smoke Test

```powershell
# Check existing leads (should work with empty credentials for testing)
curl -X POST http://localhost:8000/api/pipeline/check `
  -H "Content-Type: application/json" `
  -d '{"location":"Hyderabad","businessType":"interior designer","variables":{"SUPABASE_URL":"...","SUPABASE_SERVICE_KEY":"..."}}'

# Start pipeline (skip-scrape mode, processes existing leads)
curl -X POST http://localhost:8000/api/pipeline/start `
  -H "Content-Type: application/json" `
  -d '{"location":"Hyderabad","businessType":"interior designer","skipScrape":true,"variables":{...}}'

# Check status
curl -X POST http://localhost:8000/api/pipeline/status/skip-1234567890 `
  -H "Content-Type: application/json" `
  -d '{"variables":{...}}'
```

### Step 3: Frontend Integration Test

1. Open `http://localhost:3000/pipeline`
2. Enter location and business type
3. Click "Execute Pipeline"
4. Verify progress bar and stage transitions work
5. Check leads in Supabase have correct statuses

### Step 4: Verify Old Routes Are Gone

```powershell
# These should return 404 (Next.js page not found)
curl -X POST http://localhost:3000/api/pipeline/start -H "Content-Type: application/json" -d '{}'
curl -X POST http://localhost:3000/api/webhooks/apify -H "Content-Type: application/json" -d '{}'
```

## 6.4 Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| `Pipeline API error (502)` | Backend not running | Start uvicorn: `uvicorn server:app --port 8000` |
| `fetch failed` on pipeline page | Proxy not configured | Verify `/pipeline-api/` rewrite in `next.config.ts`; restart dev server |
| Apify webhook never arrives | Wrong webhook URL | Check `PIPELINE_WEBHOOK_URL` env var matches your Render URL |
| Apify webhook arrives but leads not saved | Render cold start timeout | Render Free tier may need a few seconds to wake up; Apify should retry |
| AI stage produces no messages | Missing `OPENROUTER_API_KEY` | Check credentials are sent in `variables` from frontend |
| Preview stage fails | Missing `VERCEL_TOKEN` or `VERCEL_PROJECT_ID` | Check credentials in Settings page |
| Outbound sends nothing | Missing `MAILGUN_API_KEY` and `WHATSAPP_TOKEN` | Configure at least one outbound channel in Settings |
| Pipeline stuck at "running" | Server crashed mid-pipeline | Re-trigger same pipeline; it resumes from current lead statuses |
| `Import error: cannot import from '@/ai/'` | Old imports not cleaned up | Run the safety grep from Part 5; fix remaining imports |

## 6.5 Data Flow Summary (Post-Migration)

```
┌─────────────────────────────────────────────────────────────────┐
│                    PIPELINE DATA FLOW                            │
│                                                                  │
│  1. User clicks "Execute Pipeline" on frontend                   │
│     → POST /pipeline-api/pipeline/start                          │
│     → Backend starts Apify run + returns runId                   │
│                                                                  │
│  2. Frontend polls /pipeline-api/pipeline/status/{runId}         │
│     → Shows progress bar (scraping → ai → preview → outbound)   │
│                                                                  │
│  3. Apify finishes scraping                                      │
│     → Apify POSTs to /api/pipeline/webhook/apify on backend     │
│     → Backend fetches dataset, upserts leads to Supabase         │
│     → Backend starts asyncio.create_task(run_full_pipeline)      │
│                                                                  │
│  4. Pipeline runs IN BACKEND (no timeout!):                      │
│     a. Programmatic Scoring: new → scored (or deleted)           │
│     b. AI Messages: scored → scored + message                    │
│     c. Preview Deploy: scored + message → ready_to_send          │
│     d. Outbound: ready_to_send → sent (or failed)               │
│                                                                  │
│  5. Pipeline updates pipeline_runs table at each stage           │
│     → Frontend sees "COMPLETE" on next poll                      │
└─────────────────────────────────────────────────────────────────┘
```

## 6.6 File Manifest

### New Files to Create (Backend)

| # | File Path | Purpose |
|---|-----------|---------|
| 1 | `Backend/LIvekitAIVoice/pipeline_scraper.py` | Apify trigger + dataset fetch + lead upsert |
| 2 | `Backend/LIvekitAIVoice/pipeline_scorer.py` | Programmatic scoring (0-100, threshold 60) |
| 3 | `Backend/LIvekitAIVoice/pipeline_ai.py` | OpenRouter AI message generation |
| 4 | `Backend/LIvekitAIVoice/pipeline_preview.py` | Template lookup + fill + Vercel deploy |
| 5 | `Backend/LIvekitAIVoice/pipeline_outbound.py` | Email (Mailgun) + WhatsApp (Meta) sending |
| 6 | `Backend/LIvekitAIVoice/pipeline_orchestrator.py` | Sequencer that runs all stages |

### Files to Modify

| # | File Path | Change |
|---|-----------|--------|
| 1 | `Backend/LIvekitAIVoice/server.py` | Add 4 new pipeline endpoints + request models |
| 2 | `frontend/next.config.ts` | Add `/pipeline-api/` rewrite rule |
| 3 | `frontend/src/app/pipeline/page.tsx` | Update API URLs from `/api/pipeline/*` to `/pipeline-api/pipeline/*` |
| 4 | `frontend/src/settings/database-schema.ts` | Add `templates` table to schema SQL |

### Files to Delete

| # | File/Directory | Reason |
|---|---------------|--------|
| 1 | `frontend/src/app/api/pipeline/` | Replaced by backend endpoints |
| 2 | `frontend/src/app/api/webhooks/` | Replaced by backend webhook endpoint |
| 3 | `frontend/src/scraper/` | Replaced by `pipeline_scraper.py` |
| 4 | `frontend/src/ai/` | Replaced by `pipeline_scorer.py` + `pipeline_ai.py` |
| 5 | `frontend/src/preview/` | Replaced by `pipeline_preview.py` |
| 6 | `frontend/src/outbound/` | Replaced by `pipeline_outbound.py` |
| 7 | `frontend/src/pipeline/` | Replaced by `pipeline_orchestrator.py` |

---

> **Implementation Order**: Start with files 1-6 (Python modules), then modify `server.py` (add endpoints), then update frontend (proxy + page), verify everything works, then finally delete old code.
