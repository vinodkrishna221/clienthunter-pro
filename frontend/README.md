# ClientHunter Pro — Next.js 15 Frontend Dashboard

> **Last Updated**: 2026-06-17 | **Version**: 4.0

This is the user interface and admin waitlist dashboard for ClientHunter Pro, built using Next.js 15, React 19, Tailwind CSS v4, and shadcn/ui.

---

## ⚡ Prerequisites

- **Node.js** 18+ and **pnpm** (`npm install -g pnpm`)
- **FastAPI Backend** running locally (see root [README.md](file:///d:/clienthunter-pro/README.md) for backend prerequisites)
- **Supabase Account** (Admin Supabase & User BYOK Supabase instances)

---

## 🏗️ Frontend Directory Structure

```
frontend/
├── src/
│   ├── app/
│   │   ├── (marketing)/    # Immersive Awwwards-style landing page & waitlist signup
│   │   ├── (dashboard)/    # Client dashboard: leads, voice settings, and campaigns
│   │   ├── (admin)/        # Platform admin panel (approvals, logins, usage metrics)
│   │   └── api/            # Proxy routes and Next.js backend utilities
│   │
│   ├── components/         # React design system elements (table, cards, magnetic buttons)
│   ├── settings/           # BYOK database schema configurations and state managers
│   ├── lib/                # Client utilities (Supabase helpers, API clients)
│   ├── hooks/              # Custom React state hooks
│   ├── types/              # Static TypeScript type assertions
│   └── utils/              # Shared string/number formatter tools
│
└── docs/                   # Developer documentation and system roadmaps
```

> **Note**: The pipeline is fully migrated to the Python FastAPI backend. The old TypeScript pipeline modules (`src/scraper/`, `src/ai/`, `src/preview/`, `src/outbound/`, `src/pipeline/`) and Vercel pipeline API routes have been completely removed.

---

## ✨ Design & Styling

- Styled using **Tailwind CSS v4** (configured via PostCSS in `postcss.config.cjs`).
- Features a **Desert Mirage** dark sand theme (configured with OKLCH coordinates in `landing.css` for high accessibility and vibrancy).
- Incorporates custom cursor animations, WebGL fragment shaders, and GSAP/ScrollTrigger smooth scrolling transitions via Lenis.

---

## 🚀 Local Development

First, ensure the Python backend is running on `http://localhost:8000`.

```powershell
cd frontend
pnpm install
pnpm dev
# → Open http://localhost:3000 to view the application
```

---

## 📦 Available Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start the Next.js development server (Port 3000) |
| `pnpm build` | Compile the production build bundle |
| `pnpm start` | Run the compiled production build server |
| `pnpm lint` | Execute ESLint validation checks |
| `pnpm lint:fix` | Automatically resolve ESLint validation warnings |
| `pnpm typecheck` | Perform strict TypeScript compiler checks |
| `pnpm format` | Re-format all project files using Prettier |

> **Note**: The historical `pnpm scrape` and `pnpm pipeline` CLI scripts are deprecated as these components have been migrated to the Python FastAPI backend.

---

## 🔧 Environment Variables (`.env.local`)

Unlike the prototype version, ClientHunter Pro is SaaS-ready and does **not** store third-party developer tokens in the `.env.local` file. 

Instead, credentials like Apify, OpenRouter, Mailgun, and Meta tokens are configured directly in the web UI, saved in the user's BYOK Supabase `settings` table, and passed dynamically to the FastAPI backend.

Only the connection keys for the dual-Supabase setup and backend integration are required in your local environment:

```env
# ==========================================
# 1. User BYOK Supabase Project (Application Data)
# ==========================================
NEXT_PUBLIC_SUPABASE_URL=https://your-user-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-user-anon-key
SUPABASE_SERVICE_KEY=your-user-service-role-key

# ==========================================
# 2. Central Admin Supabase Project (Metadata & Access Auth)
# ==========================================
NEXT_PUBLIC_ADMIN_SUPABASE_URL=https://your-admin-project.supabase.co
NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY=your-admin-anon-key
ADMIN_SUPABASE_SERVICE_KEY=your-admin-service-role-key
NEXT_PUBLIC_ADMIN_EMAIL=admin@clienthunterpro.com

# ==========================================
# 3. Connection to Python FastAPI Backend
# ==========================================
NEXT_PUBLIC_VOICE_BACKEND_URL=http://localhost:8000
```
