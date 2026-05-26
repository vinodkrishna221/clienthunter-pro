# Build Plan: Pipeline Migration — PARTS 4, 5 & 6 (Frontend, Cleanup, Verification)

> **Generated**: 2026-05-26 | **Total Tasks**: 3 | **Estimated Effort**: 1 easy + 1 medium + 1 hard

## 📋 Overview

This build plan covers the final three parts of the Vercel → Python Backend pipeline migration:

- **PART 4** — Frontend Changes: Add the `/pipeline-api/` proxy rewrite to `next.config.ts` and update the pipeline page to call the backend instead of Vercel API routes
- **PART 5** — Cleanup: Delete all replaced Vercel API routes and TypeScript pipeline modules
- **PART 6** — Deployment & Verification: Verify everything works end-to-end, configure Render, and run smoke tests

**Reference**: [instructions_pipeline_migration.md](file:///d:/clienthunter-pro/docs/instructions_pipeline_migration.md) — Parts 4–6 (lines 888–1195)

**Prerequisites**:
- [PIPELINE_MIGRATION_PROMPTS.md](file:///d:/clienthunter-pro/docs/PIPELINE_MIGRATION_PROMPTS.md) — PART 1 (Database Changes) ✅
- [PIPELINE_MIGRATION_PROMPTS_PART2.md](file:///d:/clienthunter-pro/docs/PIPELINE_MIGRATION_PROMPTS_PART2.md) — PART 2 (Python Pipeline Modules) ✅
- [PIPELINE_MIGRATION_PROMPTS_PART3.md](file:///d:/clienthunter-pro/docs/PIPELINE_MIGRATION_PROMPTS_PART3.md) — PART 3 (FastAPI Endpoints) ✅

## 🗺️ Run Order

Execute tasks in this exact order. These MUST be sequential.

```
Phase 1 — Frontend Rewiring
  Step 1: TASK-PM-10  (Proxy Config + Pipeline Page URL Updates)

Phase 2 — Cleanup
  Step 2: TASK-PM-11  (Delete Replaced Files & Directories)

Phase 3 — Verification
  Step 3: TASK-PM-12  (Build Check + Smoke Tests + End-to-End Verification)
```

## 📊 Task Summary

| ID | Task | Area | Difficulty | Depends On |
|----|------|------|------------|------------|
| TASK-PM-10 | Frontend Changes (Proxy + Pipeline Page Updates) | `FRONTEND` | `MEDIUM` | TASK-PM-09 (server.py endpoints) |
| TASK-PM-11 | Cleanup — Delete Replaced Files & Directories | `CLEANUP` | `EASY` | TASK-PM-10 |
| TASK-PM-12 | Deployment & End-to-End Verification | `VERIFICATION` | `HARD` | TASK-PM-11 |

---

## TASK-PM-10: Frontend Changes (Proxy + Pipeline Page Updates)

| | |
|---|---|
| **Area** | `FRONTEND` |
| **Difficulty** | `MEDIUM` |
| **Depends On** | TASK-PM-09 (FastAPI pipeline endpoints must exist) |
| **Status** | ⬜ Not Started |

### Recommended Skills

| Skill | Reason |
|-------|--------|
| **`frontend-developer`** | Modifying Next.js config and React page components |
| **`angular-migration`** / **`framework-migration-code-migrate`** | Migrating API call targets from one backend to another (Vercel → FastAPI) |
| **`api-patterns`** | Understanding proxy rewrite rules and URL path mapping |
| **`frontend-dev-guidelines`** | Following existing frontend coding patterns |

> **Additional skills that may help:**
> - **`clean-code`** — Making precise, minimal changes to an existing page without disrupting surrounding logic
> - **`debugging-strategies`** — Verifying the proxy works by testing with the dev server running

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 (App Router, Turbopack, pnpm, TypeScript strict) + FastAPI backend on port 8000
- **Frontend root**: `d:\clienthunter-pro\frontend`
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` (Part 4 — Frontend Changes, lines 888–984) before starting

## Previous Work

**PARTS 1–3 are complete:**
- PART 1: `templates` table in Supabase, `database-schema.ts` updated
- PART 2: 6 Python pipeline modules created (`pipeline_scraper.py`, `pipeline_scorer.py`, `pipeline_ai.py`, `pipeline_preview.py`, `pipeline_outbound.py`, `pipeline_orchestrator.py`)
- PART 3: `server.py` updated with 4 new pipeline endpoints (`/api/pipeline/start`, `/api/pipeline/check`, `/api/pipeline/webhook/apify`, `/api/pipeline/status/{run_id}`)

**Current state of relevant files:**
- `frontend/next.config.ts` already has one proxy rewrite: `/voice-api/:path*` → backend
- `frontend/src/app/pipeline/page.tsx` currently calls `/api/pipeline/start` and `/api/pipeline/check` (Vercel API routes)
- The pipeline page also polls `pipeline_runs` directly from Supabase

## Your Task

Make TWO changes to connect the frontend pipeline page to the new backend endpoints.

### Part A — Add Pipeline Proxy Rewrite to `next.config.ts`

**File to modify**: `d:\clienthunter-pro\frontend\next.config.ts`

The file currently has one rewrite rule for `/voice-api/*`. Add a second rule for `/pipeline-api/*`:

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

**How this works:**
- Frontend calls `fetch('/pipeline-api/pipeline/start', ...)` → Next.js rewrites to `http://localhost:8000/api/pipeline/start`
- Same proxy pattern as the voice API — both use the same backend, just different URL prefixes for clarity
- In production, `NEXT_PUBLIC_VOICE_BACKEND_URL` points to the Render backend URL

### Part B — Update Pipeline Page API URLs

**File to modify**: `d:\clienthunter-pro\frontend\src\app\pipeline\page.tsx`

Make these specific changes:

#### Change 1: API URL in `executePipeline()` function

```typescript
// BEFORE:
const response = await fetch('/api/pipeline/start', {

// AFTER:
const response = await fetch('/pipeline-api/pipeline/start', {
```

#### Change 2: API URL in `handleSubmit()` function

```typescript
// BEFORE:
const checkRes = await fetch('/api/pipeline/check', {

// AFTER:
const checkRes = await fetch('/pipeline-api/pipeline/check', {
```

#### Change 3: Poll progress via backend status endpoint

In the `pollProgress` function (or wherever `pipeline_runs` is queried from Supabase), replace the direct Supabase query with a call to the backend status endpoint:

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

**NOTE**: The lead status counts (new/scored/ready_to_send/sent/failed) can still be polled directly from Supabase since that's efficient and doesn't involve the pipeline API. Only the `pipeline_runs` stage/status tracking should move to the backend endpoint.

#### Change 4: Verify `variables` field is already sent

The existing code already builds a `variables` dict from `loadSettings()` and sends it in the request body to `/api/pipeline/start` and `/api/pipeline/check`. Verify this is correct — the backend expects `variables` (not `credentials`). **No change should be needed here**, but verify.

## Detailed TODO

- [ ] Step 1: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` Part 4 (lines 888–984)
- [ ] Step 2: Read `d:\clienthunter-pro\frontend\next.config.ts` — understand the current proxy config
- [ ] Step 3: Read `d:\clienthunter-pro\frontend\src\app\pipeline\page.tsx` — understand ALL fetch calls and the pollProgress function
- [ ] Step 4: Add the `/pipeline-api/` rewrite rule to `next.config.ts`
- [ ] Step 5: Update `fetch('/api/pipeline/start'` → `fetch('/pipeline-api/pipeline/start'` in `executePipeline()`
- [ ] Step 6: Update `fetch('/api/pipeline/check'` → `fetch('/pipeline-api/pipeline/check'` in `handleSubmit()`
- [ ] Step 7: Update `pollProgress` to call `/pipeline-api/pipeline/status/{runId}` instead of direct Supabase query
- [ ] Step 8: Run `cd d:\clienthunter-pro\frontend; pnpm typecheck` — verify no TypeScript errors
- [ ] Step 9: Run `cd d:\clienthunter-pro\frontend; pnpm lint` — verify no lint errors
- [ ] Step 10: Start both servers and test the pipeline page loads and the proxy works:
  - Terminal 1: `cd d:\clienthunter-pro\Backend\LIvekitAIVoice; uvicorn server:app --host 0.0.0.0 --port 8000`
  - Terminal 2: `cd d:\clienthunter-pro\frontend; pnpm dev`
  - Open `http://localhost:3000/pipeline` — verify the page loads without errors

## Files to Read First

- `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` — Part 4 (lines 888–984)
- `d:\clienthunter-pro\frontend\next.config.ts` — Current proxy config (20 lines)
- `d:\clienthunter-pro\frontend\src\app\pipeline\page.tsx` — Pipeline page with all fetch calls

## Files to Modify

- `d:\clienthunter-pro\frontend\next.config.ts` — **MODIFY**: Add `/pipeline-api/` rewrite
- `d:\clienthunter-pro\frontend\src\app\pipeline\page.tsx` — **MODIFY**: Update 2 fetch URLs + pollProgress function

## Success Criteria

- [ ] `next.config.ts` has TWO rewrite rules: `/voice-api/*` (existing) and `/pipeline-api/*` (new)
- [ ] Pipeline page calls `/pipeline-api/pipeline/start` instead of `/api/pipeline/start`
- [ ] Pipeline page calls `/pipeline-api/pipeline/check` instead of `/api/pipeline/check`
- [ ] `pollProgress` uses `/pipeline-api/pipeline/status/{runId}` instead of direct Supabase query
- [ ] `pnpm typecheck` and `pnpm lint` pass with zero errors
- [ ] Pipeline page loads at `http://localhost:3000/pipeline` without console errors
- [ ] Existing pages (dashboard, leads, voice, settings) still work normally

## Rules

- Follow the design system in `DESIGN_SYSTEM.md` if it exists
- Read `/docs` folder for specifications before implementing
- Use `;` to chain PowerShell commands (not `&&`)
- Do NOT delete any files yet — cleanup is the next task
- Do NOT modify voice API pages or endpoints
- Keep lead status polling via Supabase — only move `pipeline_runs` polling to the backend endpoint
- Minimize changes: only update what's specified, don't refactor surrounding code
````

---

## TASK-PM-11: Cleanup — Delete Replaced Files & Directories

| | |
|---|---|
| **Area** | `CLEANUP` |
| **Difficulty** | `EASY` |
| **Depends On** | TASK-PM-10 (frontend must be rewired first) |
| **Status** | ⬜ Not Started |

### Recommended Skills

| Skill | Reason |
|-------|--------|
| **`codebase-cleanup-refactor-clean`** | Safely removing dead code and verifying no remaining references |
| **`codebase-cleanup-deps-audit`** | Auditing import dependencies before deleting modules |
| **`dependency-management-deps-audit`** | Ensuring no remaining frontend code imports from deleted modules |
| **`file-organizer`** | Cleaning up directory structure after file deletions |

> **Additional skills that may help:**
> - **`code-refactoring-tech-debt`** — Technical debt cleanup patterns
> - **`bash-pro`** / **`bash-scripting`** — Running grep safety checks across the codebase
> - **`find-bugs`** — Identifying any hidden import references that would break the build

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 (App Router, Turbopack, pnpm, TypeScript strict)
- **Frontend root**: `d:\clienthunter-pro\frontend`
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` (Part 5 — Cleanup, lines 987–1037) before starting

## Previous Work

**PARTS 1–4 are complete:**
- PART 1: Database changes (templates table, schema update)
- PART 2: 6 Python pipeline modules created in the backend
- PART 3: 4 new FastAPI endpoints added to `server.py`
- PART 4: Frontend rewired — `next.config.ts` has `/pipeline-api/` proxy, pipeline page calls backend endpoints

**The old Vercel API routes and TypeScript pipeline modules are now DEAD CODE.** The pipeline page no longer calls `/api/pipeline/*` (Vercel routes) — it calls `/pipeline-api/pipeline/*` (backend proxy). The TypeScript modules in `src/scraper/`, `src/ai/`, `src/preview/`, `src/outbound/`, and `src/pipeline/` are fully replaced by the Python backend modules.

## Your Task

Delete all replaced files and directories from the frontend. This is a **3-step process**: safety check → delete → verify.

### Step 1: Run Safety Checks

**CRITICAL**: Before deleting anything, verify no remaining frontend code imports from the modules being deleted.

Run these commands and check for output:

```powershell
cd d:\clienthunter-pro\frontend
pnpm exec grep -r "from '@/scraper" src/app/ src/components/ src/hooks/ src/lib/ src/dashboard/ src/types/ src/utils/ src/settings/
pnpm exec grep -r "from '@/ai" src/app/ src/components/ src/hooks/ src/lib/ src/dashboard/ src/types/ src/utils/ src/settings/
pnpm exec grep -r "from '@/preview" src/app/ src/components/ src/hooks/ src/lib/ src/dashboard/ src/types/ src/utils/ src/settings/
pnpm exec grep -r "from '@/outbound" src/app/ src/components/ src/hooks/ src/lib/ src/dashboard/ src/types/ src/utils/ src/settings/
pnpm exec grep -r "from '@/pipeline" src/app/ src/components/ src/hooks/ src/lib/ src/dashboard/ src/types/ src/utils/ src/settings/
```

**Expected results:**
- `from '@/scraper'` — should find matches ONLY in `src/pipeline/index.ts` and `src/app/api/webhooks/apify/route.ts` (both being deleted)
- `from '@/ai'` — should find matches ONLY in `src/pipeline/index.ts` and `src/app/api/pipeline/process/route.ts` (both being deleted)
- `from '@/preview'` — should find matches ONLY within the `src/preview/` directory itself (being deleted)
- `from '@/outbound'` — should find matches ONLY within the `src/outbound/` directory itself (being deleted)
- `from '@/pipeline'` — should find matches ONLY in `src/app/api/pipeline/route.ts` (being deleted)

**If any matches are found OUTSIDE the modules being deleted**, you must fix those imports BEFORE proceeding to deletion. Update those files to remove or replace the imports.

### Step 2: Delete Files and Directories

Delete in this order:

**Group A — Vercel API Routes (serverless functions):**

```
DELETE: frontend/src/app/api/pipeline/route.ts
DELETE: frontend/src/app/api/pipeline/start/route.ts
DELETE: frontend/src/app/api/pipeline/process/route.ts
DELETE: frontend/src/app/api/pipeline/check/route.ts
DELETE: frontend/src/app/api/webhooks/apify/route.ts
```

Then remove the empty directories:

```
DELETE: frontend/src/app/api/pipeline/start/
DELETE: frontend/src/app/api/pipeline/process/
DELETE: frontend/src/app/api/pipeline/check/
DELETE: frontend/src/app/api/pipeline/
DELETE: frontend/src/app/api/webhooks/apify/
DELETE: frontend/src/app/api/webhooks/
```

**NOTE**: Check if `frontend/src/app/api/` has any OTHER routes besides `pipeline/` and `webhooks/`. If `api/` becomes completely empty after deletion, delete the `api/` directory too. If it has other routes (like voice-related), leave it.

**Group B — TypeScript Pipeline Modules (entire directories):**

```
DELETE: frontend/src/scraper/          (contains: client.ts, index.ts, cli.ts, types.ts, agent.md)
DELETE: frontend/src/ai/              (contains: client.ts, index.ts, prompts.ts, scorer.ts, types.ts, agent.md)
DELETE: frontend/src/preview/         (contains: index.ts, deployer.ts, templates.ts, agent.md)
DELETE: frontend/src/outbound/        (contains: index.ts, types.ts, agent.md)
DELETE: frontend/src/pipeline/        (contains: index.ts, agent.md)
```

**CRITICAL WARNING**: Do **NOT** delete `frontend/src/types/lead.ts` — it is shared by the dashboard and other components that still exist!

### Step 3: Verify Build

After all deletions, verify the frontend still builds:

```powershell
cd d:\clienthunter-pro\frontend
pnpm typecheck
pnpm lint
pnpm run build
```

All three must pass with zero errors. If any fail, it means there's a remaining import from a deleted module that needs to be fixed.

## Detailed TODO

- [ ] Step 1: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` Part 5 (lines 987–1037)
- [ ] Step 2: Run ALL 5 grep safety checks and review the output
- [ ] Step 3: If any unexpected imports are found, fix them BEFORE deleting
- [ ] Step 4: Delete the 5 Vercel API route files
- [ ] Step 5: Delete the empty API route directories (pipeline/start, pipeline/process, pipeline/check, pipeline, webhooks/apify, webhooks)
- [ ] Step 6: Check if `src/app/api/` is now empty — if so, delete it too
- [ ] Step 7: Delete `src/scraper/` directory entirely
- [ ] Step 8: Delete `src/ai/` directory entirely
- [ ] Step 9: Delete `src/preview/` directory entirely
- [ ] Step 10: Delete `src/outbound/` directory entirely
- [ ] Step 11: Delete `src/pipeline/` directory entirely
- [ ] Step 12: Verify `src/types/lead.ts` still exists (do NOT delete it)
- [ ] Step 13: Run `pnpm typecheck` — must pass
- [ ] Step 14: Run `pnpm lint` — must pass
- [ ] Step 15: Run `pnpm run build` — must pass with zero errors

## Files to Read First

- `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` — Part 5 (lines 987–1037)

## Files to Delete

### API Routes

| File | Reason |
|------|--------|
| `frontend/src/app/api/pipeline/route.ts` | Replaced by `/api/pipeline/start` on backend |
| `frontend/src/app/api/pipeline/start/route.ts` | Replaced by `/api/pipeline/start` on backend |
| `frontend/src/app/api/pipeline/process/route.ts` | Replaced by `pipeline_orchestrator.py` |
| `frontend/src/app/api/pipeline/check/route.ts` | Replaced by `/api/pipeline/check` on backend |
| `frontend/src/app/api/webhooks/apify/route.ts` | Replaced by `/api/pipeline/webhook/apify` on backend |

### TypeScript Modules (entire directories)

| Directory | Replaced By |
|-----------|-------------|
| `frontend/src/scraper/` | `pipeline_scraper.py` |
| `frontend/src/ai/` | `pipeline_scorer.py` + `pipeline_ai.py` |
| `frontend/src/preview/` | `pipeline_preview.py` |
| `frontend/src/outbound/` | `pipeline_outbound.py` |
| `frontend/src/pipeline/` | `pipeline_orchestrator.py` |

## Success Criteria

- [ ] All 5 Vercel API route files are deleted
- [ ] All empty API route directories are removed
- [ ] All 5 TypeScript module directories are deleted (`scraper/`, `ai/`, `preview/`, `outbound/`, `pipeline/`)
- [ ] `frontend/src/types/lead.ts` still exists and is intact
- [ ] `pnpm typecheck` passes with zero errors
- [ ] `pnpm lint` passes with zero errors
- [ ] `pnpm run build` passes with zero errors
- [ ] No remaining imports from deleted modules exist in the codebase

## Rules

- Read `/docs` folder for specifications before implementing
- Use `;` to chain PowerShell commands (not `&&`)
- ALWAYS run the safety grep checks BEFORE deleting anything
- If unexpected imports are found, fix them first, then delete
- Do NOT delete `frontend/src/types/lead.ts`
- Do NOT delete `frontend/public/templates/` — the HTML template files stay (the backend's `templates` table has copies, but the originals are kept for reference)
- Do NOT delete any backend files
- Do NOT modify any remaining frontend files unless fixing a broken import
- Use `Remove-Item -Recurse -Force` for directory deletion in PowerShell
````

---

## TASK-PM-12: Deployment & End-to-End Verification

| | |
|---|---|
| **Area** | `VERIFICATION` |
| **Difficulty** | `HARD` |
| **Depends On** | TASK-PM-11 (cleanup must be done first) |
| **Status** | ⬜ Not Started |

### Recommended Skills

| Skill | Reason |
|-------|--------|
| **`deployment-engineer`** | Render backend deployment, environment variable configuration |
| **`deployment-procedures`** | Step-by-step deployment verification workflow |
| **`deployment-validation-config-validate`** | Validating deployment configuration (env vars, proxy rules) |
| **`e2e-testing`** / **`e2e-testing-patterns`** | End-to-end testing of the full pipeline flow |
| **`webapp-testing`** | Testing the frontend pipeline page integration |
| **`devops-troubleshooter`** | Diagnosing deployment issues (502s, webhook failures, timeout issues) |

> **Additional skills that may help:**
> - **`incident-response-smart-fix`** — Troubleshooting common deployment failures
> - **`debugging-strategies`** — Systematic debugging when the pipeline doesn't work end-to-end
> - **`api-testing-observability-api-mock`** — Testing API endpoints independently before integration
> - **`cloud-devops`** — Render and Vercel platform-specific deployment patterns

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 (Vercel) + FastAPI (Render) + Supabase + Apify + OpenRouter + Vercel Deploy API + Mailgun + WhatsApp
- **Frontend root**: `d:\clienthunter-pro\frontend`
- **Backend root**: `d:\clienthunter-pro\Backend\LIvekitAIVoice`
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` (Part 6 — Deployment & Verification, lines 1040–1195) before starting

## Previous Work

**ALL migration work is complete:**
- PART 1: `templates` table in Supabase with 4 seed rows ✅
- PART 2: 6 Python pipeline modules created ✅
- PART 3: 4 FastAPI endpoints added to `server.py` ✅
- PART 4: Frontend proxy + pipeline page URL updates ✅
- PART 5: Old Vercel routes and TypeScript modules deleted ✅

## Your Task

Verify the entire migration works end-to-end, both locally and for production deployment. This is a systematic verification task with 4 steps.

### Step 1: Build Check

Verify both codebases compile without errors:

```powershell
# Frontend builds without import errors from deleted modules
cd d:\clienthunter-pro\frontend
pnpm run build

# Backend starts without errors
cd d:\clienthunter-pro\Backend\LIvekitAIVoice
python -c "from server import app; print('Server imports OK')"
```

Both must pass. If the frontend build fails with import errors from `@/scraper`, `@/ai`, `@/preview`, `@/outbound`, or `@/pipeline`, go back to TASK-PM-11 and fix remaining imports.

### Step 2: Endpoint Smoke Tests

Start both servers locally, then test each pipeline endpoint:

**Start servers:**
```powershell
# Terminal 1: Backend
cd d:\clienthunter-pro\Backend\LIvekitAIVoice
uvicorn server:app --host 0.0.0.0 --port 8000

# Terminal 2: Frontend
cd d:\clienthunter-pro\frontend
pnpm dev
```

**Test pipeline/check (direct to backend):**
```powershell
curl -X POST http://localhost:8000/api/pipeline/check -H "Content-Type: application/json" -d "{\"location\":\"Hyderabad\",\"businessType\":\"interior designer\",\"variables\":{\"SUPABASE_URL\":\"https://ktxzrxuwydaahfbalvod.supabase.co\",\"SUPABASE_SERVICE_KEY\":\"YOUR_SERVICE_KEY\"}}"
```
Expected: `{"exists": true/false, "count": <number>}`

**Test pipeline/check (via frontend proxy):**
```powershell
curl -X POST http://localhost:3000/pipeline-api/pipeline/check -H "Content-Type: application/json" -d "{\"location\":\"Hyderabad\",\"businessType\":\"interior designer\",\"variables\":{\"SUPABASE_URL\":\"https://ktxzrxuwydaahfbalvod.supabase.co\",\"SUPABASE_SERVICE_KEY\":\"YOUR_SERVICE_KEY\"}}"
```
Expected: Same response as above (proves proxy works)

**Test pipeline/start (skip-scrape mode):**
```powershell
curl -X POST http://localhost:8000/api/pipeline/start -H "Content-Type: application/json" -d "{\"location\":\"Hyderabad\",\"businessType\":\"interior designer\",\"skipScrape\":true,\"variables\":{\"SUPABASE_URL\":\"...\",\"SUPABASE_SERVICE_KEY\":\"...\",\"OPENROUTER_API_KEY\":\"...\",\"VERCEL_TOKEN\":\"...\",\"VERCEL_PROJECT_ID\":\"...\"}}"
```
Expected: `{"success": true, "runId": "skip-...", "skipScrape": true}`

**Test pipeline/status:**
```powershell
curl -X POST http://localhost:8000/api/pipeline/status/skip-1234567890 -H "Content-Type: application/json" -d "{\"variables\":{\"SUPABASE_URL\":\"...\",\"SUPABASE_SERVICE_KEY\":\"...\"}}"
```
Expected: `{"stage": "...", "status": "...", "scraped_count": ..., ...}` (or 404 if run ID doesn't exist)

### Step 3: Frontend Integration Test

1. Open `http://localhost:3000/pipeline` in the browser
2. Enter a location (e.g., "Hyderabad") and business type (e.g., "interior designer")
3. Click "Execute Pipeline"
4. Verify:
   - The request goes to `/pipeline-api/pipeline/start` (check Network tab in DevTools)
   - Progress bar and stage transitions display correctly
   - No console errors
5. Check Supabase Dashboard → `leads` table — verify lead statuses are updating
6. Check Supabase Dashboard → `pipeline_runs` table — verify the run is tracked

### Step 4: Verify Old Routes Are Gone

```powershell
# These should return 404 (Next.js page not found)
curl -X POST http://localhost:3000/api/pipeline/start -H "Content-Type: application/json" -d "{}"
curl -X POST http://localhost:3000/api/webhooks/apify -H "Content-Type: application/json" -d "{}"
```
Expected: 404 responses (the old Vercel routes no longer exist)

### Step 5: Render Backend Configuration (Production)

For production deployment, add one new environment variable to your Render service dashboard:

```env
# URL where Apify webhooks should POST to
# This is YOUR Render service's public URL
PIPELINE_WEBHOOK_URL=https://your-app-name.onrender.com/api/pipeline/webhook/apify
```

**No new Python dependencies needed.** All required packages (`aiohttp`, `httpx`, `supabase`, `fastapi`) are already in `requirements.txt`.

**No new Vercel env vars needed.** The existing `NEXT_PUBLIC_VOICE_BACKEND_URL` is reused by the new `/pipeline-api/` proxy.

### Troubleshooting Guide

If anything fails, check this table:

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
| `Import error: cannot import from '@/ai/'` | Old imports not cleaned up | Run the safety grep from TASK-PM-11; fix remaining imports |

## Detailed TODO

- [ ] Step 1: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` Part 6 (lines 1040–1195)
- [ ] Step 2: Run `cd d:\clienthunter-pro\frontend; pnpm run build` — must pass
- [ ] Step 3: Run `cd d:\clienthunter-pro\Backend\LIvekitAIVoice; python -c "from server import app; print('OK')"` — must pass
- [ ] Step 4: Start both servers locally (uvicorn + pnpm dev)
- [ ] Step 5: Test `/api/pipeline/check` directly against backend (curl)
- [ ] Step 6: Test `/pipeline-api/pipeline/check` via frontend proxy (curl)
- [ ] Step 7: Verify the proxy response matches the direct backend response
- [ ] Step 8: Test `/api/pipeline/start` with `skipScrape=true` (curl)
- [ ] Step 9: Test `/api/pipeline/status/{runId}` (curl)
- [ ] Step 10: Open `http://localhost:3000/pipeline` in browser and run a test pipeline
- [ ] Step 11: Verify old routes at `/api/pipeline/start` and `/api/webhooks/apify` return 404
- [ ] Step 12: Report results — what passed, what failed, and any fixes needed
- [ ] Step 13: Document the `PIPELINE_WEBHOOK_URL` env var that needs to be set on Render

## Files to Read First

- `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` — Part 6 (lines 1040–1195)

## Files to Verify (NOT modify)

- `d:\clienthunter-pro\frontend\next.config.ts` — Should have 2 rewrite rules
- `d:\clienthunter-pro\frontend\src\app\pipeline\page.tsx` — Should call `/pipeline-api/pipeline/*`
- `d:\clienthunter-pro\Backend\LIvekitAIVoice\server.py` — Should have 4 pipeline endpoints
- `d:\clienthunter-pro\Backend\LIvekitAIVoice\requirements.txt` — Should have all needed packages

## Success Criteria

- [ ] `pnpm run build` passes with zero errors (frontend)
- [ ] `python -c "from server import app"` passes (backend)
- [ ] `/api/pipeline/check` returns valid JSON from backend
- [ ] `/pipeline-api/pipeline/check` returns same JSON via proxy
- [ ] `/api/pipeline/start` with `skipScrape=true` returns `{"success": true, "runId": "skip-..."}`
- [ ] `/api/pipeline/status/{runId}` returns pipeline run data or 404
- [ ] Pipeline page at `/pipeline` loads and can trigger a pipeline run
- [ ] Old routes at `/api/pipeline/start` and `/api/webhooks/apify` return 404
- [ ] All existing pages (dashboard, leads, voice, settings) still work
- [ ] `PIPELINE_WEBHOOK_URL` env var requirement is documented for Render deployment

## Rules

- Read `/docs` folder for specifications before implementing
- Use `;` to chain PowerShell commands (not `&&`)
- Do NOT modify any code unless fixing a bug found during verification
- If you find a bug, fix it and document what was wrong
- Replace `YOUR_SERVICE_KEY` in curl commands with actual Supabase service key from the project
- This is a VERIFICATION task — the primary deliverable is a report of what works and what doesn't
````

---

## 🧩 Skills Summary for PARTS 4, 5 & 6

### Primary Skills (Directly Required)

| Skill | Used In | Purpose |
|-------|---------|---------|
| **`frontend-developer`** | PM-10 | Modifying Next.js config and pipeline page |
| **`framework-migration-code-migrate`** | PM-10 | Migrating API call targets from Vercel → backend |
| **`codebase-cleanup-refactor-clean`** | PM-11 | Safely removing dead code and directories |
| **`codebase-cleanup-deps-audit`** | PM-11 | Auditing import dependencies before deletion |
| **`deployment-engineer`** | PM-12 | Render backend configuration and deployment |
| **`deployment-procedures`** | PM-12 | Systematic deployment verification workflow |
| **`e2e-testing`** | PM-12 | End-to-end pipeline flow testing |
| **`webapp-testing`** | PM-12 | Frontend integration testing |

### Supporting Skills (Helpful)

| Skill | Used In | Purpose |
|-------|---------|---------|
| **`api-patterns`** | PM-10 | Understanding proxy rewrite rules |
| **`clean-code`** | PM-10, PM-11 | Making minimal, precise changes |
| **`file-organizer`** | PM-11 | Directory cleanup after file deletion |
| **`debugging-strategies`** | PM-12 | Systematic troubleshooting |
| **`devops-troubleshooter`** | PM-12 | Diagnosing 502s, webhook failures, etc. |
| **`incident-response-smart-fix`** | PM-12 | Pipeline-stuck-at-running recovery |

### Skills NOT Installed That Would Help

| Skill | Would Help With |
|-------|----------------|
| **Render deployment skill** | Render-specific deployment patterns, env var management, cold start behavior |
| **Next.js rewrites/proxy skill** | Next.js rewrite rules deep knowledge, debugging proxy issues |

---

## 📊 Full Migration Task Map

All 12 tasks across all prompt files:

| File | Task IDs | Part | Description |
|------|----------|------|-------------|
| [PIPELINE_MIGRATION_PROMPTS.md](file:///d:/clienthunter-pro/docs/PIPELINE_MIGRATION_PROMPTS.md) | PM-01, PM-02 | PART 1 | Database Changes (templates table + schema) |
| [PIPELINE_MIGRATION_PROMPTS_PART2.md](file:///d:/clienthunter-pro/docs/PIPELINE_MIGRATION_PROMPTS_PART2.md) | PM-03 – PM-08 | PART 2 | Python Pipeline Modules (6 modules) |
| [PIPELINE_MIGRATION_PROMPTS_PART3.md](file:///d:/clienthunter-pro/docs/PIPELINE_MIGRATION_PROMPTS_PART3.md) | PM-09 | PART 3 | FastAPI Endpoints (4 endpoints in server.py) |
| [PIPELINE_MIGRATION_PROMPTS_PART4.md](file:///d:/clienthunter-pro/docs/PIPELINE_MIGRATION_PROMPTS_PART4.md) | PM-10 – PM-12 | PARTS 4–6 | Frontend + Cleanup + Verification |

**Execution order**: PM-01 → PM-02 → PM-03/04/05 (parallel) → PM-06 → PM-07 → PM-08 → PM-09 → PM-10 → PM-11 → PM-12

---

> [!NOTE]
> **This is the final prompts file.** All 6 parts of the pipeline migration are now covered across 4 prompt documents with 12 total tasks.
