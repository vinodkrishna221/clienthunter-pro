# Build Plan: Pipeline Migration — PART 2 (Python Pipeline Modules)

> **Generated**: 2026-05-25 | **Total Tasks**: 6 | **Estimated Effort**: 1 easy + 3 medium + 2 hard

## 📋 Overview

This build plan covers **PART 2** of the Vercel → Python Backend pipeline migration. The goal is to create 6 new Python modules inside `Backend/LIvekitAIVoice/` that replicate all the TypeScript pipeline logic currently running as Vercel serverless functions. These modules handle: Apify scraping, lead scoring, AI message generation, preview deployment, outbound email/WhatsApp, and pipeline orchestration.

All modules follow the existing backend patterns:
- Async functions using `aiohttp` for HTTP calls
- Supabase access via `db.py` helpers (`_adb()`, `_creds_to_url_key()`)
- Credentials passed as a `dict` per-request (SaaS pattern)

**Reference**: [instructions_pipeline_migration.md](file:///d:/clienthunter-pro/docs/instructions_pipeline_migration.md) — Part 2: Python Pipeline Modules (lines 171–697)

**Prerequisite**: [PIPELINE_MIGRATION_PROMPTS.md](file:///d:/clienthunter-pro/docs/PIPELINE_MIGRATION_PROMPTS.md) — PART 1 (Database Changes) must be completed first

## 🗺️ Run Order

Execute tasks in this exact order. Tasks on the same line can be done in parallel.

```
Phase 1 — Independent Modules (no inter-module dependencies)
  Step 1: TASK-PM-03, TASK-PM-04, TASK-PM-05  ← all can be done in parallel
  Step 2: TASK-PM-06                           ← needs templates table from PART 1
  Step 3: TASK-PM-07                           ← independent, but logically after preview

Phase 2 — Orchestrator (depends on ALL modules above)
  Step 4: TASK-PM-08                           ← imports from all 5 modules
```

## 📊 Task Summary

| ID | Task | Area | Difficulty | Depends On |
|----|------|------|------------|------------|
| TASK-PM-03 | `pipeline_scraper.py` — Apify Integration | `BACKEND` | `HARD` | TASK-PM-01 (DB) |
| TASK-PM-04 | `pipeline_scorer.py` — Programmatic Scoring | `BACKEND` | `EASY` | TASK-PM-01 (DB) |
| TASK-PM-05 | `pipeline_ai.py` — AI Message Generation | `BACKEND` | `MEDIUM` | TASK-PM-01 (DB) |
| TASK-PM-06 | `pipeline_preview.py` — Preview Generation & Deployment | `BACKEND` | `MEDIUM` | TASK-PM-01 (DB) |
| TASK-PM-07 | `pipeline_outbound.py` — Email & WhatsApp Sending | `BACKEND` | `MEDIUM` | TASK-PM-01 (DB) |
| TASK-PM-08 | `pipeline_orchestrator.py` — Pipeline Coordinator | `BACKEND` | `HARD` | TASK-PM-03 through TASK-PM-07 |

---

## TASK-PM-03: `pipeline_scraper.py` — Apify Integration

| | |
|---|---|
| **Area** | `BACKEND` |
| **Difficulty** | `HARD` |
| **Depends On** | TASK-PM-01 (templates table must exist) |
| **Status** | ⬜ Not Started |

### Recommended Skills

| Skill | Reason |
|-------|--------|
| **`apify-ultimate-scraper`** | Apify actor API interaction patterns, dataset fetching, and webhook configuration |
| **`apify-lead-generation`** | Lead data extraction and mapping from Apify Google Maps scraper results |
| **`apify-actor-development`** | Understanding Apify actor run lifecycle, webhook payload templates, and base64 encoding |
| **`async-python-patterns`** | Async HTTP calls with `aiohttp`, batch processing, and error handling |
| **`backend-architect`** | Module structure following existing FastAPI backend patterns |
| **`api-patterns`** | REST API integration with external services (Apify API v2) |

> **Additional skills that may help:**
> - **`error-handling-patterns`** — Retry logic and graceful failure handling for external API calls
> - **`data-engineering-data-pipeline`** — ETL patterns: fetch from API, transform/filter, upsert to database in batches
> - **`database-design`** — Supabase upsert with `onConflict` deduplication

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 frontend + FastAPI (Python) backend + Supabase (PostgreSQL) + LiveKit
- **Backend root**: `d:\clienthunter-pro\Backend\LIvekitAIVoice`
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` (Part 2, section 2.1) before starting

## Previous Work

**PART 1 is complete.** The `templates` table exists in Supabase and `database-schema.ts` has been updated.

**What already exists in the backend:**
- `db.py` — Supabase helpers: `_adb(url, key)` returns async Supabase client, `_creds_to_url_key(creds)` extracts URL+key from credentials dict
- `server.py` — FastAPI app with 21+ voice endpoints (your new module will NOT modify this file)
- `config.py` — Configuration helpers
- All modules use `aiohttp` for async HTTP calls
- Credentials are passed as a `dict` containing keys like `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `APIFY_API_TOKEN`, etc.

**What this module replaces (TypeScript files that will be deleted later):**
- `frontend/src/scraper/client.ts` — `fetchLeads()` function
- `frontend/src/scraper/index.ts` — `runScrape()` function
- `frontend/src/app/api/pipeline/start/route.ts` — Apify trigger API route
- `frontend/src/app/api/webhooks/apify/route.ts` — Apify webhook handler

## Your Task

Create `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_scraper.py` — a Python module that integrates with Apify to scrape Google Maps for leads and upsert them into Supabase.

### Function 1: `start_apify_run(creds, location, business_type, webhook_url) → dict`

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

- Webhook payload template (sent as base64-encoded JSON array in `webhooks` query param):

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

- Returns: `{"id": "<run_id>", "defaultDatasetId": "<dataset_id>"}`

### Function 2: `fetch_and_save_leads(creds, dataset_id, business_type) → int`

Fetches dataset items from Apify and upserts to Supabase.

- API: `GET https://api.apify.com/v2/datasets/{dataset_id}/items?token={APIFY_API_TOKEN}`
- **Filtering**: Skip items where `title` or `address` is missing, `permanentlyClosed` is True, or `businessStatus` is `PERMANENTLY_CLOSED`
- **Field mapping** (Apify → Supabase `leads` table):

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

### Function 3: `check_existing_leads(creds, location, business_type) → dict`

- Supabase query: `SELECT count(*) FROM leads WHERE address ILIKE '%{location}%' AND business_type ILIKE '%{business_type}%'`
- Returns: `{"exists": bool, "count": int}`

### Coding Conventions

Read `d:\clienthunter-pro\Backend\LIvekitAIVoice\db.py` to understand the existing helper patterns. Follow these:
- Import `aiohttp` for HTTP calls
- Import `_adb`, `_creds_to_url_key` from `db` for Supabase access
- Use `logging.getLogger(__name__)` for logging
- All functions are `async`
- Use `json.dumps()` and `base64.urlsafe_b64encode()` for webhook config encoding
- Handle API errors with try/except and log them

## Detailed TODO

- [ ] Step 1: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` Part 2, section 2.1
- [ ] Step 2: Read `d:\clienthunter-pro\Backend\LIvekitAIVoice\db.py` to understand `_adb()` and `_creds_to_url_key()` helpers
- [ ] Step 3: Read `d:\clienthunter-pro\frontend\src\scraper\client.ts` to understand the existing TypeScript implementation being ported
- [ ] Step 4: Read `d:\clienthunter-pro\frontend\src\scraper\index.ts` to understand the scrape flow
- [ ] Step 5: Create `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_scraper.py`
- [ ] Step 6: Implement `start_apify_run()` with webhook config encoding
- [ ] Step 7: Implement `fetch_and_save_leads()` with field mapping and batch upsert
- [ ] Step 8: Implement `check_existing_leads()` with ILIKE queries
- [ ] Step 9: Verify the file imports correctly: `cd d:\clienthunter-pro\Backend\LIvekitAIVoice; python -c "from pipeline_scraper import start_apify_run, fetch_and_save_leads, check_existing_leads; print('OK')"`

## Files to Read First

- `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` — Part 2, section 2.1 (lines 178–278)
- `d:\clienthunter-pro\Backend\LIvekitAIVoice\db.py` — Supabase helper patterns (`_adb`, `_creds_to_url_key`)
- `d:\clienthunter-pro\Backend\LIvekitAIVoice\server.py` — Existing backend patterns (imports, logging, error handling)
- `d:\clienthunter-pro\frontend\src\scraper\client.ts` — TypeScript implementation being ported
- `d:\clienthunter-pro\frontend\src\scraper\index.ts` — Scrape orchestration flow

## Files to Create

- `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_scraper.py` — Apify integration module

## Success Criteria

- [ ] File exists at `Backend/LIvekitAIVoice/pipeline_scraper.py`
- [ ] Exports 3 async functions: `start_apify_run`, `fetch_and_save_leads`, `check_existing_leads`
- [ ] `start_apify_run` correctly base64-encodes the webhook config with proper payload templates
- [ ] `fetch_and_save_leads` maps all 20+ Apify fields to the correct `leads` table columns
- [ ] Batch upsert uses batches of 100 with `onConflict: 'name,address'`
- [ ] Filtering correctly excludes items with missing title/address, permanently closed, or PERMANENTLY_CLOSED status
- [ ] `check_existing_leads` uses ILIKE for case-insensitive location/business_type matching
- [ ] Import check passes: `python -c "from pipeline_scraper import start_apify_run, fetch_and_save_leads, check_existing_leads"`
- [ ] Uses `aiohttp` for all HTTP calls (not `requests` or `httpx`)
- [ ] Follows the existing `db.py` helper patterns

## Rules

- Read `/docs` folder for specifications before implementing
- Use `;` to chain PowerShell commands (not `&&`)
- Do NOT modify `server.py`, `db.py`, or any existing backend files
- Do NOT create API endpoints — only the module with exported functions
- Follow the existing backend code style (check imports and logging in `server.py`)
- All functions must be `async`
- Use `aiohttp.ClientSession()` for HTTP calls
````

---

## TASK-PM-04: `pipeline_scorer.py` — Programmatic Scoring

| | |
|---|---|
| **Area** | `BACKEND` |
| **Difficulty** | `EASY` |
| **Depends On** | TASK-PM-01 (DB) |
| **Status** | ⬜ Not Started |

### Recommended Skills

| Skill | Reason |
|-------|--------|
| **`backend-dev-guidelines`** | Following backend development patterns and conventions |
| **`async-python-patterns`** | Async Supabase queries and batch processing |
| **`data-scientist`** | Understanding and implementing the weighted scoring algorithm |
| **`clean-code`** | The scoring function must be an exact port with clear documentation |

> **Additional skills that may help:**
> - **`code-refactoring-refactor-clean`** — Ensuring the scoring algorithm is clean and well-documented
> - **`database-optimizer`** — Efficient batch UPDATE/DELETE operations on Supabase

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 frontend + FastAPI (Python) backend + Supabase (PostgreSQL)
- **Backend root**: `d:\clienthunter-pro\Backend\LIvekitAIVoice`
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` (Part 2, section 2.2) before starting

## Previous Work

**PART 1 is complete.** Database tables and schema are ready.

**What already exists in the backend:**
- `db.py` — Supabase helpers: `_adb(url, key)` returns async Supabase client, `_creds_to_url_key(creds)` extracts credentials
- All modules use the SaaS credential pattern: `creds` dict passed per-request

**What this module replaces:**
- `frontend/src/ai/scorer.ts` — Lead scoring algorithm

## Your Task

Create `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_scorer.py` — a Python module that scores leads using a weighted algorithm and filters out low-quality leads.

### Function 1: `calculate_local_score(lead: dict) → int`

This is a **synchronous** function (no API calls). Port the scoring algorithm EXACTLY from the spec:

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

**Do NOT change the algorithm.** Port it exactly as shown. The threshold and weights are tuned for this business domain.

### Function 2: `run_programmatic_scoring(creds) → dict` (async)

- Fetch all leads from Supabase with `status='new'` and `permanently_closed=false`
- For each lead:
  - Calculate score using `calculate_local_score()`
  - If score < 60: **DELETE** the lead from Supabase
  - If score >= 60: **UPDATE** the lead with `score=<score>`, `status='scored'`, `processed_at=now()`
- Track counts: `scored`, `deleted`, `failed`
- Returns: `{"scored": int, "deleted": int, "failed": int}`

### Coding Conventions

- Import `_adb`, `_creds_to_url_key` from `db`
- Use `logging.getLogger(__name__)` for logging
- `calculate_local_score` is synchronous (no `async`)
- `run_programmatic_scoring` is `async`
- Use `datetime.now().isoformat()` for `processed_at` timestamps

## Detailed TODO

- [ ] Step 1: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` Part 2, section 2.2
- [ ] Step 2: Read `d:\clienthunter-pro\frontend\src\ai\scorer.ts` to verify the TypeScript version matches the spec
- [ ] Step 3: Read `d:\clienthunter-pro\Backend\LIvekitAIVoice\db.py` for helper patterns
- [ ] Step 4: Create `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_scorer.py`
- [ ] Step 5: Implement `calculate_local_score()` — exact port from spec
- [ ] Step 6: Implement `run_programmatic_scoring()` — fetch, score, delete/update
- [ ] Step 7: Verify import: `cd d:\clienthunter-pro\Backend\LIvekitAIVoice; python -c "from pipeline_scorer import calculate_local_score, run_programmatic_scoring; print('OK')"`

## Files to Read First

- `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` — Part 2, section 2.2 (lines 280–353)
- `d:\clienthunter-pro\frontend\src\ai\scorer.ts` — TypeScript version being ported
- `d:\clienthunter-pro\Backend\LIvekitAIVoice\db.py` — Supabase helper patterns

## Files to Create

- `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_scorer.py` — Scoring module

## Success Criteria

- [ ] File exists at `Backend/LIvekitAIVoice/pipeline_scorer.py`
- [ ] `SCORE_THRESHOLD = 60` is defined as a module-level constant
- [ ] `calculate_local_score` is a synchronous function that returns 0–100
- [ ] All 7 scoring weights match the spec exactly: +30 (no website), +20 (contactable), +15/+7 (reviews), +10 (rating), +10 (social), +10 (unclaimed), +5 (price)
- [ ] `is_claimed is False` check uses identity comparison (not truthiness)
- [ ] `run_programmatic_scoring` fetches leads with `status='new'` AND `permanently_closed=false`
- [ ] Leads scoring below 60 are DELETED, leads scoring 60+ are UPDATED
- [ ] Returns correct counts dict: `{"scored": int, "deleted": int, "failed": int}`
- [ ] Import check passes: `python -c "from pipeline_scorer import calculate_local_score, run_programmatic_scoring"`

## Rules

- Read `/docs` folder for specifications before implementing
- Use `;` to chain PowerShell commands (not `&&`)
- Do NOT modify any existing backend files
- Do NOT change the scoring algorithm — port it EXACTLY
- The `SCORE_THRESHOLD` must be 60 (not configurable from creds in this module)
````

---

## TASK-PM-05: `pipeline_ai.py` — AI Message Generation

| | |
|---|---|
| **Area** | `BACKEND` |
| **Difficulty** | `MEDIUM` |
| **Depends On** | TASK-PM-01 (DB) |
| **Status** | ⬜ Not Started |

### Recommended Skills

| Skill | Reason |
|-------|--------|
| **`ai-engineer`** | LLM API integration, prompt engineering, and response parsing |
| **`ai-engineering-toolkit`** | Building robust AI pipelines with retry logic and rate limiting |
| **`async-python-patterns`** | Async HTTP calls with rate limiting, delays, and retry backoff |
| **`api-patterns`** | OpenRouter API integration (OpenAI-compatible chat completions) |
| **`error-handling-patterns`** | Retry logic with exponential backoff, 429 rate limit handling, 401/403 short-circuit |

> **Additional skills that may help:**
> - **`cold-email`** — Understanding the outreach messaging context (what makes a good cold message)
> - **`copywriting`** — The system prompt generates personalized business outreach copy
> - **`backend-dev-guidelines`** — Following async Python backend patterns

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 frontend + FastAPI (Python) backend + Supabase (PostgreSQL)
- **Backend root**: `d:\clienthunter-pro\Backend\LIvekitAIVoice`
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` (Part 2, section 2.3) before starting

## Previous Work

**PART 1 is complete.** Database tables and schema are ready.

**What this module replaces:**
- `frontend/src/ai/client.ts` — OpenRouter API calls
- `frontend/src/ai/prompts.ts` — System prompt and user prompt builder
- `frontend/src/ai/index.ts` — AI stage orchestration (batch processing with delays)

## Your Task

Create `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_ai.py` — a Python module that generates personalized cold outreach messages for leads using the OpenRouter LLM API.

### Constants

**System Prompt** (port EXACTLY — do NOT modify the wording):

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

### Function 1: `build_user_prompt(lead: dict) → str`

Builds a context-rich prompt for the LLM from lead data. Port EXACTLY:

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

### Function 2: `call_openrouter(creds, lead, retries=2) → str` (async)

Calls the OpenRouter chat completions API.

- API: `POST https://openrouter.ai/api/v1/chat/completions`
- Headers:
  - `Authorization: Bearer {OPENROUTER_API_KEY}`
  - `Content-Type: application/json`
  - `HTTP-Referer: https://clienthunter-pro.local`
  - `X-Title: ClientHunter Pro`
- Body:

```json
{
    "model": "<OPENROUTER_MODEL from creds, or default 'google/learnlm-2.0-flash-experimental'>",
    "messages": [
        {"role": "system", "content": "<SYSTEM_PROMPT>"},
        {"role": "user", "content": "<user_prompt from build_user_prompt>"}
    ],
    "response_format": {"type": "json_object"},
    "max_tokens": 300
}
```

- Parse response: `response["choices"][0]["message"]["content"]` → JSON parse → validate `message` field exists and is ≤100 words
- **Retry logic**: max 2 retries total.
  - On 429 (rate limit): wait `5000 * (attempt + 1)` ms before retry
  - On other errors: wait `1000 * (attempt + 1)` ms before retry
  - On 401/403: throw immediately, NO retry
- Returns: the `message` string

### Function 3: `run_ai_stage(creds) → dict` (async)

- Fetch leads with `status='scored'` AND (`message IS NULL` OR `message = ''`)
- **Prioritize**: sort by no-website first, then has-email, then rating desc, then reviews_count desc
- For each lead:
  - Call `call_openrouter(creds, lead)`
  - On success: UPDATE lead with `message=<result>`, `processed_at=now()` (keep status as `'scored'`)
  - On failure: UPDATE lead with `status='failed'`, `processed_at=now()`
  - **Pace delay**: `AI_REQUEST_DELAY_MS` from creds (default `2000` ms) between requests. Skip delay after last lead.
- Returns: `{"messaged": int, "failed": int}`

### Coding Conventions

- Import `aiohttp` for HTTP calls, `asyncio` for delays
- Import `_adb`, `_creds_to_url_key` from `db`
- Use `logging.getLogger(__name__)`
- `build_user_prompt` is synchronous
- `call_openrouter` and `run_ai_stage` are `async`
- Use `asyncio.sleep(seconds)` for delays (convert ms to seconds)

## Detailed TODO

- [ ] Step 1: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` Part 2, section 2.3
- [ ] Step 2: Read `d:\clienthunter-pro\frontend\src\ai\client.ts` to understand the existing OpenRouter integration
- [ ] Step 3: Read `d:\clienthunter-pro\frontend\src\ai\prompts.ts` to verify prompts match
- [ ] Step 4: Read `d:\clienthunter-pro\frontend\src\ai\index.ts` to understand the batch processing flow
- [ ] Step 5: Read `d:\clienthunter-pro\Backend\LIvekitAIVoice\db.py` for helper patterns
- [ ] Step 6: Create `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_ai.py`
- [ ] Step 7: Implement `SYSTEM_PROMPT` constant and `build_user_prompt()` — exact port
- [ ] Step 8: Implement `call_openrouter()` with retry logic and response validation
- [ ] Step 9: Implement `run_ai_stage()` with prioritized fetching, pacing, and status updates
- [ ] Step 10: Verify import: `cd d:\clienthunter-pro\Backend\LIvekitAIVoice; python -c "from pipeline_ai import call_openrouter, build_user_prompt, run_ai_stage; print('OK')"`

## Files to Read First

- `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` — Part 2, section 2.3 (lines 355–451)
- `d:\clienthunter-pro\frontend\src\ai\client.ts` — OpenRouter API integration being ported
- `d:\clienthunter-pro\frontend\src\ai\prompts.ts` — Prompt templates being ported
- `d:\clienthunter-pro\frontend\src\ai\index.ts` — Batch processing with delays being ported
- `d:\clienthunter-pro\Backend\LIvekitAIVoice\db.py` — Supabase helper patterns

## Files to Create

- `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_ai.py` — AI message generation module

## Success Criteria

- [ ] File exists at `Backend/LIvekitAIVoice/pipeline_ai.py`
- [ ] `SYSTEM_PROMPT` matches the spec EXACTLY (word-for-word)
- [ ] `build_user_prompt()` produces the same output format as the TypeScript version
- [ ] `call_openrouter()` sends correct headers including `HTTP-Referer` and `X-Title`
- [ ] Retry logic: 429 → wait 5s×(attempt+1), other → wait 1s×(attempt+1), 401/403 → immediate throw
- [ ] Response validation: checks `message` field exists and is ≤100 words
- [ ] `run_ai_stage()` fetches leads sorted by no-website first, then email, then rating, then reviews
- [ ] Pace delay of `AI_REQUEST_DELAY_MS` (default 2000ms) between requests
- [ ] Failed leads get `status='failed'`, successful leads keep `status='scored'` with message updated
- [ ] Import check passes

## Rules

- Read `/docs` folder for specifications before implementing
- Use `;` to chain PowerShell commands (not `&&`)
- Do NOT modify any existing backend files
- Do NOT change the SYSTEM_PROMPT — port it EXACTLY
- Default model is `google/learnlm-2.0-flash-experimental` (read from `OPENROUTER_MODEL` in creds)
- All delays must use `asyncio.sleep()`, NOT `time.sleep()`
````

---

## TASK-PM-06: `pipeline_preview.py` — Preview Generation & Deployment

| | |
|---|---|
| **Area** | `BACKEND` |
| **Difficulty** | `MEDIUM` |
| **Depends On** | TASK-PM-01 (templates table must have seed data) |
| **Status** | ⬜ Not Started |

### Recommended Skills

| Skill | Reason |
|-------|--------|
| **`deployment-engineer`** | Vercel Deployment API integration (create deployment, poll readyState) |
| **`async-python-patterns`** | Async polling loops with delays, base64 encoding |
| **`api-patterns`** | Vercel API v13 integration (auth headers, multipart file upload as base64) |
| **`database-design`** | Supabase template lookup using PostgreSQL array queries (`ANY()`) |
| **`backend-dev-guidelines`** | Following existing backend module patterns |

> **Additional skills that may help:**
> - **`error-handling-patterns`** — Graceful failure in Vercel deploy polling (max retries, error states)
> - **`frontend-developer`** — Understanding HTML template placeholder replacement patterns
> - **`appdeploy`** — Deployment workflow patterns (create → poll → ready)

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 frontend + FastAPI (Python) backend + Supabase (PostgreSQL)
- **Backend root**: `d:\clienthunter-pro\Backend\LIvekitAIVoice`
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` (Part 2, section 2.4) before starting

## Previous Work

**PART 1 is complete.** The `templates` table exists in Supabase with 4 seed rows (Default, Home Decor, Interior Designer, Real Estate templates).

**What this module replaces:**
- `frontend/src/preview/index.ts` — Preview generation flow
- `frontend/src/preview/templates.ts` — Template lookup and filling
- `frontend/src/preview/deployer.ts` — Vercel deploy API integration

## Your Task

Create `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_preview.py` — a Python module that looks up HTML templates from Supabase, fills them with lead data, and deploys them to Vercel as static preview sites.

### Function 1: `get_template_for_business_type(creds, business_type) → str` (async)

Template lookup with 3-tier fallback:

1. **Exact match**: `SELECT html_content FROM templates WHERE '{business_type_lower}' = ANY(business_types) LIMIT 1`
2. **Fuzzy match**: Fetch all templates, iterate and check if any `business_types` entry contains the search term or vice versa
3. **Default fallback**: `SELECT html_content FROM templates WHERE is_default = true LIMIT 1`

Returns: HTML content string

### Function 2: `fill_template(html_content, lead) → str`

Synchronous string replacement:

| Placeholder | Value |
|-------------|-------|
| `{{BUSINESS_NAME}}` | `lead["name"]` |
| `{{BUSINESS_TYPE}}` | `lead["business_type"]` or `"Business"` |
| `{{CITY}}` | Last part of `lead["address"]` after last comma, trimmed |
| `{{PHONE}}` | `lead["phone"]` |
| `{{RATING}}` | `f"{lead['rating']}★"` if rating > 0, else `""` |
| `{{REVIEWS_COUNT}}` | `str(lead["reviews_count"])` |
| `{{SOCIAL_PROOF}}` | `"{rating} · {reviews_count} reviews"` joined, non-empty parts only |

### Function 3: `deploy_to_vercel(creds, html, lead_id) → str` (async)

- Credentials needed: `VERCEL_TOKEN`, `VERCEL_PROJECT_ID`, optionally `VERCEL_TEAM_ID`

**Step 1 — Create deployment:**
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

**Step 2 — Poll for READY:**
- API: `GET https://api.vercel.com/v13/deployments/{deployment_id}?teamId={team_id}`
- Max 30 attempts, 2s delay between polls
- Success when `readyState === "READY"` → return `https://{url}`
- Failure when `readyState === "ERROR"` → throw

### Function 4: `run_preview_stage(creds) → dict` (async)

- Read `PREVIEW_SCORE_THRESHOLD` from creds (default: `60`)
- Fetch leads with `status='scored'` AND `score >= threshold` AND (`message IS NOT NULL` AND `message != ''`)
- For each lead:
  - Get template via `get_template_for_business_type()`
  - Fill template via `fill_template()`
  - Deploy via `deploy_to_vercel()`
  - UPDATE lead with `html_template=<filled_html>`, `preview_url=<url>`, `status='ready_to_send'`
  - On failure: log error, continue to next lead
- Returns: `{"ready": int, "failed": int}`

## Detailed TODO

- [ ] Step 1: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` Part 2, section 2.4
- [ ] Step 2: Read `d:\clienthunter-pro\frontend\src\preview\deployer.ts` for Vercel API patterns
- [ ] Step 3: Read `d:\clienthunter-pro\frontend\src\preview\templates.ts` for template lookup logic
- [ ] Step 4: Read `d:\clienthunter-pro\frontend\src\preview\index.ts` for preview stage orchestration
- [ ] Step 5: Read `d:\clienthunter-pro\Backend\LIvekitAIVoice\db.py` for helper patterns
- [ ] Step 6: Create `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_preview.py`
- [ ] Step 7: Implement template lookup with 3-tier fallback (exact → fuzzy → default)
- [ ] Step 8: Implement `fill_template()` with all 7 placeholder replacements
- [ ] Step 9: Implement `deploy_to_vercel()` with create + poll loop (max 30 attempts, 2s delay)
- [ ] Step 10: Implement `run_preview_stage()` with score threshold filtering
- [ ] Step 11: Verify import: `cd d:\clienthunter-pro\Backend\LIvekitAIVoice; python -c "from pipeline_preview import get_template_for_business_type, fill_template, deploy_to_vercel, run_preview_stage; print('OK')"`

## Files to Read First

- `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` — Part 2, section 2.4 (lines 453–525)
- `d:\clienthunter-pro\frontend\src\preview\deployer.ts` — Vercel deploy integration being ported
- `d:\clienthunter-pro\frontend\src\preview\templates.ts` — Template lookup being ported
- `d:\clienthunter-pro\frontend\src\preview\index.ts` — Preview stage flow being ported
- `d:\clienthunter-pro\Backend\LIvekitAIVoice\db.py` — Supabase helper patterns

## Files to Create

- `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_preview.py` — Preview generation module

## Success Criteria

- [ ] File exists at `Backend/LIvekitAIVoice/pipeline_preview.py`
- [ ] Template lookup has 3-tier fallback: exact → fuzzy → default
- [ ] `fill_template()` replaces all 7 placeholders correctly
- [ ] `{{CITY}}` extraction correctly splits on last comma and trims
- [ ] `deploy_to_vercel()` base64-encodes the HTML content
- [ ] Vercel polling: max 30 attempts, 2s delay, handles READY and ERROR states
- [ ] `run_preview_stage()` filters by `score >= threshold` AND has message
- [ ] Failed deployments are logged but don't halt the stage
- [ ] Updated leads get `status='ready_to_send'` with `preview_url` and `html_template`
- [ ] Import check passes

## Rules

- Read `/docs` folder for specifications before implementing
- Use `;` to chain PowerShell commands (not `&&`)
- Do NOT modify any existing backend files
- Use `base64.b64encode()` for Vercel file data encoding
- Use `asyncio.sleep(2)` for polling delays
- Handle `VERCEL_TEAM_ID` being optional (only include in requests if present in creds)
````

---

## TASK-PM-07: `pipeline_outbound.py` — Email & WhatsApp Sending

| | |
|---|---|
| **Area** | `BACKEND` |
| **Difficulty** | `MEDIUM` |
| **Depends On** | TASK-PM-01 (DB) |
| **Status** | ⬜ Not Started |

### Recommended Skills

| Skill | Reason |
|-------|--------|
| **`email-systems`** | Mailgun API integration, email formatting, and deliverability patterns |
| **`async-python-patterns`** | Async HTTP calls with pacing delays between sends |
| **`api-patterns`** | REST API integration with Mailgun and Meta WhatsApp Cloud API |
| **`api-security-best-practices`** | Handling API keys (Mailgun Basic auth, WhatsApp Bearer token) |
| **`backend-dev-guidelines`** | Following async Python backend patterns |

> **Additional skills that may help:**
> - **`cold-email`** — Email outreach best practices and formatting
> - **`error-handling-patterns`** — Fallback logic (email fails → try WhatsApp)
> - **`instagram`** / **`instagram-automation`** — Understanding Meta Cloud API patterns (same platform as WhatsApp)

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 frontend + FastAPI (Python) backend + Supabase (PostgreSQL)
- **Backend root**: `d:\clienthunter-pro\Backend\LIvekitAIVoice`
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` (Part 2, section 2.5) before starting

## Previous Work

**PART 1 is complete.** Database tables and schema are ready.

**What this module replaces:**
- `frontend/src/outbound/index.ts` — Email and WhatsApp outbound sending

## Your Task

Create `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_outbound.py` — a Python module that sends outreach messages via email (Mailgun) and WhatsApp (Meta Cloud API).

### Function 1: `normalise_phone_e164(raw: str) → str`

Synchronous phone number normalization for WhatsApp API:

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

### Function 2: `send_email(creds, lead) → None` (async)

Send via Mailgun API:

- Credentials needed: `MAILGUN_API_KEY`, `MAILGUN_DOMAIN`
- API: `POST https://api.mailgun.net/v3/{MAILGUN_DOMAIN}/messages`
- Auth: `Authorization: Basic {base64("api:" + MAILGUN_API_KEY)}`
- Form data:
  - `from`: `ClientHunter <mailgun@{MAILGUN_DOMAIN}>`
  - `to`: `lead["email"]`
  - `subject`: `Website proposal for {lead["name"]}`
  - `text`: Email body formatted as:

```
{lead["message"]}

[{rating} · {reviews_count} reviews · Location: {address}]

View your website preview: {lead["preview_url"]}
```

### Function 3: `send_whatsapp(creds, lead) → None` (async)

Send via Meta WhatsApp Cloud API:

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

### Function 4: `process_outbound_lead(creds, lead) → str` (async)

- If lead has email: try `send_email()` first
- If email fails or no email: try `send_whatsapp()` (if lead has phone)
- On success: UPDATE lead with `status='sent'`, `sent_date=now()`
- On failure: UPDATE lead with `status='failed'`
- Returns: `"sent"` or `"failed"`

### Function 5: `run_outbound_stage(creds) → dict` (async)

- Fetch leads with `status='ready_to_send'`
- Read `OUTBOUND_DELAY_MS` from creds (default: `30000` ms = 30 seconds)
- For each lead:
  - Call `process_outbound_lead()`
  - Wait `OUTBOUND_DELAY_MS` between sends (skip after last lead)
- Returns: `{"sent": int, "failed": int}`

## Detailed TODO

- [ ] Step 1: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` Part 2, section 2.5
- [ ] Step 2: Read `d:\clienthunter-pro\frontend\src\outbound\index.ts` for the TypeScript version being ported
- [ ] Step 3: Read `d:\clienthunter-pro\Backend\LIvekitAIVoice\db.py` for helper patterns
- [ ] Step 4: Create `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_outbound.py`
- [ ] Step 5: Implement `normalise_phone_e164()` — exact port
- [ ] Step 6: Implement `send_email()` with Mailgun API and Basic auth
- [ ] Step 7: Implement `send_whatsapp()` with Meta Cloud API
- [ ] Step 8: Implement `process_outbound_lead()` with email-first fallback to WhatsApp
- [ ] Step 9: Implement `run_outbound_stage()` with 30s pacing delay
- [ ] Step 10: Verify import: `cd d:\clienthunter-pro\Backend\LIvekitAIVoice; python -c "from pipeline_outbound import normalise_phone_e164, send_email, send_whatsapp, process_outbound_lead, run_outbound_stage; print('OK')"`

## Files to Read First

- `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` — Part 2, section 2.5 (lines 527–607)
- `d:\clienthunter-pro\frontend\src\outbound\index.ts` — TypeScript outbound module being ported
- `d:\clienthunter-pro\Backend\LIvekitAIVoice\db.py` — Supabase helper patterns

## Files to Create

- `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_outbound.py` — Outbound sending module

## Success Criteria

- [ ] File exists at `Backend/LIvekitAIVoice/pipeline_outbound.py`
- [ ] `normalise_phone_e164` handles Indian 10-digit, 12-digit with 91 prefix, and international numbers
- [ ] `send_email` uses Mailgun API with correct Basic auth encoding
- [ ] `send_whatsapp` uses Meta Cloud API v18.0 with correct Bearer token
- [ ] `process_outbound_lead` tries email first, falls back to WhatsApp
- [ ] Successful leads get `status='sent'` and `sent_date=now()`
- [ ] Failed leads get `status='failed'`
- [ ] `run_outbound_stage` applies 30s (default) pacing delay between sends
- [ ] Delay is skipped after the last lead
- [ ] Import check passes
- [ ] Uses `base64.b64encode()` for Mailgun auth header (not plain text)

## Rules

- Read `/docs` folder for specifications before implementing
- Use `;` to chain PowerShell commands (not `&&`)
- Do NOT modify any existing backend files
- Use `aiohttp.ClientSession()` for all HTTP calls
- The 30s delay is the DEFAULT — it reads `OUTBOUND_DELAY_MS` from creds (configurable)
- Use `aiohttp.BasicAuth("api", MAILGUN_API_KEY)` or manual base64 for Mailgun auth
````

---

## TASK-PM-08: `pipeline_orchestrator.py` — Pipeline Coordinator

| | |
|---|---|
| **Area** | `BACKEND` |
| **Difficulty** | `HARD` |
| **Depends On** | TASK-PM-03, TASK-PM-04, TASK-PM-05, TASK-PM-06, TASK-PM-07 |
| **Status** | ⬜ Not Started |

### Recommended Skills

| Skill | Reason |
|-------|--------|
| **`agent-orchestrator`** | Pipeline orchestration patterns — coordinating sequential stages with status tracking |
| **`data-engineering-data-pipeline`** | Multi-stage data pipeline design with resumability and failure handling |
| **`async-python-patterns`** | Async task coordination with `asyncio.create_task()`, sequential stage execution |
| **`backend-architect`** | Designing the central coordinator that imports from 5 modules |
| **`error-handling-patterns`** | Stage-level error isolation (each stage's failure shouldn't crash the pipeline) |

> **Additional skills that may help:**
> - **`deployment-procedures`** — Understanding the full pipeline deployment lifecycle
> - **`distributed-tracing`** — Pipeline stage tracking via `pipeline_runs` table updates
> - **`incident-response-smart-fix`** — Resumability design: how to recover from mid-pipeline server crashes

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 frontend + FastAPI (Python) backend + Supabase (PostgreSQL)
- **Backend root**: `d:\clienthunter-pro\Backend\LIvekitAIVoice`
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` (Part 2, section 2.6) before starting

## Previous Work

**All 5 pipeline modules are complete:**
- `pipeline_scraper.py` — Apify integration (start runs, fetch datasets, upsert leads)
- `pipeline_scorer.py` — Lead scoring (calculate_local_score, run_programmatic_scoring)
- `pipeline_ai.py` — AI message generation (call_openrouter, run_ai_stage)
- `pipeline_preview.py` — Preview deployment (template lookup, fill, Vercel deploy, run_preview_stage)
- `pipeline_outbound.py` — Email/WhatsApp sending (send_email, send_whatsapp, run_outbound_stage)

**What this module replaces:**
- `frontend/src/app/api/pipeline/process/route.ts` — Pipeline processing API route
- `frontend/src/pipeline/index.ts` — Pipeline orchestration logic

## Your Task

Create `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_orchestrator.py` — a Python module that coordinates all pipeline stages sequentially, updates the `pipeline_runs` table at each stage transition, and is designed for resumability.

### Function: `run_full_pipeline(creds, dataset_id, skip_scrape=False) → None` (async)

This is the main orchestration function called via `asyncio.create_task()` from the FastAPI endpoints. It runs all stages sequentially:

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

**This is the key architectural insight.** Each stage reads leads by **status**, not by run ID:
- If the server restarts during AI stage → re-trigger → scoring sees no `'new'` leads (already scored), AI picks up `'scored'` leads that still have no message
- If restart during outbound → re-trigger → outbound picks up remaining `'ready_to_send'` leads
- Leads that already reached `'sent'` are never re-processed

This means `run_full_pipeline` is idempotent for any given dataset — re-running it is always safe.

### Stage-Level Error Isolation

Each `pipeline_runs` update is wrapped in `try/except: pass`. This means:
- If the `pipeline_runs` table doesn't exist yet or the row is missing, the pipeline still runs
- Stage execution failures should NOT crash the whole pipeline — each stage function handles its own errors internally
- The orchestrator only needs to catch truly unexpected errors (e.g., import failures)

### Imports

```python
import logging
from datetime import datetime
from pipeline_scorer import run_programmatic_scoring
from pipeline_ai import run_ai_stage
from pipeline_preview import run_preview_stage
from pipeline_outbound import run_outbound_stage

logger = logging.getLogger(__name__)
```

## Detailed TODO

- [ ] Step 1: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` Part 2, section 2.6
- [ ] Step 2: Verify all 5 pipeline modules exist and their stage functions are importable:
  - `from pipeline_scorer import run_programmatic_scoring`
  - `from pipeline_ai import run_ai_stage`
  - `from pipeline_preview import run_preview_stage`
  - `from pipeline_outbound import run_outbound_stage`
- [ ] Step 3: Read `d:\clienthunter-pro\Backend\LIvekitAIVoice\db.py` for helper patterns
- [ ] Step 4: Create `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_orchestrator.py`
- [ ] Step 5: Implement `run_full_pipeline()` with all stage calls and pipeline_runs updates
- [ ] Step 6: Verify import: `cd d:\clienthunter-pro\Backend\LIvekitAIVoice; python -c "from pipeline_orchestrator import run_full_pipeline; print('OK')"`

## Files to Read First

- `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` — Part 2, section 2.6 (lines 609–697)
- `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_scorer.py` — Scoring module (created in TASK-PM-04)
- `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_ai.py` — AI module (created in TASK-PM-05)
- `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_preview.py` — Preview module (created in TASK-PM-06)
- `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_outbound.py` — Outbound module (created in TASK-PM-07)
- `d:\clienthunter-pro\Backend\LIvekitAIVoice\db.py` — Supabase helper patterns

## Files to Create

- `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_orchestrator.py` — Pipeline coordinator module

## Success Criteria

- [ ] File exists at `Backend/LIvekitAIVoice/pipeline_orchestrator.py`
- [ ] Imports all 4 stage functions from the other pipeline modules
- [ ] `run_full_pipeline` calls stages in correct order: scoring → AI → preview → outbound
- [ ] `pipeline_runs` table is updated at each stage transition: `ai` → `preview` → `outbound` → `complete`
- [ ] Final update includes `status='done'`, `sent_count`, `failed_count`, and `completed_at`
- [ ] `failed_count` aggregates failures from AI + preview + outbound stages
- [ ] All `pipeline_runs` updates are wrapped in `try/except: pass` for isolation
- [ ] Uses `datetime.now().isoformat()` for `completed_at`
- [ ] Import check passes: `python -c "from pipeline_orchestrator import run_full_pipeline"`
- [ ] Logs stage results at INFO level

## Rules

- Read `/docs` folder for specifications before implementing
- Use `;` to chain PowerShell commands (not `&&`)
- Do NOT modify any existing backend files
- Do NOT create API endpoints — that's for a later task (PART 3)
- The orchestrator does NOT call `start_apify_run` or `fetch_and_save_leads` — those are called by the FastAPI endpoints
- Use lazy imports (`from db import ...` inside the function) to avoid circular import issues
````

---

## 🧩 Skills Summary for PART 2

### Primary Skills (Directly Required)

| Skill | Used In | Purpose |
|-------|---------|---------|
| `async-python-patterns` | All tasks | Async/await, aiohttp, asyncio.sleep, async Supabase queries |
| `backend-dev-guidelines` / `backend-architect` | All tasks | Following existing FastAPI backend module patterns |
| `api-patterns` | PM-03, PM-05, PM-06, PM-07 | External REST API integration (Apify, OpenRouter, Vercel, Mailgun, WhatsApp) |
| `error-handling-patterns` | PM-03, PM-05, PM-07, PM-08 | Retry logic, rate limiting, fallback patterns, stage isolation |
| `apify-ultimate-scraper` / `apify-lead-generation` | PM-03 | Apify actor API, dataset fetching, webhook configuration |
| `ai-engineer` / `ai-engineering-toolkit` | PM-05 | LLM API integration, prompt engineering, response validation |
| `deployment-engineer` | PM-06 | Vercel Deployment API (create + poll) |
| `email-systems` | PM-07 | Mailgun API integration |
| `agent-orchestrator` / `data-engineering-data-pipeline` | PM-08 | Multi-stage pipeline coordination with resumability |

### Supporting Skills (Helpful)

| Skill | Used In | Purpose |
|-------|---------|---------|
| `database-design` | PM-03, PM-04, PM-06 | Supabase upsert, batch operations, array queries |
| `data-scientist` | PM-04 | Weighted scoring algorithm implementation |
| `clean-code` | PM-04, PM-05 | Exact algorithm ports with clear documentation |
| `cold-email` / `copywriting` | PM-05, PM-07 | Understanding outreach messaging context |
| `apify-actor-development` | PM-03 | Webhook payload templates and base64 encoding |

### Skills NOT Installed That Would Help

| Skill | Would Help With |
|-------|----------------|
| **Mailgun-specific skill** | Mailgun API v3 authentication patterns, form-data encoding, and email deliverability best practices |
| **WhatsApp Business API skill** | Meta Cloud API specifics for WhatsApp messaging, phone number formatting, and template message requirements |
| **Vercel API skill** | Vercel Deployment API v13 specifics, file encoding, and readyState polling patterns |
| **OpenRouter-specific skill** | OpenRouter API nuances vs. standard OpenAI API, model naming conventions, rate limiting behavior |

---

> [!NOTE]
> **This file covers PART 2 only** (Python Pipeline Modules). Prompts for Parts 3–6 (FastAPI Endpoints, Frontend Changes, Cleanup, and Deployment/Verification) will be created in separate files.
>
> **Prerequisite chain**: PART 1 → PART 2 → PART 3 → PART 4 → PART 5 → PART 6
