# Build Plan: Pipeline Migration — PART 3 (FastAPI Endpoints)

> **Generated**: 2026-05-26 | **Total Tasks**: 1 | **Estimated Effort**: 1 hard

## 📋 Overview

This build plan covers **PART 3** of the Vercel → Python Backend pipeline migration. The goal is to add 4 new FastAPI endpoints and 4 Pydantic request models to the existing `server.py` file. These endpoints wire up the pipeline modules created in PART 2 to the HTTP layer, enabling the frontend to trigger, monitor, and receive webhooks for pipeline runs.

**Reference**: [instructions_pipeline_migration.md](file:///d:/clienthunter-pro/docs/instructions_pipeline_migration.md) — Part 3: FastAPI Endpoints (lines 700–884)

**Prerequisites**:
- [PIPELINE_MIGRATION_PROMPTS.md](file:///d:/clienthunter-pro/docs/PIPELINE_MIGRATION_PROMPTS.md) — PART 1 (Database Changes) ✅
- [PIPELINE_MIGRATION_PROMPTS_PART2.md](file:///d:/clienthunter-pro/docs/PIPELINE_MIGRATION_PROMPTS_PART2.md) — PART 2 (Python Pipeline Modules) ✅

## 🗺️ Run Order

```
Phase 1 — Single Task (all changes go into one file)
  Step 1: TASK-PM-09  (Add Pipeline Endpoints + Models to server.py)
```

## 📊 Task Summary

| ID | Task | Area | Difficulty | Depends On |
|----|------|------|------------|------------|
| TASK-PM-09 | Add Pipeline Endpoints + Request Models to `server.py` | `BACKEND` | `HARD` | TASK-PM-03 through TASK-PM-08 (all pipeline modules) |

---

## TASK-PM-09: Add Pipeline Endpoints + Request Models to `server.py`

| | |
|---|---|
| **Area** | `BACKEND` |
| **Difficulty** | `HARD` |
| **Depends On** | All PART 2 tasks (pipeline modules must exist) |
| **Status** | ⬜ Not Started |

### Recommended Skills

| Skill | Reason |
|-------|--------|
| **`fastapi-pro`** | FastAPI endpoint design, Pydantic models, async route handlers, path parameters |
| **`fastapi-templates`** | FastAPI boilerplate patterns for POST endpoints with request body validation |
| **`api-endpoint-builder`** | Building RESTful API endpoints with correct HTTP methods, status codes, and response shapes |
| **`api-design-principles`** | API contract design — request/response consistency, error handling patterns |
| **`backend-architect`** | Integrating new endpoints into an existing server file without breaking existing routes |
| **`async-python-patterns`** | `asyncio.create_task()` for fire-and-forget background pipeline execution |

> **Additional skills that may help:**
> - **`api-documentation`** / **`api-documenter`** — Documenting the new endpoints for the frontend team
> - **`error-handling-patterns`** — HTTP error responses (404 for missing pipeline runs, proper error JSON)
> - **`code-review-checklist`** — Ensuring the modifications don't break any of the 21+ existing endpoints
> - **`backend-dev-guidelines`** — Following the existing credential handling patterns (`variables` dict, `_creds_to_url_key`)

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 frontend + FastAPI (Python) backend + Supabase (PostgreSQL) + LiveKit
- **Backend root**: `d:\clienthunter-pro\Backend\LIvekitAIVoice`
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` (Part 3 — FastAPI Endpoints, lines 700–884) before starting

## Previous Work

**PART 1 is complete**: The `templates` table exists in Supabase with 4 seed rows. `database-schema.ts` is updated.

**PART 2 is complete**: All 6 Python pipeline modules are created and importable:
- `pipeline_scraper.py` — exports `start_apify_run`, `fetch_and_save_leads`, `check_existing_leads`
- `pipeline_scorer.py` — exports `calculate_local_score`, `run_programmatic_scoring`
- `pipeline_ai.py` — exports `call_openrouter`, `build_user_prompt`, `run_ai_stage`
- `pipeline_preview.py` — exports `get_template_for_business_type`, `fill_template`, `deploy_to_vercel`, `run_preview_stage`
- `pipeline_outbound.py` — exports `normalise_phone_e164`, `send_email`, `send_whatsapp`, `process_outbound_lead`, `run_outbound_stage`
- `pipeline_orchestrator.py` — exports `run_full_pipeline`

**What already exists in `server.py`:**
- 609 lines, 21+ existing endpoints (calls, stats, appointments, prompt, settings, trunk, logs, CRM, agent profiles, campaigns, capacity)
- Uses `pydantic.BaseModel` for request models (e.g., `CallRequest`, `CampaignRequest`, `SettingsRequest`)
- Uses `UserCredentials` model for per-request credential handling (SaaS pattern)
- Uses `_creds_to_url_key()` from `db.py` for Supabase access
- Uses `_adb()` from `db.py` for async Supabase client
- Uses `asyncio.create_task()` for fire-and-forget background tasks (see `_run_campaign`)
- Existing imports include: `asyncio`, `time`, `os`, `json`, `logging`, `aiohttp`, `BaseModel`, `FastAPI`, `HTTPException`, etc.
- Pipeline-related imports are NOT yet present

## Your Task

Modify `d:\clienthunter-pro\Backend\LIvekitAIVoice\server.py` to add 4 new pipeline endpoints and 4 new Pydantic request models. This is the HTTP layer that connects the frontend to the pipeline modules.

### Step 1: Add New Imports

Add these imports near the top of the file, after the existing `from db import (...)` block:

```python
import os
import time

from pipeline_scraper import start_apify_run, fetch_and_save_leads, check_existing_leads
from pipeline_orchestrator import run_full_pipeline
```

> **Note**: `import os` and `import time` may already be imported — check first and only add if missing. `asyncio` is already imported.

### Step 2: Add 4 New Request Models

Add these Pydantic models in the `# ── Request models` section (after the existing models like `CallRequest`, `CampaignRequest`, etc.):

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

**IMPORTANT**: These models use `variables: dict = {}` (NOT `credentials: dict = {}` like the voice endpoints). The pipeline uses a raw dict of credentials passed from the frontend settings, not the `UserCredentials` model. This is because the pipeline credentials include keys like `APIFY_API_TOKEN`, `OPENROUTER_API_KEY`, `VERCEL_TOKEN`, `MAILGUN_API_KEY`, etc. that are NOT part of the `UserCredentials` schema.

### Step 3: Add 4 New Endpoints

Add a new section at the bottom of the file (before any `if __name__` block, if one exists) with these 4 endpoints:

#### Endpoint 1: `POST /api/pipeline/start`

```python
# ── Pipeline ──────────────────────────────────────────────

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
        webhook_url = os.getenv(
            "PIPELINE_WEBHOOK_URL",
            "https://YOUR_RENDER_URL/api/pipeline/webhook/apify"
        )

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

**Key details:**
- `skipScrape=True` mode generates a fake run ID, resets scored leads back to 'new', and fires the pipeline immediately (no Apify scraping)
- Normal mode starts an Apify actor run and records it in `pipeline_runs`
- Both modes use `asyncio.create_task()` for background execution
- The `webhook_url` reads from `PIPELINE_WEBHOOK_URL` env var (set on Render)
- Uses `_creds_to_url_key` and `_adb` from the existing `db.py` imports (already at the top of server.py)

#### Endpoint 2: `POST /api/pipeline/check`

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

**Key details:**
- Strips and lowercases the location and business type before querying
- Returns `{"exists": bool, "count": int}` from the scraper module

#### Endpoint 3: `POST /api/pipeline/webhook/apify`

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

**Key details:**
- This is the callback URL that Apify POSTs to when a scraping run completes
- On SUCCEEDED: fetches dataset, saves leads, then fires the full pipeline in background
- On FAILED/TIMED_OUT/ABORTED: marks pipeline as failed and returns early
- The `variables` dict arrives via the webhook payload template (set up in `pipeline_scraper.py`)

#### Endpoint 4: `POST /api/pipeline/status/{run_id}`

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
        raise HTTPException(404, "Pipeline run not found")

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

**Key details:**
- Uses `or_()` to match the run by EITHER `apify_run_id` OR `dataset_id` (handles both normal and skip-scrape modes)
- Uses `maybe_single()` to return None instead of throwing if no match (then we raise 404)
- Returns all stage counts for the frontend progress bar
- **NOTE**: The migration spec shows `return {...}, 404` but FastAPI doesn't support tuple returns for status codes. Use `raise HTTPException(404, "Pipeline run not found")` instead.

### API Contract Summary

| Method | Path | Request Body | Response |
|--------|------|-------------|----------|
| `POST` | `/api/pipeline/start` | `{location, businessType, skipScrape?, variables}` | `{success, runId, datasetId?, skipScrape?}` |
| `POST` | `/api/pipeline/check` | `{location, businessType, variables}` | `{exists, count}` |
| `POST` | `/api/pipeline/webhook/apify` | `{runId, datasetId, status, businessType, location, variables}` | `{received, leads?}` |
| `POST` | `/api/pipeline/status/{run_id}` | `{variables}` | `{stage, status, scraped_count, scored_count, preview_count, sent_count, failed_count, ...}` |

## Detailed TODO

- [ ] Step 1: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` Part 3 (lines 700–884) for the exact endpoint specifications
- [ ] Step 2: Read `d:\clienthunter-pro\Backend\LIvekitAIVoice\server.py` COMPLETELY to understand the existing structure, imports, models, and endpoint patterns
- [ ] Step 3: Check if `import os` and `import time` are already present at the top of `server.py` — only add if missing
- [ ] Step 4: Add the pipeline module imports after the existing `from db import (...)` block:
  - `from pipeline_scraper import start_apify_run, fetch_and_save_leads, check_existing_leads`
  - `from pipeline_orchestrator import run_full_pipeline`
- [ ] Step 5: Add the 4 new Pydantic request models (`PipelineStartRequest`, `PipelineCheckRequest`, `PipelineWebhookPayload`, `PipelineStatusRequest`) in the request models section
- [ ] Step 6: Add the 4 new endpoint handlers at the bottom of the file, in a new `# ── Pipeline ──` section
- [ ] Step 7: Verify that `_creds_to_url_key` and `_adb` are accessible (they're imported from `db` at the top)
- [ ] Step 8: For the status endpoint, use `raise HTTPException(404, ...)` instead of tuple return `{...}, 404` as shown in the spec (FastAPI doesn't support tuple returns)
- [ ] Step 9: Verify the server starts without import errors:
  ```
  cd d:\clienthunter-pro\Backend\LIvekitAIVoice; python -c "from server import app; print('Server imports OK')"
  ```
- [ ] Step 10: Verify all existing endpoints still work by checking the server starts:
  ```
  cd d:\clienthunter-pro\Backend\LIvekitAIVoice; uvicorn server:app --host 0.0.0.0 --port 8000
  ```
  Then in another terminal:
  ```
  curl http://localhost:8000/api/capacity
  ```

## Files to Read First

- `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` — Part 3 (lines 700–884) for endpoint specs
- `d:\clienthunter-pro\Backend\LIvekitAIVoice\server.py` — **READ THE ENTIRE FILE** (609 lines) to understand:
  - Import structure (lines 1–37)
  - Credential handling pattern (`UserCredentials`, `_creds_dict`, `_creds_to_url_key`)
  - Request model pattern (lines 127–178)
  - Endpoint patterns (how existing endpoints use `creds_d`, `db`, `asyncio.create_task()`)
- `d:\clienthunter-pro\Backend\LIvekitAIVoice\db.py` — To verify `_creds_to_url_key` and `_adb` are exported from here
- `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_scraper.py` — To verify export names match imports
- `d:\clienthunter-pro\Backend\LIvekitAIVoice\pipeline_orchestrator.py` — To verify `run_full_pipeline` export name

## Files to Modify

- `d:\clienthunter-pro\Backend\LIvekitAIVoice\server.py` — **MODIFY**: Add imports, request models, and 4 endpoints

## Success Criteria

- [ ] `server.py` has the 2 new import lines for `pipeline_scraper` and `pipeline_orchestrator`
- [ ] `import os` and `import time` are present (added only if they were missing)
- [ ] 4 new Pydantic models exist: `PipelineStartRequest`, `PipelineCheckRequest`, `PipelineWebhookPayload`, `PipelineStatusRequest`
- [ ] All 4 models use `variables: dict = {}` (NOT `credentials: dict = {}`)
- [ ] 4 new endpoints exist: `/api/pipeline/start`, `/api/pipeline/check`, `/api/pipeline/webhook/apify`, `/api/pipeline/status/{run_id}`
- [ ] All endpoints are `POST` methods
- [ ] `/api/pipeline/start` handles both `skipScrape=True` and normal mode correctly
- [ ] `/api/pipeline/start` reads `PIPELINE_WEBHOOK_URL` from env vars
- [ ] `/api/pipeline/webhook/apify` handles SUCCEEDED vs failed statuses
- [ ] `/api/pipeline/status/{run_id}` uses `or_()` for matching and `maybe_single()`
- [ ] `/api/pipeline/status/{run_id}` uses `raise HTTPException(404, ...)` (not tuple return)
- [ ] Background tasks use `asyncio.create_task(run_full_pipeline(...))`
- [ ] Server starts without errors: `python -c "from server import app; print('OK')"`
- [ ] All 21+ existing endpoints still work — NO regressions
- [ ] The new endpoints are in a clearly labeled section: `# ── Pipeline ──`

## Rules

- Follow the design system in `DESIGN_SYSTEM.md` if it exists
- Read `/docs` folder for specifications before implementing
- Use `;` to chain PowerShell commands (not `&&`)
- Do NOT create new files — only modify `server.py`
- Do NOT modify existing endpoints, models, or imports (only ADD new ones)
- Do NOT move or reorganize existing code
- Place new models alongside existing models (same section)
- Place new endpoints at the BOTTOM of the file (before any `if __name__` guard)
- Follow the existing code style exactly (indentation, spacing, comment headers)
- The pipeline endpoints use `req.variables` (plain dict), NOT `UserCredentials(**req.credentials)` — this is intentional and different from the voice endpoints
````

---

## 🧩 Skills Summary for PART 3

### Primary Skills (Directly Required)

| Skill | Purpose |
|-------|---------|
| **`fastapi-pro`** | FastAPI endpoint design, Pydantic models, path parameters, async handlers |
| **`fastapi-templates`** | FastAPI boilerplate patterns for new POST endpoints |
| **`api-endpoint-builder`** | Building RESTful endpoints with proper HTTP methods and response shapes |
| **`api-design-principles`** | Request/response contract design consistency |
| **`backend-architect`** | Safely integrating new code into an existing 600+ line server file |
| **`async-python-patterns`** | `asyncio.create_task()` for fire-and-forget background execution |

### Supporting Skills (Helpful)

| Skill | Purpose |
|-------|---------|
| **`api-documentation`** | Documenting the new API contracts for the frontend |
| **`error-handling-patterns`** | HTTP error responses (404, 500), `HTTPException` usage |
| **`code-review-checklist`** | Ensuring existing endpoints aren't broken by the changes |
| **`backend-dev-guidelines`** | Following the existing credential handling patterns |
| **`clean-code`** | Maintaining code organization in a growing server file |

### Skills NOT Installed That Would Help

| Skill | Would Help With |
|-------|----------------|
| **FastAPI webhook handler skill** | Best practices for receiving webhooks (Apify webhook verification, idempotency) |
| **Supabase Python SDK skill** | Advanced Supabase query patterns (`or_()`, `maybe_single()`, `ilike()`) in async Python |

---

> [!NOTE]
> **This file covers PART 3 only** (FastAPI Endpoints). Prompts for Parts 4–6 (Frontend Changes, Cleanup, and Deployment/Verification) will be created in separate files.
>
> **Prerequisite chain**: PART 1 → PART 2 → **PART 3** → PART 4 → PART 5 → PART 6
