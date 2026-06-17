# Project Folder Structure

> **Last Updated**: 2026-06-17 | **Version**: 4.0

## Root Structure

```
clienthunter-pro/
├── frontend/               # Next.js 15 dashboard, waitlist, & admin UI
├── Backend/                # Python FastAPI voice agent + outreach pipeline
├── docs/                   # Root-level integration & migration guides
├── .agents/                # Agent skills configuration
└── .vscode/                # Editor settings
```

---

## Frontend (`frontend/`)

The frontend contains all web UI client interfaces. The pipeline running logic is fully offloaded to the Python backend to bypass Serverless function timeouts.

### Source Files (`frontend/src/`)

| Folder / File | Type | Description |
|---|---|---|
| `src/app/(marketing)/` | Route Group | Public-facing landing page (Awwwards-style) and early waitlist signup form. |
| `src/app/(dashboard)/` | Route Group | User dashboard containing `/leads`, `/pipeline`, `/settings`, `/templates`, and `/voice/*` pages. |
| `src/app/(admin)/` | Route Group | Administrative pages: `/admin/login`, `/admin/waitlist` approvals, `/admin/users` management, and `/admin/usage` logs. |
| `src/app/api/` | Directory | Proxies and api-key sync scripts (no outreach processing). |
| `src/components/` | Directory | Shared React UI elements (leads table, magnetic buttons, shader wrappers, charts). |
| `src/lib/` | Directory | Core connection clients — Supabase clients (SSR, Browser, Admin-Service) and `voice-api.ts`. |
| `src/hooks/` | Directory | React custom hooks (e.g. `useVoiceStats`). |
| `src/settings/` | Directory | BYOK database schema models (`database-schema.ts`) and browser storage managers (`settings-manager.ts`). |
| `src/types/` | Directory | Static TypeScript type interfaces (`Lead`, `CallLog`, `WaitlistSubmission`). |
| `src/utils/` | Directory | Data rendering and string format formatters. |
| `src/middleware.ts` | File | Route-guard middleware to check user authentication and admin authorization. |

### Config Files

| File | Description |
|------|-------------|
| `next.config.ts` | Configures headers and **proxy rewrites**: `/pipeline-api/*` ➔ backend:8000, `/voice-api/*` ➔ backend:8000. |
| `postcss.config.cjs` | PostCSS config for Tailwind CSS v4. |
| `tailwind.config.ts` | Tailwind styling setup. |
| `tsconfig.json` | strict-mode TypeScript compilation mappings. |
| `components.json` | shadcn/ui configuration registries. |

---

## Backend (`Backend/LIvekitAIVoice/`)

The Python backend manages the asynchronous lead outreach pipeline and the real-time AI conversational voice agent.

### Core Files

| File | Description |
|------|-------------|
| `server.py` | FastAPI server hosting `/api/pipeline/*` and `/api/call/*` endpoints. Orchestrates async background tasks. |
| `db.py` | Asynchronous Supabase client helpers to query user settings and log results. |
| `agent.py` | LiveKit agent worker connecting Gemini Live voice streams to WebRTC. |
| `tools.py` | Python tool declarations for the voice agent (Cal.com booking, CRM log updates, contact memory). |
| `config.py` | Loads and validates environment variables. |
| `prompts.py` | System prompt templates for the voice assistant. |
| `requirements.txt` | Python package manifests (FastAPI, livekit, Supabase, twilio, etc.). |
| `Dockerfile` | Multi-stage Docker production deployment configuration. |
| `docker-compose.yml` | Container orchestrations. |
| `supabase_schema.sql` | SQL database setup file creating leads and voice-calling structures. |

### Pipeline Modules

| File | Description | Replaces |
|------|-------------|---------|
| `pipeline_scraper.py` | Apify Google Maps actor client mapping search payloads to Supabase. | `src/scraper/*` |
| `pipeline_scorer.py` | Local scoring algorithm filtering low-relevance leads. | `src/ai/scorer.ts` |
| `pipeline_ai.py` | OpenRouter API client drafting personalized emails/WhatsApp texts. | `src/ai/client.ts` |
| `pipeline_preview.py` | Generates HTML preview instances and deploys via Vercel API. | `src/preview/*` |
| `pipeline_outbound.py` | Email (Mailgun) + WhatsApp (Meta) delivery client with rate pacing. | `src/outbound/*` |
| `pipeline_orchestrator.py`| Master script chaining lead processing steps. | `src/pipeline/*` |

---

## Documentation Folders

### 1. Root Docs (`docs/`)
- `instructions.md`: Detailed integration guide connecting the FastAPI server to Next.js.
- `instructions_pipeline_migration.md`: Pipeline migration specification.
- `hero_section_animation.md`, `navbar_animation.md`, `privacy_section_animation.md`, `problem_section_animation.md`, `solution_section_animation.md`: Animations and WebGL specifications for the landing page.

### 2. Frontend Docs (`frontend/docs/`)
- `architecture.md`: Unified overview detailing dual Supabase endpoints, pipelines, and API pathways.
- `clienthunter-pro-roadmap.md`: Weekly milestone tracker.
- `clienthunter_pro_description.md`: Functional details including database schema columns, scraping, and scoring matrices.
- `folder-structure.md`: This structure index.
- `google_maps_scraper.md`: Apify actor interface details.
- `landing-page-plan.md`: Scroll animation layouts for the landing page scenes.
- `plan-doc.md`: Prototype development archives.