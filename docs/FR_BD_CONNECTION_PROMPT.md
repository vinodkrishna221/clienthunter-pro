# Build Plan: Backend ↔ Frontend Connection

> **Generated**: 2026-05-17 | **Total Tasks**: 10 | **Estimated Effort**: 3 easy + 6 medium + 1 hard

## 📋 Overview

This build plan connects the existing FastAPI + LiveKit AI Voice backend (`Backend/LIvekitAIVoice/`) to the Next.js 15 frontend (`frontend/`). The backend has 21 REST API endpoints already built and tested. The frontend has a working dashboard, leads table, pipeline, and settings page — but zero voice features. This plan bridges them: database schema, config/proxy, typed API client, 8 new voice pages, sidebar navigation, and modifications to 3 existing pages (dashboard, leads, settings).

## 🗺️ Run Order

Execute tasks in this exact order. Tasks on the same line can be done in parallel.

```
Phase 1 — Foundation
  Step 1: TASK-01  (Database Schema + Config + Proxy)
  Step 2: TASK-02  (API Client Layer + React Hooks)

Phase 2 — Voice Pages
  Step 3: TASK-03  (Sidebar Navigation + Voice Dashboard)
  Step 4: TASK-04, TASK-05, TASK-07, TASK-08  ← all can be done in parallel (all depend only on TASK-02)
  Step 5: TASK-06  (Campaigns — benefits from TASK-07 for agent dropdown, but works without it)
  Step 6: TASK-09  (System Logs)

Phase 3 — Existing Page Integration
  Step 7: TASK-10  (Click-to-Call + Dashboard Voice Stats + Voice Settings)
```

## 📊 Task Summary

| ID | Task | Area | Difficulty | Depends On |
|----|------|------|------------|------------|
| TASK-01 | Database Schema + Config + Proxy Setup | `CONFIG` | `EASY` | — |
| TASK-02 | API Client Layer + React Hooks | `INTEGRATION` | `MEDIUM` | TASK-01 |
| TASK-03 | Sidebar Navigation + Voice Dashboard Page | `FRONTEND` | `MEDIUM` | TASK-02 |
| TASK-04 | Call Logs Page | `FRONTEND` | `MEDIUM` | TASK-02 |
| TASK-05 | Appointments + CRM Pages | `FRONTEND` | `MEDIUM` | TASK-02 |
| TASK-06 | Campaigns Pages (List + Detail) | `FRONTEND` | `HARD` | TASK-02 |
| TASK-07 | Agent Profiles Page | `FRONTEND` | `MEDIUM` | TASK-02 |
| TASK-08 | System Prompt Editor Page | `FRONTEND` | `EASY` | TASK-02 |
| TASK-09 | System Logs Viewer Page | `FRONTEND` | `MEDIUM` | TASK-02 |
| TASK-10 | Existing Pages Extensions (Click-to-Call + Dashboard Stats + Voice Settings) | `FRONTEND` | `MEDIUM` | TASK-01, TASK-02 |

---

## TASK-01: Database Schema + Config + Proxy Setup

| | |
|---|---|
| **Area** | `CONFIG` |
| **Difficulty** | `EASY` |
| **Depends On** | None |
| **Status** | ⬜ Not Started |

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 (App Router, Turbopack, pnpm) + FastAPI (Python) + Supabase (PostgreSQL) + LiveKit + Gemini Live
- **Frontend root**: `d:\clienthunter-pro\frontend`
- **Backend root**: `d:\clienthunter-pro\Backend\LIvekitAIVoice`
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions.md` (Part 1 and Part 2) before starting

## Previous Work

This is the FIRST task — no previous work exists. The backend and frontend are two completely independent systems that share a Supabase project but have NO REST API connection between them yet.

**What already exists:**
- Frontend: Next.js app on port 3000 with dashboard, leads table, pipeline, settings pages
- Backend: FastAPI server on port 8000 with 21 API endpoints (calls, campaigns, stats, CRM, agent profiles, settings, logs)
- Backend has its own `supabase_schema.sql` defining 7 tables that the voice system needs
- Frontend already has Supabase credentials in `frontend/.env` (`SUPABASE_URL` and `SUPABASE_KEY` with anon key)
- Frontend's existing `next.config.ts` is empty (no custom config)

**What does NOT exist yet:**
- The 7 voice tables have NOT been created in Supabase yet
- Frontend has NO `NEXT_PUBLIC_VOICE_BACKEND_URL` environment variable
- `next.config.ts` has NO proxy rewrite rules
- There is NO way for the frontend to talk to the FastAPI backend

## Your Task

Set up the foundation for backend ↔ frontend communication by doing THREE things:

### Part A — Run the Database Schema in Supabase

The backend needs 7 tables in Supabase that don't exist yet. The SQL file is at `d:\clienthunter-pro\Backend\LIvekitAIVoice\supabase_schema.sql`.

**You cannot run SQL from the CLI against Supabase Cloud.** Instead, you must:

1. Read the SQL file and display its FULL contents to the user
2. Tell the user to:
   - Open their Supabase Dashboard at https://supabase.com/dashboard
   - Navigate to their project (`ktxzrxuwydaahfbalvod`)
   - Go to **SQL Editor** (left sidebar)
   - Click **"New query"**
   - Paste the entire SQL contents
   - Click **"Run"**
3. Explain what each table is for:
   - `appointments` — Booked appointments from AI voice calls
   - `call_logs` — Outcome records for every AI voice call made
   - `settings` — Key-value config store for backend settings
   - `error_logs` — System and agent error/info logs
   - `campaigns` — Outbound calling campaign definitions
   - `contact_memory` — AI agent memory across multiple calls to same person
   - `agent_profiles` — Reusable AI agent persona configurations (voice, model, prompt)
4. Tell the user that all tables have `ROW LEVEL SECURITY DISABLED` (this is intentional for MVP — same as the existing `leads` table)
5. After the user confirms they ran it, verify by telling them to check: Supabase Dashboard → Table Editor — they should see all 7 new tables listed alongside the existing `leads` table

### Part B — Add Frontend Environment Variable

Add the `NEXT_PUBLIC_VOICE_BACKEND_URL` variable to TWO files:

**File 1: `d:\clienthunter-pro\frontend\.env.local`**

This file currently contains:
```
# Bolna AI Voice Agent (Phase 0 — add your actual keys below)
BOLNA_API_KEY=bln_PASTE_YOUR_KEY_HERE
BOLNA_AGENT_ID=agt_PASTE_YOUR_AGENT_ID_HERE
BOLNA_WEBHOOK_SECRET=3f2297e12fc0d85c06e9672c571061ac
```

Add the new variable AT THE TOP (above the Bolna section). The Bolna variables are from an old integration attempt and should be kept but are unused. The final file should look like:

```
# Voice Backend (FastAPI on port 8000)
NEXT_PUBLIC_VOICE_BACKEND_URL=http://localhost:8000

# Bolna AI Voice Agent (Phase 0 — add your actual keys below)
BOLNA_API_KEY=bln_PASTE_YOUR_KEY_HERE
BOLNA_AGENT_ID=agt_PASTE_YOUR_AGENT_ID_HERE
BOLNA_WEBHOOK_SECRET=3f2297e12fc0d85c06e9672c571061ac
```

**File 2: `d:\clienthunter-pro\frontend\.env.example`** (if it exists)

Add the same variable there too so other developers know about it. If `.env.example` doesn't exist at the frontend root, create it with:
```
# Voice Backend
NEXT_PUBLIC_VOICE_BACKEND_URL=http://localhost:8000
```

> **Why `NEXT_PUBLIC_` prefix?** Next.js only exposes env vars to the browser if they start with `NEXT_PUBLIC_`. This variable is used in client-side `fetch()` calls, so it needs the prefix.

### Part C — Configure Next.js API Proxy Rewrites

Modify `d:\clienthunter-pro\frontend\next.config.ts` to proxy all `/voice-api/*` requests to the FastAPI backend. This eliminates CORS issues entirely.

**Current file contents:**
```typescript
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /* Add your Next.js config options here */
};

export default nextConfig;
```

**Replace with:**
```typescript
import type { NextConfig } from 'next';

const VOICE_BACKEND_URL = process.env.NEXT_PUBLIC_VOICE_BACKEND_URL || 'http://localhost:8000';

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        // Proxy all /voice-api/* requests to the FastAPI backend
        // Example: /voice-api/call → http://localhost:8000/api/call
        source: '/voice-api/:path*',
        destination: `${VOICE_BACKEND_URL}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
```

**How the proxy works:**
- Frontend code calls `fetch('/voice-api/stats')` (same origin, no CORS)
- Next.js rewrites this to `http://localhost:8000/api/stats` (server-side proxy)
- The browser never sees port 8000 — everything goes through port 3000
- In production, change `NEXT_PUBLIC_VOICE_BACKEND_URL` to the deployed backend URL

## Detailed TODO

- [ ] Step 1: Read `d:\clienthunter-pro\Backend\LIvekitAIVoice\supabase_schema.sql` and display the full SQL to the user with instructions to run it in Supabase Dashboard → SQL Editor
- [ ] Step 2: Explain all 7 tables being created and what they store
- [ ] Step 3: Wait for user confirmation that the SQL ran successfully
- [ ] Step 4: Edit `d:\clienthunter-pro\frontend\.env.local` — add `NEXT_PUBLIC_VOICE_BACKEND_URL=http://localhost:8000` at the top
- [ ] Step 5: Create or edit `d:\clienthunter-pro\frontend\.env.example` — add the same variable
- [ ] Step 6: Replace the contents of `d:\clienthunter-pro\frontend\next.config.ts` with the proxy rewrite configuration
- [ ] Step 7: Verify the proxy works by starting both services and testing

## Files to Read First

- `d:\clienthunter-pro\docs\instructions.md` — Full integration guide (focus on Part 1 "Architecture" and Part 2 "Environment & Configuration")
- `d:\clienthunter-pro\Backend\LIvekitAIVoice\supabase_schema.sql` — The exact SQL to run
- `d:\clienthunter-pro\frontend\.env` — Existing frontend env vars (has `SUPABASE_URL` and `SUPABASE_KEY`)
- `d:\clienthunter-pro\frontend\.env.local` — Current local overrides (has old Bolna keys)
- `d:\clienthunter-pro\frontend\next.config.ts` — Current Next.js config (empty)
- `d:\clienthunter-pro\frontend\CLAUDE.md` — Project conventions and rules

## Files to Create / Modify

- `d:\clienthunter-pro\frontend\.env.local` — **MODIFY**: Add `NEXT_PUBLIC_VOICE_BACKEND_URL=http://localhost:8000` at the top
- `d:\clienthunter-pro\frontend\.env.example` — **CREATE or MODIFY**: Add voice backend URL template
- `d:\clienthunter-pro\frontend\next.config.ts` — **MODIFY**: Replace empty config with proxy rewrite rules

## Success Criteria

- [ ] **Database**: All 7 tables (`appointments`, `call_logs`, `settings`, `error_logs`, `campaigns`, `contact_memory`, `agent_profiles`) exist in the Supabase project alongside the existing `leads` table. Verified in Supabase Dashboard → Table Editor.
- [ ] **Env var**: `frontend/.env.local` contains `NEXT_PUBLIC_VOICE_BACKEND_URL=http://localhost:8000`
- [ ] **Proxy**: `frontend/next.config.ts` has the rewrite rule mapping `/voice-api/:path*` → `${VOICE_BACKEND_URL}/api/:path*`
- [ ] **Verification test**: Start the FastAPI backend (`cd d:\clienthunter-pro\Backend\LIvekitAIVoice; uvicorn server:app --host 0.0.0.0 --port 8000`) and the Next.js frontend (`cd d:\clienthunter-pro\frontend; pnpm dev`), then run `curl http://localhost:3000/voice-api/stats` in a terminal — it should return a JSON response from the backend (even if stats are empty/zeroed, that's fine — a successful JSON response means the proxy works)
- [ ] **No regressions**: The existing frontend pages (dashboard at `/`, leads at `/leads`, settings at `/settings`, pipeline at `/pipeline`) all still work normally after the config changes

## Rules

- Follow the design system in `DESIGN_SYSTEM.md` if it exists
- Read `/docs` folder for specifications before implementing
- Don't modify files outside of this task's scope (do NOT create voice-api.ts, pages, or components — that's for later tasks)
- Use `;` to chain PowerShell commands (not `&&`)
- Do NOT commit or push to git — just make the changes locally
- The Supabase project URL is `https://ktxzrxuwydaahfbalvod.supabase.co` (from the existing `.env` file)
- The existing `SUPABASE_KEY` in `.env` is the **anon/public key** — the backend uses a different **SERVICE role key** (this is expected and correct)
````

---

## TASK-02: API Client Layer + React Hooks

| | |
|---|---|
| **Area** | `INTEGRATION` |
| **Difficulty** | `MEDIUM` |
| **Depends On** | TASK-01 |
| **Status** | ⬜ Not Started |

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 (App Router, Turbopack, pnpm, TypeScript strict) + FastAPI backend on port 8000
- **Frontend root**: `d:\clienthunter-pro\frontend`
- **Backend root**: `d:\clienthunter-pro\Backend\LIvekitAIVoice`
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions.md` (Part 3 "API Client Layer") before starting

## Previous Work

**TASK-01 is complete.** Here's what was done:
- 7 new Supabase tables created: `appointments`, `call_logs`, `settings`, `error_logs`, `campaigns`, `contact_memory`, `agent_profiles`
- `frontend/.env.local` now has `NEXT_PUBLIC_VOICE_BACKEND_URL=http://localhost:8000`
- `frontend/next.config.ts` now has proxy rewrites: `/voice-api/:path*` → `http://localhost:8000/api/:path*`
- The proxy is verified working — `curl http://localhost:3000/voice-api/stats` returns JSON

## Your Task

Create the **typed API client** and **React hooks** that the entire frontend will use to communicate with the FastAPI voice backend. This is the single source of truth for all frontend → backend REST calls. Every voice page built in later tasks will import from these files.

### File 1: `d:\clienthunter-pro\frontend\src\lib\voice-api.ts`

Create this file with the following requirements:

**Base URL constant:**
```typescript
const BASE = '/voice-api';
```
All requests go through the Next.js rewrite proxy (set up in TASK-01). No hardcoded `localhost:8000`.

**Generic fetch wrapper:**
Create an `async function api<T>(path: string, options?: RequestInit): Promise<T>` that:
- Prepends `BASE` to the path
- Sets `Content-Type: application/json` header by default
- Throws a descriptive `Error` on non-OK responses including the status code and response body text
- Returns parsed JSON typed as `T`

**TypeScript interfaces** — Define these types matching the FastAPI backend's response shapes exactly:

1. `CallRequest` — `{ phone: string; lead_name?: string; business_name?: string; service_type?: string; system_prompt?: string; agent_profile_id?: string }`
2. `CallLog` — `{ id: string; phone_number: string; lead_name: string | null; outcome: string | null; reason: string | null; duration_seconds: number | null; recording_url: string | null; notes: string | null; timestamp: string }`
3. `VoiceStats` — `{ total_calls: number; booked: number; not_interested: number; avg_duration_seconds: number; booking_rate_percent: number; outcomes: Record<string, number>; timeline: { date: string; count: number }[]; duration_by_outcome: Record<string, number> }`
4. `Appointment` — `{ id: string; name: string; phone: string; date: string; time: string; service: string; status: string; calcom_booking_uid?: string; created_at: string }`
5. `Campaign` — `{ id: string; name: string; status: 'active' | 'paused' | 'completed'; contacts_json: string; schedule_type: 'once' | 'daily' | 'weekdays'; schedule_time: string; call_delay_seconds: number; system_prompt: string | null; agent_profile_id: string | null; created_at: string; last_run_at: string | null; total_dispatched: number; total_failed: number }`
6. `CreateCampaignRequest` — `{ name: string; contacts: { phone: string; lead_name?: string; business_name?: string; service_type?: string }[]; schedule_type?: 'once' | 'daily' | 'weekdays'; schedule_time?: string; call_delay_seconds?: number; system_prompt?: string; agent_profile_id?: string }`
7. `AgentProfile` — `{ id: string; name: string; voice: string; model: string; system_prompt: string | null; enabled_tools: string; is_default: number; created_at: string }`
8. `CrmContact` — `{ phone_number: string; lead_name: string | null; total_calls: number; booked: number; last_call: string; last_outcome: string | null }`
9. `LogEntry` — `{ id: string; source: string; level: string; message: string; detail: string | null; timestamp: string }`

**API functions** — Export named functions for every backend endpoint. Each function must be typed with correct request/response types:

| Function | Method | Path | Returns |
|----------|--------|------|---------|
| `dispatchCall(data: CallRequest)` | POST | `/call` | `{ status: string; room: string; phone: string }` |
| `getCalls(page?, limit?)` | GET | `/calls?page=&limit=` | `CallLog[]` |
| `updateCallNotes(callId, notes)` | PATCH | `/calls/{id}/notes` | `{ status: string }` |
| `getVoiceStats()` | GET | `/stats` | `VoiceStats` |
| `getAppointments(date?)` | GET | `/appointments` | `Appointment[]` |
| `cancelAppointment(id)` | DELETE | `/appointments/{id}` | `{ status: string }` |
| `getPrompt()` | GET | `/prompt` | `{ prompt: string; is_custom: boolean }` |
| `savePrompt(prompt)` | POST | `/prompt` | `{ status: string }` |
| `resetPrompt()` | DELETE | `/prompt` | `{ status: string; prompt: string }` |
| `getBackendSettings()` | GET | `/settings` | `Record<string, { value: string; configured: boolean }>` |
| `saveBackendSettings(settings)` | POST | `/settings` | `{ status: string; count: number }` |
| `setupTrunk()` | POST | `/setup/trunk` | `{ status: string; trunk_id: string }` |
| `getLogs(limit?, level?, source?)` | GET | `/logs` | `LogEntry[]` |
| `clearLogs()` | DELETE | `/logs` | `{ status: string }` |
| `getCrmContacts()` | GET | `/crm` | `{ data: CrmContact[] }` |
| `getCrmCallHistory(phone)` | GET | `/crm/calls?phone=` | `{ data: CallLog[] }` |
| `getAgentProfiles()` | GET | `/agent-profiles` | `AgentProfile[]` |
| `getAgentProfile(id)` | GET | `/agent-profiles/{id}` | `AgentProfile` |
| `createAgentProfile(data)` | POST | `/agent-profiles` | `{ status: string; id: string }` |
| `updateAgentProfile(id, data)` | PUT | `/agent-profiles/{id}` | `{ status: string }` |
| `deleteAgentProfile(id)` | DELETE | `/agent-profiles/{id}` | `{ status: string }` |
| `setDefaultProfile(id)` | POST | `/agent-profiles/{id}/set-default` | `{ status: string }` |
| `getCampaigns()` | GET | `/campaigns` | `Campaign[]` |
| `createCampaign(data)` | POST | `/campaigns` | `{ status: string; campaign_id: string; campaign: Campaign }` |
| `deleteCampaign(id)` | DELETE | `/campaigns/{id}` | `{ status: string }` |
| `runCampaignNow(id)` | POST | `/campaigns/{id}/run` | `{ status: string; campaign_id: string }` |
| `updateCampaignStatus(id, status)` | PATCH | `/campaigns/{id}/status` | `{ status: string }` |

### File 2: `d:\clienthunter-pro\frontend\src\hooks\use-voice-stats.ts`

Create a React hook that fetches voice stats with loading/error state:

Requirements:
- Mark as `'use client'` at the top
- Import `useState`, `useEffect` from React
- Import `getVoiceStats` and `VoiceStats` type from `@/lib/voice-api`
- Return `{ stats: VoiceStats | null, loading: boolean, error: string | null, refetch: () => void }`
- Use cleanup flag (`cancelled = true` in useEffect return) to prevent state updates on unmounted components
- The `refetch` function should call `getVoiceStats().then(setStats)` for manual refresh

### Coding Conventions

Read `d:\clienthunter-pro\frontend\src\lib\supabase.ts` to see the existing pattern for lib files in this project. Follow these conventions:
- Single quotes, semicolons, trailing commas (es5) — see `d:\clienthunter-pro\frontend\.prettierrc`
- TypeScript strict mode is ON (`noUnusedLocals`, `noUnusedParameters`, `noUncheckedIndexedAccess`)
- Use `@/` path alias (maps to `src/`)
- All exports should be named exports (not default)

## Detailed TODO

- [ ] Step 1: Read `d:\clienthunter-pro\docs\instructions.md` Part 3 for the reference implementation
- [ ] Step 2: Read `d:\clienthunter-pro\Backend\LIvekitAIVoice\server.py` to verify all endpoint paths and request/response shapes match
- [ ] Step 3: Read `d:\clienthunter-pro\frontend\src\lib\supabase.ts` to match existing code style
- [ ] Step 4: Read `d:\clienthunter-pro\frontend\.prettierrc` for formatting rules
- [ ] Step 5: Create `d:\clienthunter-pro\frontend\src\lib\voice-api.ts` with all types and 26 API functions
- [ ] Step 6: Create `d:\clienthunter-pro\frontend\src\hooks\use-voice-stats.ts` with the React hook
- [ ] Step 7: Run `cd d:\clienthunter-pro\frontend; pnpm typecheck` to verify no TypeScript errors
- [ ] Step 8: Run `cd d:\clienthunter-pro\frontend; pnpm lint` to verify no lint errors

## Files to Read First

- `d:\clienthunter-pro\docs\instructions.md` — Part 3 has the reference code for voice-api.ts and the hook
- `d:\clienthunter-pro\Backend\LIvekitAIVoice\server.py` — All 21 endpoint definitions with exact paths, methods, request models, and response shapes
- `d:\clienthunter-pro\frontend\src\lib\supabase.ts` — Existing lib file pattern to match
- `d:\clienthunter-pro\frontend\.prettierrc` — Formatting rules (single quotes, semicolons, trailing commas)
- `d:\clienthunter-pro\frontend\tsconfig.json` — TypeScript config (strict mode, path aliases)

## Files to Create

- `d:\clienthunter-pro\frontend\src\lib\voice-api.ts` — Typed API client with all interfaces and 26 exported functions
- `d:\clienthunter-pro\frontend\src\hooks\use-voice-stats.ts` — React hook for voice dashboard stats

## Success Criteria

- [ ] `voice-api.ts` exists at `frontend/src/lib/voice-api.ts` with all 9 interfaces and 26 API functions (including `getAgentProfile` for single-profile fetch)
- [ ] `use-voice-stats.ts` exists at `frontend/src/hooks/use-voice-stats.ts` with proper loading/error/refetch pattern
- [ ] `pnpm typecheck` passes with zero errors (TypeScript strict mode)
- [ ] `pnpm lint` passes with zero errors
- [ ] Quick smoke test: Import `getVoiceStats` in the browser console or a temp component — calling it should hit `/voice-api/stats` and return data (requires backend running)
- [ ] All exports are named exports (can verify with: `import { dispatchCall, getCalls, getVoiceStats } from '@/lib/voice-api'`)
- [ ] No hardcoded URLs — everything goes through the `/voice-api` prefix

## Rules

- Read `/docs` folder for specifications before implementing
- Use `;` to chain PowerShell commands (not `&&`)
- Do NOT create any pages or components — only the two files listed above
- Do NOT modify any existing files
- Match the coding style of existing `src/lib/` files exactly
- All types must be exported so pages can import them
````

---

## TASK-03: Sidebar Navigation + Voice Dashboard Page

| | |
|---|---|
| **Area** | `FRONTEND` |
| **Difficulty** | `MEDIUM` |
| **Depends On** | TASK-02 |
| **Status** | ⬜ Not Started |

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 (App Router, Turbopack, pnpm), TypeScript strict, Tailwind CSS v4, shadcn/ui (New York style, zinc base)
- **Frontend root**: `d:\clienthunter-pro\frontend`
- **Design**: Dark industrial command-center theme — deep slate backgrounds, amber primary (`hsl(36 100% 50%)`), radar green accent (`hsl(140 60% 45%)`), Orbitron display font, JetBrains Mono body font, uppercase headings, tracking-wider/widest, subtle grid background pattern
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions.md` (Part 4 sections 4.1–4.3)

## Previous Work

**TASK-01 completed**: Database schema (7 tables), env var (`NEXT_PUBLIC_VOICE_BACKEND_URL`), Next.js proxy rewrites (`/voice-api/*` → backend).

**TASK-02 completed**: Two new files created:
- `frontend/src/lib/voice-api.ts` — Typed API client with 9 interfaces and 25 functions (e.g., `getVoiceStats()`, `dispatchCall()`, `getCalls()`, etc.)
- `frontend/src/hooks/use-voice-stats.ts` — React hook returning `{ stats, loading, error, refetch }`

Both pass `pnpm typecheck` and `pnpm lint`.

## Your Task

Do TWO things: update the sidebar navigation to include voice pages, and create the Voice Dashboard page at `/voice`.

### Part A — Update Sidebar Navigation

**File to modify**: `d:\clienthunter-pro\frontend\src\components\layout\dashboard-layout.tsx`

This file currently has a `routes` array with 4 items: Dashboard, Pipeline, Leads, Settings. Each route has `{ label, icon, href, active }`.

**Add a second navigation group** below the existing one, labeled "VOICE". Add these routes:

| Label | Href | Icon (from lucide-react) | Active when |
|-------|------|--------------------------|-------------|
| Voice Dashboard | `/voice` | `Phone` | `path === '/voice'` |
| Call Logs | `/voice/calls` | `PhoneCall` | `path === '/voice/calls'` |
| Appointments | `/voice/appointments` | `Calendar` | `path === '/voice/appointments'` |
| Campaigns | `/voice/campaigns` | `Megaphone` | `path.startsWith('/voice/campaigns')` |
| Agent Profiles | `/voice/agents` | `Bot` | `path === '/voice/agents'` |
| Prompt Editor | `/voice/prompt` | `MessageSquare` | `path === '/voice/prompt'` |
| CRM | `/voice/crm` | `Users` | `path === '/voice/crm'` |
| System Logs | `/voice/logs` | `Terminal` | `path === '/voice/logs'` |

**Implementation details:**
- Create a separate `voiceRoutes` array (same shape as existing `routes`)
- Add a NEW `<SidebarGroup>` below the existing NAVIGATION group
- Give it `<SidebarGroupLabel>` with text "VOICE" and same styling as the "NAVIGATION" label: `className="font-display text-xs font-semibold tracking-widest text-sidebar-foreground/40"`
- Render `voiceRoutes` with the exact same `<SidebarMenu>` / `<SidebarMenuItem>` / `<SidebarMenuButton>` pattern as the existing routes
- Import all needed icons from `lucide-react`: `Phone, PhoneCall, Calendar, Megaphone, Bot, MessageSquare, Users, Terminal`
- Keep ALL existing code intact — don't change the routes array, header, footer, or SidebarInset

### Part B — Create Voice Dashboard Page

**File to create**: `d:\clienthunter-pro\frontend\src\app\voice\page.tsx`

This is the main voice feature overview page. It displays aggregated stats from the backend.

**Page structure:**

```
┌─────────────────────────────────────────────────────┐
│ VOICE DASHBOARD                                      │
│ AI VOICE CALLING SYSTEM OVERVIEW                     │
├─────────────────────────────────────────────────────┤
│                                                      │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐│
│ │TOTAL CALLS│ │  BOOKED  │ │NOT INTER.│ │AVG DURA. ││
│ │    42     │ │    12    │ │    18    │ │  3m 24s  ││
│ │AI VOICE   │ │28.6% CONV│ │DECLINED  │ │PER CALL  ││
│ └──────────┘ └──────────┘ └──────────┘ └──────────┘│
│                                                      │
│ ┌───────────────────────┐ ┌────────────────────────┐│
│ │   OUTCOMES BREAKDOWN  │ │   14-DAY CALL TIMELINE ││
│ │                       │ │                        ││
│ │  ● Booked: 12 (28%)  │ │  ▐▐  ▐▐▐ ▐▐▐▐  ▐▐    ││
│ │  ● Not Int: 18 (43%) │ │  ▐▐  ▐▐▐ ▐▐▐▐  ▐▐    ││
│ │  ● No Answer: 8 (19%)│ │  ▐▐▐ ▐▐▐ ▐▐▐▐▐ ▐▐▐   ││
│ │  ● Callback: 4 (10%) │ │  May 3  ...  May 17    ││
│ └───────────────────────┘ └────────────────────────┘│
│                                                      │
│ ┌──────────────────────────────────────────────────┐│
│ │           AVG DURATION BY OUTCOME                 ││
│ │  Booked: ████████████████ 4m 12s                 ││
│ │  Not Interested: ████████ 2m 05s                 ││
│ │  No Answer: ███ 0m 45s                           ││
│ └──────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────┘
```

**Requirements:**

1. Mark as `'use client'`
2. Import `useVoiceStats` from `@/hooks/use-voice-stats`
3. Import `StatsCard` from `@/components/dashboard/stats-card` (reuse existing component)
4. Import icons from `lucide-react`: `Phone, Calendar, ThumbsDown, Clock`

**Stats Grid (top row):**
- Use the existing `<StatsCard>` component (already built, see `src/components/dashboard/stats-card.tsx`)
- 4 cards in a `grid gap-4 md:grid-cols-2 lg:grid-cols-4` layout:
  - TOTAL CALLS → `stats.total_calls` / icon `Phone` / description "AI VOICE CALLS"
  - BOOKED → `stats.booked` / icon `Calendar` / description `${stats.booking_rate_percent}% CONVERSION` / accentColor `text-accent`
  - NOT INTERESTED → `stats.not_interested` / icon `ThumbsDown` / description "DECLINED" / accentColor `text-destructive`
  - AVG DURATION → format `stats.avg_duration_seconds` as `Xm Ys` / icon `Clock` / description "PER CALL" / accentColor `text-primary`

**Outcomes Breakdown (bottom left):**
- A `<Card>` with title "OUTCOMES BREAKDOWN"
- Loop through `stats.outcomes` (a `Record<string, number>`)
- For each outcome, show a colored dot + label + count + percentage
- Use colors: booked=green (`text-accent`), not_interested=red (`text-destructive`), no_answer=yellow (`text-yellow-400`), callback=blue (`text-blue-400`), other=gray (`text-muted-foreground`)
- Style: `font-mono text-sm`, uppercase outcome names

**14-Day Timeline (bottom right):**
- A `<Card>` with title "CALL TIMELINE — 14 DAYS"
- Use `stats.timeline` (array of `{ date: string; count: number }`)
- Render as simple CSS bar chart: vertical bars proportional to count, date labels below
- Each bar: `bg-primary` (amber), rounded top, min-height 4px even for zero
- Max bar height relative to max count in the dataset
- Date labels: `font-mono text-[10px]`, show only day (e.g., "May 3")

**Duration by Outcome (full width bottom):**
- A `<Card>` with title "AVG DURATION BY OUTCOME"
- Use `stats.duration_by_outcome` (a `Record<string, number>` — seconds)
- Render as horizontal bar chart: bars proportional to duration, label + formatted time on right
- Same outcome colors as the breakdown section
- Format seconds as `Xm Ys`

**Loading state:** Show skeleton cards (same pattern as existing dashboard page — `animate-pulse rounded-lg bg-muted`)

**Error state:** Show error alert with retry button (same pattern as existing dashboard page)

**Empty state:** If `stats.total_calls === 0`, show the stats cards with zeros AND a banner: "No calls yet. Go to Leads → click 📞 Call to dispatch your first AI voice call."

### Design Rules

Match the EXACT design language of the existing dashboard at `frontend/src/app/page.tsx`:
- Page heading: `font-display text-3xl font-bold tracking-wider text-foreground` — text "VOICE DASHBOARD"
- Subtitle: `font-mono text-xs tracking-wide text-muted-foreground` — text "AI VOICE CALLING SYSTEM OVERVIEW"
- Cards: Use `<Card>` from `@/components/ui/card` with `className="border-border/50"`
- Card titles: `font-display text-xs font-semibold tracking-widest text-muted-foreground`
- All text uppercase where headings are used
- Use the existing color tokens from `globals.css` — do NOT invent new colors

## Detailed TODO

- [ ] Step 1: Read `d:\clienthunter-pro\frontend\src\components\layout\dashboard-layout.tsx` — understand the current sidebar structure
- [ ] Step 2: Read `d:\clienthunter-pro\frontend\src\app\page.tsx` — understand the dashboard layout pattern to replicate
- [ ] Step 3: Read `d:\clienthunter-pro\frontend\src\components\dashboard\stats-card.tsx` — understand the StatsCard component props
- [ ] Step 4: Read `d:\clienthunter-pro\frontend\src\app\globals.css` — understand the theme tokens and color variables
- [ ] Step 5: Read `d:\clienthunter-pro\frontend\src\hooks\use-voice-stats.ts` — understand the hook interface
- [ ] Step 6: Modify `dashboard-layout.tsx` — add Voice nav group with 8 routes
- [ ] Step 7: Create `d:\clienthunter-pro\frontend\src\app\voice\page.tsx` — full voice dashboard page
- [ ] Step 8: Run `cd d:\clienthunter-pro\frontend; pnpm typecheck` — verify no TypeScript errors
- [ ] Step 9: Run `cd d:\clienthunter-pro\frontend; pnpm lint` — verify no lint errors
- [ ] Step 10: Start the dev server (`pnpm dev`) and visually verify the sidebar shows the Voice section and `/voice` page renders

## Files to Read First

- `d:\clienthunter-pro\frontend\src\components\layout\dashboard-layout.tsx` — Current sidebar (134 lines, has routes array + SidebarGroup rendering)
- `d:\clienthunter-pro\frontend\src\app\page.tsx` — Existing dashboard (188 lines, has StatsCard usage + layout pattern)
- `d:\clienthunter-pro\frontend\src\components\dashboard\stats-card.tsx` — StatsCard component (46 lines, props: title, value, icon, description?, accentColor?)
- `d:\clienthunter-pro\frontend\src\app\globals.css` — Theme tokens (137 lines, dark industrial theme)
- `d:\clienthunter-pro\frontend\src\hooks\use-voice-stats.ts` — Created in TASK-02
- `d:\clienthunter-pro\frontend\src\lib\voice-api.ts` — Created in TASK-02 (VoiceStats type)

## Files to Create / Modify

- `d:\clienthunter-pro\frontend\src\components\layout\dashboard-layout.tsx` — **MODIFY**: Add voiceRoutes array + second SidebarGroup
- `d:\clienthunter-pro\frontend\src\app\voice\page.tsx` — **CREATE**: Voice dashboard page

## Success Criteria

- [ ] Sidebar shows TWO navigation groups: "NAVIGATION" (existing 4 items) and "VOICE" (new 8 items)
- [ ] Clicking "Voice Dashboard" in sidebar navigates to `/voice`
- [ ] `/voice` page renders with header "VOICE DASHBOARD"
- [ ] 4 stats cards display (TOTAL CALLS, BOOKED, NOT INTERESTED, AVG DURATION) — values may be zero if backend has no data
- [ ] Outcomes breakdown card renders (even if empty)
- [ ] 14-day timeline bar chart renders (even if flat/empty)
- [ ] Duration by outcome horizontal bars render (even if empty)
- [ ] Loading state shows skeleton cards while fetching
- [ ] Error state shows error message if backend is unreachable
- [ ] `pnpm typecheck` and `pnpm lint` pass with zero errors
- [ ] All existing pages still work (dashboard `/`, leads `/leads`, settings `/settings`)
- [ ] Voice nav items show active state (amber highlight) when on their respective pages

## Rules

- Follow the design system in `DESIGN_SYSTEM.md` if it exists
- Read `/docs` folder for specifications before implementing
- Use `;` to chain PowerShell commands (not `&&`)
- Do NOT create any other voice pages — only `/voice/page.tsx`
- Do NOT modify `page.tsx` (dashboard), `leads/page.tsx`, or `settings/page.tsx` — that's for later tasks
- Reuse existing `<StatsCard>` component — do NOT create a new stats card
- Use existing shadcn/ui `<Card>` component for chart sections
- All chart visualizations must be pure CSS/HTML (no chart libraries like recharts or chart.js)
````

---

## TASK-04: Call Logs Page

| | |
|---|---|
| **Area** | `FRONTEND` |
| **Difficulty** | `MEDIUM` |
| **Depends On** | TASK-02 |
| **Status** | ⬜ Not Started |

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 (App Router, Turbopack, pnpm), TypeScript strict, Tailwind CSS v4, shadcn/ui (New York style, zinc base)
- **Frontend root**: `d:\clienthunter-pro\frontend`
- **Design**: Dark industrial command-center theme — deep slate backgrounds, amber primary (`hsl(36 100% 50%)`), radar green accent (`hsl(140 60% 45%)`), Orbitron display font, JetBrains Mono body font, uppercase headings, tracking-wider/widest, subtle grid background pattern
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions.md` (Part 4 section 4.4)

## Previous Work

**TASK-01 completed**: Database schema, env vars, Next.js rewrite proxy setup.
**TASK-02 completed**: Typed API client `voice-api.ts` and `use-voice-stats.ts` hook created and verified.
**TASK-03 completed**: Sidebar updated with "VOICE" group and `Voice Dashboard` (/voice) built.

All files compile and pass strict lint/typecheck.

## Your Task

Create the **Call Logs page** at `/voice/calls`. This page allows users to view the complete history of outbound AI phone calls, filter them, listen to call recordings, and edit call-specific notes or summaries directly from the UI.

### File to Create: `d:\clienthunter-pro\frontend\src\app\voice\calls\page.tsx`

This page is a dashboard table featuring full call logs retrieved from the FastAPI voice backend.

**Page Structure & Features:**

1. **Header Section**:
   - Title: `CALL LOGS` in `font-display text-3xl font-bold tracking-wider text-foreground`
   - Subtitle: `SYSTEM OUTBOUND CALL ARCHIVE & RECORDINGS` in `font-mono text-xs tracking-wide text-muted-foreground`
   - Refresh button with an outline button + `RefreshCw` icon to refetch logs.

2. **Call Logs Table**:
   - Columns:
     - **LEAD / PHONE**: Shows the `lead_name` in strong bold uppercase, with the `phone_number` below it in muted mono font.
     - **DATE / TIME**: Shows the formatted date and time in a crisp mono font (e.g. `YYYY-MM-DD HH:MM`).
     - **DURATION**: Shows the formatted duration (e.g. `2m 45s`, or `12s` if under a minute) calculated from `duration_seconds`.
     - **OUTCOME**: Renders a custom badge matching the call outcome:
       - `booked`: Radar Green (`bg-accent/15 text-accent border border-accent/30`)
       - `not_interested`: Crimson Crimson (`bg-destructive/15 text-destructive border border-destructive/30`)
       - `no_answer` / `busy` / `failed`: Muted Slate (`bg-muted/30 text-muted-foreground border border-muted/50`)
       - Anything else: Blue/Amber outline (`bg-primary/10 text-primary border border-primary/20`)
     - **RECORDING**: Renders a compact native browser `<audio>` element if `recording_url` is present, styled with standard controls in a dark container, OR shows a simple "NO RECORDING" text badge if empty.
     - **ACTIONS**: A button styled with `lucide-react`'s `FileText` or `Edit3` to open the "Notes & Summary Editor" dialog/drawer for that specific call log.

3. **Notes Editor Modal/Dialog**:
   - Utilize shadcn's `<Dialog>` or `<Sheet>` to display call details when the edit action is clicked.
   - Inside the editor:
     - Title: `EDIT CALL NOTES` (bold uppercase font-display)
     - Display full metadata of the call (lead name, phone number, duration, outcome, reason).
     - Textarea: A dark textarea loaded with the current `call.notes`. Allow the user to edit it.
     - Save Button: Calls the `updateCallNotes(callId, notes)` API function.
       - While saving: show a spinner/loading state on the button.
       - On success: show a green success toast via `sonner` (`toast.success("Notes saved successfully")`), update the local state array of call logs, and close the dialog.
       - On failure: show a red error toast (`toast.error("Failed to save notes")`).

4. **Pagination Controls**:
   - At the bottom of the table, render "Previous" and "Next" pagination buttons.
   - Maintain a React state `page: number` (default 1) and limit constant of 20.
   - Query `getCalls(page, limit)` on page changes.
   - Disable "Previous" if `page === 1`. Disable "Next" if the number of logs returned in the current page is less than the limit (meaning it's the last page).

5. **Loading, Empty, & Error States**:
   - Loading: Renders 5-10 table skeleton rows (`animate-pulse`) while fetching.
   - Empty: If call logs array is empty, renders a clean slate: "No call logs archived yet. Outbound calls will appear here once campaigns or direct calls are made."
   - Error: Renders an error message with a retry button.

### Styling & Guidelines

- Layout: Keep the sidebar and top header layouts intact (rendered within `DashboardLayout`).
- Card/Table Container: Wrap the table in a `<Card className="border-border/50 bg-card/50 backdrop-blur-sm">` with `<CardContent className="p-0">`.
- Fonts: Monospace for telephone numbers, durations, timestamps, and outcomes. Large displays/titles in `font-display` tracking-wider.
- Toasts: Use the project's preconfigured `sonner` framework (`import { toast } from 'sonner'`).

## Detailed TODO

- [ ] Step 1: Read `d:\clienthunter-pro\docs\instructions.md` (Part 4, Section 4.4) for exact signatures.
- [ ] Step 2: Read `d:\clienthunter-pro\frontend\src\lib\voice-api.ts` to ensure import paths for `getCalls`, `updateCallNotes`, and `CallLog` interfaces are correct.
- [ ] Step 3: Read other lists or tables in the frontend (e.g. `src/components/leads/leads-table.tsx` or similar) to match style structure.
- [ ] Step 4: Create the folder `d:\clienthunter-pro\frontend\src\app\voice\calls` if it doesn't exist.
- [ ] Step 5: Create `page.tsx` within that folder.
- [ ] Step 6: Implement full states: logs list, paginated query, loading skeleton, edit call notes dialog, sonner toast alert.
- [ ] Step 7: Format duration properly (`math.floor(sec/60)m sec%60s`) and date cleanly.
- [ ] Step 8: Test TypeScript compiling by running `pnpm typecheck` in `frontend/`.
- [ ] Step 9: Test styling and linting by running `pnpm lint`.
- [ ] Step 10: Validate pagination and dialog saving triggers hit backend rewriting proxy `/voice-api/calls` successfully.

## Files to Read First

- `d:\clienthunter-pro\frontend\src\lib\voice-api.ts` — API client code.
- `d:\clienthunter-pro\docs\instructions.md` — Integration reference guide.
- `d:\clienthunter-pro\frontend\src\components\leads\leads-table.tsx` — Table layout/styling examples.

## Files to Create

- `d:\clienthunter-pro\frontend\src\app\voice\calls\page.tsx` — Call logs screen.

## Success Criteria

- [ ] Navigating to `/voice/calls` renders the "CALL LOGS" dashboard page.
- [ ] Call logs list fetches automatically from backend using `/voice-api/calls` proxy path.
- [ ] Badges for outcomes are color-coded (radar green, crimson red, slate gray).
- [ ] If `recording_url` exists, a playable HTML audio widget renders inline.
- [ ] Clicking "Edit Notes" opens a modal displaying that call log's details and a textarea loaded with its existing notes.
- [ ] Modifying notes and clicking "Save" calls `updateCallNotes`, updates the list inline, shows a positive toast alert, and closes the modal.
- [ ] Pagination controls work correctly to fetch subsequent pages.
- [ ] Compiles successfully without TypeScript or Linting warning/error constraints.

## Rules

- Reuse shadcn/ui components (`Dialog`, `Button`, `Input`, `Textarea`, `Badge`, `Card`) already installed.
- No third-party table libraries; use standard HTML `<table>` elements with Tailwind utility styling.
- Ensure strict TypeScript rules are complied with (always handle `null`/`undefined` fields in responses gracefully).
````

---

## TASK-05: Appointments & CRM Pages

| | |
|---|---|
| **Area** | `FRONTEND` |
| **Difficulty** | `MEDIUM` |
| **Depends On** | TASK-02 |
| **Status** | ⬜ Not Started |

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 (App Router, Turbopack, pnpm), TypeScript strict, Tailwind CSS v4, shadcn/ui (New York style, zinc base)
- **Frontend root**: `d:\clienthunter-pro\frontend`
- **Design**: Dark industrial command-center theme — deep slate backgrounds, amber primary (`hsl(36 100% 50%)`), radar green accent (`hsl(140 60% 45%)`), Orbitron display font, JetBrains Mono body font, uppercase headings, tracking-wider/widest, subtle grid background pattern
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions.md` (Part 4 sections 4.1, 4.3)

## Previous Work

**TASK-01 completed**: Database schema, env vars, Next.js rewrite proxy setup.
**TASK-02 completed**: Typed API client `voice-api.ts` and `use-voice-stats.ts` hook created and verified.
**TASK-03 completed**: Sidebar updated with "VOICE" group and `Voice Dashboard` (/voice) built.
**TASK-04 completed**: Call logs dashboard (`/voice/calls`) page built with call records, native HTML recordings player, and call notes editor.

All files compile and pass strict lint/typecheck.

## Your Task

Create the **Appointments page** and the **CRM Contacts page** under `/voice/appointments` and `/voice/crm` respectively. These two pages pull real-time database details via our Next.js backend proxy.

---

### Part A — Create Appointments Page (`/voice/appointments/page.tsx`)

This page tracks calendar bookings registered through voice agent tools (like Cal.com) during outbound calling sessions.

**Features & Layout:**
1. **Header Section**:
   - Title: `APPOINTMENTS` in `font-display text-3xl font-bold tracking-wider text-foreground`
   - Subtitle: `VOICE AGENT BOOKINGS & SCHEDULING CALENDAR` in `font-mono text-xs tracking-wide text-muted-foreground`
2. **Date Picker Filter**:
   - A date selection filter (using a styled input `type="date"` or shadcn's calendar popover).
   - If selected, calls `getAppointments(selectedDate)`. If cleared, calls `getAppointments()` (all appointments).
3. **Appointments Grid / List**:
   - Grid layout (`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4`).
   - Cards display:
     - Name (in bold uppercase)
     - Phone Number (in monospace font)
     - Date & Time (in monospace highlight)
     - Service category (e.g. `web design consultation`)
     - Status badge (e.g. `booked` styled green, `cancelled` styled red)
     - Cal.com booking UID (if present, as small muted mono text)
4. **Cancellation Flow**:
   - A red "Cancel Booking" outline button on each card.
   - Triggers `cancelAppointment(appointment.id)` after confirmation.
   - Shows local loading spinners on the cancelling button, shows positive/negative toast alerts using `sonner`, and removes/updates the card dynamically in local state.
5. **Loading, Empty & Error States**:
   - Skeleton grid layout using animate-pulse.
   - Empty banner: "No appointments scheduled. Successful voice calling pitches will record bookings here."

---

### Part B — Create CRM Page (`/voice/crm/page.tsx`)

This page centralizes CRM voice records, showing which prospective leads have been dialed, how many times, and their cumulative historical logs.

**Features & Layout:**
1. **Header Section**:
   - Title: `CRM VOICE HISTORY` in `font-display text-3xl font-bold tracking-wider text-foreground`
   - Subtitle: `CENTRAL CUSTOMER DATABASE WITH DIALED HISTORY` in `font-mono text-xs tracking-wide text-muted-foreground`
2. **Contacts List Panel**:
   - A clean layout mapping all contacts fetched via `getCrmContacts()`.
   - Each row/card lists:
     - Contact name (bold uppercase)
     - Phone Number (monospace)
     - Totals dials/calls (`crmContact.total_calls`) and successful booked count (`crmContact.booked`)
     - Last Dial timestamp and last outcome badge
3. **Expandable Calling History (Accordion / Collapsible Drawer)**:
   - Clicking a contact expands a collapsible section (or an accordion using shadcn/ui Accordion).
   - Once expanded, the page lazy-loads the history by triggering `getCrmCallHistory(contact.phone_number)`.
   - Renders a nested vertical timeline list containing their full history:
     - Badge for outcome (e.g. booked, busy, no_answer)
     - Format seconds to duration
     - Timestamp
     - Notes summary text
     - Audio player link if `recording_url` is present
4. **Search Filter**:
   - A simple client-side search text input searching by name or phone number.
5. **Loading, Empty & Error States**:
   - Fully loaded with skeletons and graceful fallback error displays.

### Design Aesthetics

- Cards: Use `<Card className="border-border/50 bg-card/50 backdrop-blur-sm">`
- Badges: Styled dynamically based on status and outcomes:
  - `booked`: Green (`bg-accent/15 text-accent border border-accent/30`)
  - `cancelled`/`not_interested`: Red (`bg-destructive/15 text-destructive border border-destructive/30`)
- Fonts: Monospace for numbers, durations, timestamps. Custom heavy fonts for primary labels.

## Detailed TODO

- [ ] Step 0: Verify shadcn/ui `Accordion` component is installed. If not, run: `cd d:\clienthunter-pro\frontend; npx shadcn@latest add accordion`
- [ ] Step 1: Create folders `d:\clienthunter-pro\frontend\src\app\voice\appointments` and `d:\clienthunter-pro\frontend\src\app\voice\crm` if they don't exist.
- [ ] Step 2: Implement `/voice/appointments/page.tsx`. Ensure date filters are active and cancellation flow hits `/voice-api/appointments/{id}` with toast alerts.
- [ ] Step 3: Implement `/voice/crm/page.tsx`. Integrate `getCrmContacts` with client-side name/phone filter.
- [ ] Step 4: Add collapsible layout for contacts in `/voice/crm`. Integrate lazy-loading call history fetching `getCrmCallHistory` on toggle open.
- [ ] Step 5: Test TypeScript compiling in frontend root (`pnpm typecheck`).
- [ ] Step 6: Test lints in frontend root (`pnpm lint`).
- [ ] Step 7: Verify all imports match existing client functions defined in `@/lib/voice-api.ts`.

## Files to Read First

- `d:\clienthunter-pro\frontend\src\lib\voice-api.ts` — Voice API interfaces (`Appointment`, `CrmContact`, `CallLog`) and client functions.
- `d:\clienthunter-pro\docs\instructions.md` — Integration reference guide.

## Files to Create

- `d:\clienthunter-pro\frontend\src\app\voice\appointments/page.tsx` — Appointments page.
- `d:\clienthunter-pro\frontend\src\app\voice\crm/page.tsx` — CRM Contacts page.

## Success Criteria

- [ ] Navigating to `/voice/appointments` shows scheduled voice bookings.
- [ ] Date filtering and cancellation flow work correctly with instant toast alerts.
- [ ] Navigating to `/voice/crm` lists unique customer profiles with call counts.
- [ ] Collapsing/expanding a contact correctly triggers `getCrmCallHistory` and renders a nested timeline of their calling history.
- [ ] Grids and layout structures respond seamlessly to mobile/desktop screens.
- [ ] The app compiles successfully with zero TypeScript check errors or linting violations.

## Rules

- Do NOT use heavy third-party grid/accordion libraries; use standard Tailwind transitions and pure React toggles or existing shadcn/ui components (`Accordion`).
- Reuse existing shadcn elements (`Dialog`, `Badge`, `Button`, `Card`, `Input`).
- Strict typing must be enforced on all maps, lists, and handlers.
````

---

> [!NOTE]
> **Tasks 6-10** are located in the Part 2 file: [FR_BD_CONNECTION_PROMPT_PART2.md](file:///d:/clienthunter-pro/docs/FR_BD_CONNECTION_PROMPT_PART2.md) to keep files concise and avoid text truncation.
