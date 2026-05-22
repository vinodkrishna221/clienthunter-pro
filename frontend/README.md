# ClientHunter Pro

> **Last Updated**: 2026-05-17

A lead generation, outreach automation, and AI voice calling platform for web agency owners. Scrapes local businesses, generates personalized website previews, sends outreach via email/WhatsApp, and follows up with AI-powered phone calls.

---

## ⚡ Prerequisites

- **Node.js** 18+ and **pnpm** (`npm install -g pnpm`)
- **Python** 3.11+ (for the voice backend)
- Supabase account (free tier)
- Apify account (free credits)

## 🏗️ Project Structure

```
clienthunter-pro/
├── frontend/              # Next.js 15 dashboard + lead pipeline
│   ├── src/app/           # App Router pages (leads, pipeline, settings, voice)
│   ├── src/scraper/       # Apify Google Maps lead scraping
│   ├── src/ai/            # AI scoring + message generation (OpenRouter)
│   ├── src/preview/       # HTML preview generation + deployment
│   ├── src/outbound/      # Email (Mailgun) + WhatsApp (Meta Cloud API)
│   └── src/pipeline/      # Orchestrator: scrape → AI → preview → outbound
│
├── Backend/LIvekitAIVoice/  # FastAPI + LiveKit voice calling system
│   ├── agent.py           # LiveKit agent (Gemini Live + SIP dialing)
│   ├── server.py          # FastAPI REST API (21 endpoints)
│   ├── db.py              # Supabase database operations
│   └── tools.py           # AI tools (appointments, logging, memory)
│
└── docs/                  # Integration guides
    └── instructions.md    # Backend ↔ Frontend integration (5-part guide)
```

## ✨ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 15 (App Router), TypeScript 5.8, Tailwind CSS v4, shadcn/ui |
| **Backend** | FastAPI (Python), LiveKit Agents SDK |
| **AI (Scoring)** | OpenRouter (GPT-3.5 / Gemini) |
| **AI (Voice)** | Gemini Live (real-time, sub-100ms latency) |
| **Voice** | LiveKit Cloud (WebRTC) + Vobiz (SIP telephony) |
| **Database** | Supabase (PostgreSQL) — shared between frontend & backend |
| **Email** | Mailgun sandbox (5k/mo free) |
| **WhatsApp** | Meta Cloud API (1k/mo sandbox) |
| **Package Manager** | pnpm 9 |

## 🚀 Quick Start

### Frontend (Next.js Dashboard)

```powershell
cd frontend
pnpm install
pnpm dev
# → http://localhost:3000
```

### Backend (FastAPI + Voice Agent)

```powershell
cd Backend\LIvekitAIVoice
pip install -r requirements.txt

# Terminal 1 — FastAPI server
uvicorn server:app --host 0.0.0.0 --port 8000 --reload

# Terminal 2 — LiveKit agent worker
python agent.py start
```

## 📦 Available Scripts (Frontend)

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start Turbopack dev server (port 3000) |
| `pnpm build` | Production build |
| `pnpm start` | Start production server |
| `pnpm lint` | Run ESLint checks |
| `pnpm lint:fix` | Auto-fix ESLint issues |
| `pnpm typecheck` | TypeScript type checking |
| `pnpm format` | Format code with Prettier |
| `pnpm scrape` | Run scraper CLI (`tsx src/scraper/cli.ts`) |

## 🔧 Environment Variables

### Frontend (`frontend/.env.local`)

```env
APIFY_API_TOKEN=            # Apify Google Maps scraper
SUPABASE_URL=               # Supabase project URL
SUPABASE_KEY=               # Supabase anon key
OPENROUTER_API_KEY=         # AI scoring (50 free/day)
MAILGUN_API_KEY=            # Email outreach
MAILGUN_DOMAIN=             # Mailgun domain
WHATSAPP_TOKEN=             # WhatsApp Cloud API
WHATSAPP_PHONE_ID=          # WhatsApp phone number ID
NEXT_PUBLIC_VOICE_BACKEND_URL=http://localhost:8000  # Voice backend
```

### Backend (`Backend/LIvekitAIVoice/.env`)

```env
LIVEKIT_URL=                # LiveKit Cloud WebSocket URL
LIVEKIT_API_KEY=            # LiveKit API key
LIVEKIT_API_SECRET=         # LiveKit API secret
GOOGLE_API_KEY=             # Gemini Live API key
VOBIZ_SIP_DOMAIN=           # Vobiz SIP domain
VOBIZ_USERNAME=             # Vobiz credentials
VOBIZ_PASSWORD=             # Vobiz credentials
SUPABASE_URL=               # Same Supabase project
SUPABASE_SERVICE_KEY=       # ⚠ SERVICE key (not anon)
```

## 📚 Documentation

| Document | Location | Description |
|----------|----------|-------------|
| Architecture | `frontend/docs/architecture.md` | Full pipeline diagram, both stages |
| Integration Guide | `docs/instructions.md` | 5-part backend ↔ frontend connection guide |
| Roadmap | `frontend/docs/clienthunter-pro-roadmap.md` | Week-by-week build plan |
| Folder Structure | `frontend/docs/folder-structure.md` | All directories explained |
| Project Description | `frontend/docs/clienthunter_pro_description.md` | Detailed feature & schema docs |
| Scraper Reference | `frontend/docs/google_maps_scraper.md` | Apify actor input/output docs |

## 📝 Conventions

- **Agent isolation**: Pipeline agents communicate only via Supabase (no direct imports).
- **Server Components**: Default for Next.js pages. Add `'use client'` only when needed.
- **TypeScript strict mode**: `noUnusedLocals`, `noUncheckedIndexedAccess` enabled.
- **Path aliases**: `@/` → `src/` (configured in `tsconfig.json`).
- **Formatting**: Single quotes, semicolons, trailing commas (es5).
- **PowerShell**: Use `;` to chain commands (not `&&`).

---

Built for autonomous agency scaling. 🚀
