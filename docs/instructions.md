# ClientHunter Pro — Backend ↔ Frontend Integration Guide

> **Version**: 2.0 · **Last Updated**: 2026-05-17
> **Scope**: Connecting the FastAPI + LiveKit AI Voice backend (`Backend/LIvekitAIVoice/`) into the Next.js 15 frontend (`frontend/`).

## UNIFIED ARCHITECTURE OVERVIEW

This guide covers **Stage 2** (AI Voice Calling) integration into the existing **Stage 1** (Lead Outreach) system. The full unified pipeline:

```
┌──────────────────────────────────────────────────────────────────────────┐
│                     CLIENTHUNTER PRO — UNIFIED PIPELINE                  │
│                                                                          │
│  STAGE 1: LEAD OUTREACH (TypeScript/Next.js — BUILT ✅)                  │
│  Scraper → AI Scorer → HTML Preview → Outbound (Email/WhatsApp)          │
│       ↓          ↓            ↓              ↓                           │
│  ┌─────────────────────────────────────────────────────────────┐        │
│  │              SUPABASE (Shared PostgreSQL)                    │        │
│  │  leads │ call_logs │ campaigns │ appointments │ settings     │        │
│  └───────────────────────┬─────────────────────────────────────┘        │
│                           │                                              │
│  STAGE 2: AI VOICE CALLING (Python/FastAPI — BUILT ✅, NOT CONNECTED ❌) │
│  Call Scheduler → Check System → AI Voice Agent (LiveKit + Gemini)       │
│       ↓                                    ↓                             │
│                                     SIP/PSTN (Vobiz)                     │
│                                                                          │
│  DASHBOARD (Next.js — VOICE PAGES NOT BUILT ❌)                          │
│  Lead Mgmt │ Voice Dashboard │ Campaigns │ CRM │ Settings                │
└──────────────────────────────────────────────────────────────────────────┘
```

> **Correct Pipeline Order (Stage 1)**:
> `Scraper → DB → AI Scorer → DB → HTML Preview → DB → Outbound (Email/WhatsApp) → DB`
> *(WhatsApp/Email is the LAST step, not in the middle)*
>
> For the full architecture details, see `frontend/docs/architecture.md`.

---

---

## TABLE OF CONTENTS

| Part | Title |
|------|-------|
| **1** | Architecture & Shared Database |
| **2** | Environment & Configuration |
| **3** | API Client Layer (Frontend) |
| **4** | Frontend Pages & Components |
| **5** | Deployment & Production Checklist |

---

# PART 1 — Architecture & Shared Database

## 1.1 System Topology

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

## 1.2 Communication Pattern

The frontend and backend share **one Supabase project**. They interact via two channels:

| Channel | Direction | Purpose |
|---------|-----------|---------|
| **Supabase Direct** | Frontend → DB | Read leads, dashboard stats, lead management |
| **FastAPI REST** | Frontend → Backend → LiveKit | Voice calls, campaigns, agent profiles, system settings |

> **Key Rule**: The frontend reads lead data **directly from Supabase** (existing pattern). For all **voice/calling features**, it calls the **FastAPI backend** REST endpoints.

## 1.3 Shared Supabase Schema

Run the backend's `supabase_schema.sql` in your Supabase Dashboard → SQL Editor. This adds the following tables **alongside** the existing `leads` table:

| Table | Purpose | Written By |
|-------|---------|-----------|
| `call_logs` | AI agent call outcomes | Backend (agent.py) |
| `appointments` | Booked appointments | Backend (tools.py) |
| `settings` | Key-value config store | Backend + Frontend |
| `error_logs` | System/agent logs | Backend |
| `campaigns` | Outbound calling campaigns | Backend (server.py) |
| `contact_memory` | AI memory across calls | Backend (tools.py) |
| `agent_profiles` | Reusable agent personas | Backend (server.py) |

## 1.4 Backend API Endpoint Reference

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `POST` | `/api/call` | Dispatch a single AI voice call |
| `GET` | `/api/calls?page=1&limit=20` | List call logs (paginated) |
| `PATCH` | `/api/calls/{id}/notes` | Update call notes |
| `GET` | `/api/stats` | Dashboard statistics |
| `GET` | `/api/appointments?date=YYYY-MM-DD` | List appointments |
| `DELETE` | `/api/appointments/{id}` | Cancel an appointment |
| `GET/POST/DELETE` | `/api/prompt` | Get/Save/Reset system prompt |
| `GET/POST` | `/api/settings` | Get/Save backend settings |
| `POST` | `/api/setup/trunk` | Create SIP trunk (one-time) |
| `GET/DELETE` | `/api/logs` | Get/Clear system logs |
| `GET` | `/api/crm` | Get CRM contacts |
| `GET` | `/api/crm/calls?phone=+91...` | Get calls for a contact |
| `GET/POST` | `/api/agent-profiles` | List/Create agent profiles |
| `GET/PUT/DELETE` | `/api/agent-profiles/{id}` | CRUD single profile |
| `POST` | `/api/agent-profiles/{id}/set-default` | Set default profile |
| `GET/POST` | `/api/campaigns` | List/Create campaigns |
| `DELETE` | `/api/campaigns/{id}` | Delete campaign |
| `POST` | `/api/campaigns/{id}/run` | Trigger campaign now |
| `PATCH` | `/api/campaigns/{id}/status` | Pause/Resume/Complete |

---

# PART 2 — Environment & Configuration

## 2.1 Backend Environment Variables

Create `Backend/LIvekitAIVoice/.env` from the provided `.env.example`:

```env
# ── REQUIRED ──────────────────────────────────────────

# LiveKit Cloud (cloud.livekit.io → Project → Keys)
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=APIxxxxxxxxxxxxxxxxx
LIVEKIT_API_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Google Gemini (aistudio.google.com/app/apikey)
GOOGLE_API_KEY=AIzaSyxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
GEMINI_MODEL=gemini-3.1-flash-live-preview
GEMINI_TTS_VOICE=Aoede
USE_GEMINI_REALTIME=true

# Vobiz SIP Telephony (vobiz.ai)
VOBIZ_SIP_DOMAIN=xxxxxxxx.sip.vobiz.ai
VOBIZ_USERNAME=your_username
VOBIZ_PASSWORD=your_password
VOBIZ_OUTBOUND_NUMBER=+919876543210
OUTBOUND_TRUNK_ID=ST_xxxxxxxxxxxxxxxx      # Set after /api/setup/trunk
DEFAULT_TRANSFER_NUMBER=+919876543210

# Supabase (same project as frontend)
SUPABASE_URL=https://xxxxxxxxxxxxxxxx.supabase.co
SUPABASE_SERVICE_KEY=eyJhbGciOi...         # ⚠ SERVICE key, not anon key

# ── OPTIONAL ──────────────────────────────────────────
# S3_ACCESS_KEY_ID=                         # Call recordings
# CALCOM_API_KEY=                           # Calendar booking sync
# TWILIO_ACCOUNT_SID=                       # SMS confirmations
# DEEPGRAM_API_KEY=                         # Pipeline fallback STT
```

> **⚠ Critical**: The backend uses the Supabase **SERVICE role key** (full access, bypasses RLS). The frontend uses the **anon/public key**. These are different keys from the same project.

## 2.2 Frontend Environment Variables

The frontend already has its `.env` / `.env.local`. Add ONE new variable for the backend URL:

```env
# Add to frontend/.env.local (existing vars stay unchanged)
NEXT_PUBLIC_VOICE_BACKEND_URL=http://localhost:8000
```

This is the **only** new env var needed on the frontend side. All existing Supabase/Apify/Mailgun vars remain as-is.

## 2.3 Next.js API Proxy (CORS Solution)

Since the FastAPI backend runs on `:8000` and Next.js on `:3000`, you need a proxy to avoid CORS issues. Add rewrites to `frontend/next.config.ts`:

```typescript
// frontend/next.config.ts
import type { NextConfig } from 'next';

const VOICE_BACKEND_URL = process.env.NEXT_PUBLIC_VOICE_BACKEND_URL || 'http://localhost:8000';

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        // Proxy all /voice-api/* requests to the FastAPI backend
        source: '/voice-api/:path*',
        destination: `${VOICE_BACKEND_URL}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
```

**How it works**: Frontend calls `/voice-api/call` → Next.js proxies to `http://localhost:8000/api/call`. No CORS headers needed.

## 2.4 Starting Both Services

### Terminal 1 — Frontend (Next.js)
```powershell
cd d:\clienthunter-pro\frontend
pnpm run dev
# → http://localhost:3000
```

### Terminal 2 — Backend (FastAPI + Agent)

**Option A: Separate processes (recommended for development)**
```powershell
cd d:\clienthunter-pro\Backend\LIvekitAIVoice

# Install Python dependencies (first time only)
pip install -r requirements.txt

# Start FastAPI server
uvicorn server:app --host 0.0.0.0 --port 8000 --reload
```

```powershell
# In a third terminal — Start the LiveKit agent worker
cd d:\clienthunter-pro\Backend\LIvekitAIVoice
python agent.py start
```

**Option B: Docker (production)**
```powershell
cd d:\clienthunter-pro\Backend\LIvekitAIVoice
docker compose up --build
# → Starts both uvicorn + agent.py via start.sh
```

## 2.5 First-Time Setup Checklist

```
[ ] 1. Run supabase_schema.sql in Supabase Dashboard → SQL Editor
[ ] 2. Copy Backend/.env.example → Backend/.env and fill in credentials
[ ] 3. Add NEXT_PUBLIC_VOICE_BACKEND_URL=http://localhost:8000 to frontend/.env.local
[ ] 4. Update frontend/next.config.ts with the rewrite proxy rules
[ ] 5. pip install -r requirements.txt in Backend/LIvekitAIVoice/
[ ] 6. Start backend: uvicorn server:app --port 8000
[ ] 7. Start agent: python agent.py start
[ ] 8. Start frontend: pnpm run dev
[ ] 9. Hit POST /voice-api/setup/trunk (one-time SIP trunk creation)
[ ] 10. Test: POST /voice-api/call with a test phone number
```

---

# PART 3 — API Client Layer (Frontend)

## 3.1 Create the Voice API Client

Create a new file at `frontend/src/lib/voice-api.ts`. This is the **single source of truth** for all frontend → backend communication:

```typescript
// frontend/src/lib/voice-api.ts
// ─────────────────────────────────────────────────────────────
// Typed API client for the FastAPI Voice Backend
// All requests go through Next.js rewrite proxy: /voice-api/*
// ─────────────────────────────────────────────────────────────

const BASE = '/voice-api';

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const errorBody = await res.text();
    throw new Error(`Voice API error (${res.status}): ${errorBody}`);
  }
  return res.json() as Promise<T>;
}

// ── Types ────────────────────────────────────────────────────

export interface CallRequest {
  phone: string;             // E.164 format: +919876543210
  lead_name?: string;
  business_name?: string;
  service_type?: string;
  system_prompt?: string;
  agent_profile_id?: string;
}

export interface CallLog {
  id: string;
  phone_number: string;
  lead_name: string | null;
  outcome: string | null;
  reason: string | null;
  duration_seconds: number | null;
  recording_url: string | null;
  notes: string | null;
  timestamp: string;
}

export interface VoiceStats {
  total_calls: number;
  booked: number;
  not_interested: number;
  avg_duration_seconds: number;
  booking_rate_percent: number;
  outcomes: Record<string, number>;
  timeline: { date: string; count: number }[];
  duration_by_outcome: Record<string, number>;
}

export interface Appointment {
  id: string;
  name: string;
  phone: string;
  date: string;
  time: string;
  service: string;
  status: string;
  calcom_booking_uid?: string;
  created_at: string;
}

export interface Campaign {
  id: string;
  name: string;
  status: 'active' | 'paused' | 'completed';
  contacts_json: string;
  schedule_type: 'once' | 'daily' | 'weekdays';
  schedule_time: string;
  call_delay_seconds: number;
  system_prompt: string | null;
  agent_profile_id: string | null;
  created_at: string;
  last_run_at: string | null;
  total_dispatched: number;
  total_failed: number;
}

export interface AgentProfile {
  id: string;
  name: string;
  voice: string;
  model: string;
  system_prompt: string | null;
  enabled_tools: string;
  is_default: number;
  created_at: string;
}

export interface CrmContact {
  phone_number: string;
  lead_name: string | null;
  total_calls: number;
  booked: number;
  last_call: string;
  last_outcome: string | null;
}

export interface LogEntry {
  id: string;
  source: string;
  level: string;
  message: string;
  detail: string | null;
  timestamp: string;
}

// ── Call Dispatch ────────────────────────────────────────────

export const dispatchCall = (data: CallRequest) =>
  api<{ status: string; room: string; phone: string }>('/call', {
    method: 'POST',
    body: JSON.stringify(data),
  });

// ── Call Logs ────────────────────────────────────────────────

export const getCalls = (page = 1, limit = 20) =>
  api<CallLog[]>(`/calls?page=${page}&limit=${limit}`);

export const updateCallNotes = (callId: string, notes: string) =>
  api<{ status: string }>(`/calls/${callId}/notes`, {
    method: 'PATCH',
    body: JSON.stringify({ notes }),
  });

// ── Stats ────────────────────────────────────────────────────

export const getVoiceStats = () => api<VoiceStats>('/stats');

// ── Appointments ─────────────────────────────────────────────

export const getAppointments = (date?: string) =>
  api<Appointment[]>(`/appointments${date ? `?date=${date}` : ''}`);

export const cancelAppointment = (id: string) =>
  api<{ status: string }>(`/appointments/${id}`, { method: 'DELETE' });

// ── System Prompt ────────────────────────────────────────────

export const getPrompt = () =>
  api<{ prompt: string; is_custom: boolean }>('/prompt');

export const savePrompt = (prompt: string) =>
  api<{ status: string }>('/prompt', {
    method: 'POST',
    body: JSON.stringify({ prompt }),
  });

export const resetPrompt = () =>
  api<{ status: string; prompt: string }>('/prompt', { method: 'DELETE' });

// ── Settings ─────────────────────────────────────────────────

export const getBackendSettings = () =>
  api<Record<string, { value: string; configured: boolean }>>('/settings');

export const saveBackendSettings = (settings: Record<string, string>) =>
  api<{ status: string; count: number }>('/settings', {
    method: 'POST',
    body: JSON.stringify({ settings }),
  });

// ── SIP Trunk Setup ──────────────────────────────────────────

export const setupTrunk = () =>
  api<{ status: string; trunk_id: string }>('/setup/trunk', { method: 'POST' });

// ── Logs ─────────────────────────────────────────────────────

export const getLogs = (limit = 200, level?: string, source?: string) => {
  const params = new URLSearchParams({ limit: String(limit) });
  if (level) params.set('level', level);
  if (source) params.set('source', source);
  return api<LogEntry[]>(`/logs?${params}`);
};

export const clearLogs = () =>
  api<{ status: string }>('/logs', { method: 'DELETE' });

// ── CRM ──────────────────────────────────────────────────────

export const getCrmContacts = () =>
  api<{ data: CrmContact[] }>('/crm');

export const getCrmCallHistory = (phone: string) =>
  api<{ data: CallLog[] }>(`/crm/calls?phone=${encodeURIComponent(phone)}`);

// ── Agent Profiles ───────────────────────────────────────────

export const getAgentProfiles = () => api<AgentProfile[]>('/agent-profiles');

export const createAgentProfile = (data: {
  name: string; voice?: string; model?: string;
  system_prompt?: string; enabled_tools?: string; is_default?: boolean;
}) => api<{ status: string; id: string }>('/agent-profiles', {
  method: 'POST', body: JSON.stringify(data),
});

export const updateAgentProfile = (id: string, data: {
  name: string; voice?: string; model?: string;
  system_prompt?: string; enabled_tools?: string; is_default?: boolean;
}) => api<{ status: string }>(`/agent-profiles/${id}`, {
  method: 'PUT', body: JSON.stringify(data),
});

export const deleteAgentProfile = (id: string) =>
  api<{ status: string }>(`/agent-profiles/${id}`, { method: 'DELETE' });

export const setDefaultProfile = (id: string) =>
  api<{ status: string }>(`/agent-profiles/${id}/set-default`, { method: 'POST' });

// ── Campaigns ────────────────────────────────────────────────

export interface CreateCampaignRequest {
  name: string;
  contacts: { phone: string; lead_name?: string; business_name?: string; service_type?: string }[];
  schedule_type?: 'once' | 'daily' | 'weekdays';
  schedule_time?: string;
  call_delay_seconds?: number;
  system_prompt?: string;
  agent_profile_id?: string;
}

export const getCampaigns = () => api<Campaign[]>('/campaigns');

export const createCampaign = (data: CreateCampaignRequest) =>
  api<{ status: string; campaign_id: string; campaign: Campaign }>('/campaigns', {
    method: 'POST', body: JSON.stringify(data),
  });

export const deleteCampaign = (id: string) =>
  api<{ status: string }>(`/campaigns/${id}`, { method: 'DELETE' });

export const runCampaignNow = (id: string) =>
  api<{ status: string; campaign_id: string }>(`/campaigns/${id}/run`, { method: 'POST' });

export const updateCampaignStatus = (id: string, status: 'active' | 'paused' | 'completed') =>
  api<{ status: string }>(`/campaigns/${id}/status`, {
    method: 'PATCH', body: JSON.stringify({ status }),
  });
```

## 3.2 Usage Pattern in Components

```tsx
// Example: dispatching a call from a lead detail page
'use client';

import { dispatchCall } from '@/lib/voice-api';
import { useState } from 'react';

export function CallButton({ phone, leadName }: { phone: string; leadName: string }) {
  const [loading, setLoading] = useState(false);

  const handleCall = async () => {
    setLoading(true);
    try {
      const result = await dispatchCall({
        phone,
        lead_name: leadName,
        business_name: 'ClientHunter Pro',
        service_type: 'web design consultation',
      });
      console.log('Call dispatched:', result.room);
    } catch (err) {
      console.error('Call failed:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button onClick={handleCall} disabled={loading}>
      {loading ? 'Dialing...' : '📞 Call Lead'}
    </button>
  );
}
```

## 3.3 React Hook for Voice Stats

```typescript
// frontend/src/hooks/use-voice-stats.ts
'use client';

import { useState, useEffect } from 'react';
import { getVoiceStats, type VoiceStats } from '@/lib/voice-api';

export function useVoiceStats() {
  const [stats, setStats] = useState<VoiceStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await getVoiceStats();
        if (!cancelled) setStats(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load stats');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return { stats, loading, error, refetch: () => getVoiceStats().then(setStats) };
}
```

---

# PART 4 — Frontend Pages & Components

## 4.1 New Pages to Create

Add these routes under `frontend/src/app/` to expose voice features:

```
frontend/src/app/
├── page.tsx                          # Existing dashboard (add voice stats cards)
├── leads/page.tsx                    # Existing leads table (add "Call" button per row)
├── voice/                            # ── NEW: Voice feature section ──
│   ├── page.tsx                      # Voice dashboard (call stats, timeline chart)
│   ├── calls/page.tsx                # Call log table with filters
│   ├── appointments/page.tsx         # Appointment calendar/list view
│   ├── campaigns/page.tsx            # Campaign list + create form
│   ├── campaigns/[id]/page.tsx       # Campaign detail + run/pause controls
│   ├── agents/page.tsx               # Agent profile CRUD
│   ├── prompt/page.tsx               # System prompt editor
│   ├── crm/page.tsx                  # CRM contacts with call history
│   └── logs/page.tsx                 # System logs viewer
├── settings/page.tsx                 # Existing settings (add Voice Backend tab)
```

## 4.2 Navigation Update

Add a "Voice" section to the sidebar layout in `frontend/src/components/layout/`:

```typescript
// Add to your sidebar navigation config
const voiceNavItems = [
  { label: 'VOICE DASHBOARD', href: '/voice',              icon: 'Phone'         },
  { label: 'CALL LOGS',       href: '/voice/calls',        icon: 'PhoneCall'     },
  { label: 'APPOINTMENTS',    href: '/voice/appointments',  icon: 'Calendar'      },
  { label: 'CAMPAIGNS',       href: '/voice/campaigns',     icon: 'Megaphone'     },
  { label: 'AGENT PROFILES',  href: '/voice/agents',        icon: 'Bot'           },
  { label: 'PROMPT EDITOR',   href: '/voice/prompt',        icon: 'MessageSquare' },
  { label: 'CRM',             href: '/voice/crm',           icon: 'Users'         },
  { label: 'SYSTEM LOGS',     href: '/voice/logs',          icon: 'Terminal'      },
];
```

## 4.3 Page → API Client Mapping

Each page imports from `@/lib/voice-api` — no direct Supabase calls for voice data:

| Page | API Functions Used | Data Displayed |
|------|--------------------|----------------|
| `/voice` | `getVoiceStats()` | Total calls, booking rate, outcomes pie chart, 14-day timeline |
| `/voice/calls` | `getCalls()`, `updateCallNotes()` | Paginated call log table with outcome badges |
| `/voice/appointments` | `getAppointments()`, `cancelAppointment()` | Appointment list with date filter, cancel action |
| `/voice/campaigns` | `getCampaigns()`, `createCampaign()`, `deleteCampaign()` | Campaign cards with status, contact count |
| `/voice/campaigns/[id]` | `runCampaignNow()`, `updateCampaignStatus()` | Campaign detail, run/pause/complete controls |
| `/voice/agents` | `getAgentProfiles()`, `createAgentProfile()`, `updateAgentProfile()`, `deleteAgentProfile()` | Profile cards with voice/model config |
| `/voice/prompt` | `getPrompt()`, `savePrompt()`, `resetPrompt()` | Textarea editor with save/reset |
| `/voice/crm` | `getCrmContacts()`, `getCrmCallHistory()` | Contact list → expandable call history |
| `/voice/logs` | `getLogs()`, `clearLogs()` | Log table with level/source filters |
| `/leads` (existing) | `dispatchCall()` | "📞 Call" button in lead row actions |
| `/settings` (existing) | `getBackendSettings()`, `saveBackendSettings()`, `setupTrunk()` | Voice Backend settings tab |

## 4.4 Integrating Voice Stats into Existing Dashboard

Update `frontend/src/app/page.tsx` to include voice statistics alongside lead stats:

```tsx
// Add to the existing dashboard page.tsx imports:
import { useVoiceStats } from '@/hooks/use-voice-stats';

// Inside the DashboardPage component, after existing stats:
const { stats: voiceStats, loading: voiceLoading } = useVoiceStats();

// Add new StatsCards to the grid:
<StatsCard
  title="CALLS MADE"
  value={voiceStats?.total_calls ?? 0}
  icon={Phone}
  description="AI VOICE CALLS"
  accentColor="text-blue-500"
/>
<StatsCard
  title="BOOKED"
  value={voiceStats?.booked ?? 0}
  icon={Calendar}
  description={`${voiceStats?.booking_rate_percent ?? 0}% CONVERSION`}
  accentColor="text-green-500"
/>
```

## 4.5 Adding "Call Lead" to Leads Table

In the existing leads table component, add a call action button:

```tsx
// In leads table row actions
import { dispatchCall } from '@/lib/voice-api';
import { normalisePhoneE164 } from '@/outbound';

// Per-row action
const handleCallLead = async (lead: Lead) => {
  if (!lead.phone) return;
  try {
    const result = await dispatchCall({
      phone: normalisePhoneE164(lead.phone),
      lead_name: lead.name,
      service_type: lead.business_type ?? 'web design',
    });
    toast.success(`Call dispatched to ${lead.name}`);
  } catch (err) {
    toast.error(`Call failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
  }
};
```

## 4.6 Settings Page: Voice Backend Tab

Add a new tab to the existing settings page for backend credentials:

```tsx
// Key pattern: fetch backend settings, display as form, save back
import { getBackendSettings, saveBackendSettings, setupTrunk } from '@/lib/voice-api';

// On load:
const settings = await getBackendSettings();
// settings = { LIVEKIT_URL: { value: "wss://...", configured: true }, ... }

// Sensitive keys show "●●●●● (configured)" with a "reconfigure" button
// Non-sensitive keys show the actual value in an input field

// Save handler:
await saveBackendSettings({ LIVEKIT_URL: newUrl, GOOGLE_API_KEY: newKey });

// SIP Trunk setup button (one-time):
const { trunk_id } = await setupTrunk();
```

---

# PART 5 — Deployment & Production Checklist

## 5.1 Production Architecture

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

## 5.2 Vercel Frontend Deployment

### Environment Variables (Vercel Dashboard → Settings → Environment Variables)

```env
# Existing frontend vars
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_KEY=eyJ...

# NEW: Point to your deployed backend
NEXT_PUBLIC_VOICE_BACKEND_URL=https://your-backend-domain.com
```

### Update next.config.ts for Production

```typescript
import type { NextConfig } from 'next';

const VOICE_BACKEND_URL = process.env.NEXT_PUBLIC_VOICE_BACKEND_URL || 'http://localhost:8000';

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: '/voice-api/:path*',
        destination: `${VOICE_BACKEND_URL}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
```

## 5.3 Backend Deployment (Cloud VM)

### Option A: Docker (Recommended)

```bash
# On your VPS / Cloud VM
git clone <repo-url>
cd clienthunter-pro/Backend/LIvekitAIVoice

# Create .env with production credentials
cp .env.example .env
nano .env  # Fill in all values

# Build and run
docker compose up -d --build

# Verify
curl http://localhost:8000/api/stats
```

### Option B: Systemd Service (Ubuntu/Debian)

```bash
# Install Python 3.11+
sudo apt install python3.11 python3.11-venv

# Create venv and install deps
python3.11 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Create systemd service
sudo tee /etc/systemd/system/clienthunter-voice.service << 'EOF'
[Unit]
Description=ClientHunter Voice Backend
After=network.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/opt/clienthunter-pro/Backend/LIvekitAIVoice
EnvironmentFile=/opt/clienthunter-pro/Backend/LIvekitAIVoice/.env
ExecStart=/opt/clienthunter-pro/Backend/LIvekitAIVoice/venv/bin/uvicorn server:app --host 0.0.0.0 --port 8000
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl enable --now clienthunter-voice

# Agent worker as a separate service
sudo tee /etc/systemd/system/clienthunter-agent.service << 'EOF'
[Unit]
Description=ClientHunter LiveKit Agent
After=clienthunter-voice.service

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/opt/clienthunter-pro/Backend/LIvekitAIVoice
EnvironmentFile=/opt/clienthunter-pro/Backend/LIvekitAIVoice/.env
ExecStart=/opt/clienthunter-pro/Backend/LIvekitAIVoice/venv/bin/python agent.py start
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl enable --now clienthunter-agent
```

## 5.4 Security Checklist

```
[ ] ⚠ NEVER expose SUPABASE_SERVICE_KEY to the frontend (it's backend-only)
[ ] ⚠ Add authentication middleware to FastAPI before going public
[ ] ⚠ Set CORS origins in FastAPI for production (currently wide open)
[ ] ⚠ Use HTTPS for the backend (nginx reverse proxy + Let's Encrypt)
[ ] ⚠ Rotate LiveKit API keys periodically
[ ] ⚠ Store .env files outside the repo (use cloud secrets manager)
[ ] ⚠ Enable Supabase RLS before adding multi-user support
```

### Adding FastAPI CORS (if NOT using Next.js proxy in production)

```python
# Add to server.py if frontend calls backend directly
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://your-frontend.vercel.app"],
    allow_methods=["*"],
    allow_headers=["*"],
)
```

## 5.5 Troubleshooting Guide

| Symptom | Cause | Fix |
|---------|-------|-----|
| `Voice API error (502)` | Backend not running | Start uvicorn: `uvicorn server:app --port 8000` |
| `Voice API error (400): LiveKit credentials not configured` | Missing env vars | Check `.env` has `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` |
| `CORS error in browser console` | Next.js rewrite not working | Verify `next.config.ts` has the rewrite rules; restart dev server |
| `Supabase connection failed` | Wrong keys or schema missing | Run `supabase_schema.sql`; verify `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` |
| `SIP dial FAILED` | No trunk or wrong Vobiz creds | Call `POST /voice-api/setup/trunk`; verify Vobiz credentials |
| `Agent session started but no audio` | Gemini API key invalid | Check `GOOGLE_API_KEY` is valid at aistudio.google.com |
| `Call ends immediately` | `OUTBOUND_TRUNK_ID` not set | Run trunk setup first, or set manually in `.env` |
| Calls work but no logs in frontend | Frontend hitting wrong URL | Verify `NEXT_PUBLIC_VOICE_BACKEND_URL` matches actual backend |
| `fetch failed` on voice pages | Backend unreachable | Check both services are running; test `curl http://localhost:8000/api/stats` |

## 5.6 Data Flow Summary

```
┌─────────────────────────────────────────────────────────────────┐
│                    COMPLETE DATA FLOW                           │
│                                                                 │
│  SCRAPING PIPELINE (existing):                                  │
│  Apify → leads table → AI scoring → Preview deploy → Outbound  │
│                                                                 │
│  VOICE PIPELINE (new):                                          │
│  Lead selected → POST /voice-api/call                           │
│    → FastAPI creates LiveKit room                               │
│    → Agent worker picks up job                                  │
│    → Dials via Vobiz SIP                                        │
│    → Gemini Live conducts conversation                          │
│    → Tools log call + book appointment                          │
│    → Frontend polls /voice-api/stats for results                │
│                                                                 │
│  CAMPAIGN PIPELINE (new):                                       │
│  Create campaign with lead list                                 │
│    → POST /voice-api/campaigns                                  │
│    → Backend dispatches calls sequentially                      │
│    → Each call follows the voice pipeline above                 │
│    → Campaign stats updated after completion                    │
└─────────────────────────────────────────────────────────────────┘
```

## 5.7 File Manifest (New Files to Create)

| # | File Path | Purpose |
|---|-----------|---------|
| 1 | `frontend/src/lib/voice-api.ts` | Typed API client (Part 3) |
| 2 | `frontend/src/hooks/use-voice-stats.ts` | Voice stats React hook |
| 3 | `frontend/src/app/voice/page.tsx` | Voice dashboard page |
| 4 | `frontend/src/app/voice/calls/page.tsx` | Call logs page |
| 5 | `frontend/src/app/voice/appointments/page.tsx` | Appointments page |
| 6 | `frontend/src/app/voice/campaigns/page.tsx` | Campaigns page |
| 7 | `frontend/src/app/voice/agents/page.tsx` | Agent profiles page |
| 8 | `frontend/src/app/voice/prompt/page.tsx` | Prompt editor page |
| 9 | `frontend/src/app/voice/crm/page.tsx` | CRM contacts page |
| 10 | `frontend/src/app/voice/logs/page.tsx` | System logs page |

### Files to Modify

| # | File Path | Change |
|---|-----------|--------|
| 1 | `frontend/next.config.ts` | Add rewrite proxy rules |
| 2 | `frontend/.env.local` | Add `NEXT_PUBLIC_VOICE_BACKEND_URL` |
| 3 | `frontend/src/app/page.tsx` | Add voice stats cards |
| 4 | `frontend/src/components/layout/sidebar.tsx` | Add voice nav section |
| 5 | `frontend/src/app/leads/page.tsx` | Add "Call Lead" button |
| 6 | `frontend/src/app/settings/page.tsx` | Add Voice Backend tab |

---

> **Next Steps**: Start with files 1-2 (voice-api client + next.config proxy), verify the connection works with `curl`, then build out pages one by one starting from `/voice` dashboard.
