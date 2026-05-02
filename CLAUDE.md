# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ClientHunter Pro is a lead generation and outreach automation tool for web agency owners. It scrapes local businesses from Google Maps, uses AI to score leads and generate personalized outreach content + website previews, then sends automated messages via email/WhatsApp. Built as a personal tool for solo agency founders.

**Tech Stack**: Next.js 15 (App Router, Turbopack), TypeScript 5.8 (strict), Tailwind CSS v4, shadcn/ui (New York style), Supabase (PostgreSQL DB), pnpm 9.

## Common Commands

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start Turbopack dev server (port 3000) |
| `pnpm build` | Production build |
| `pnpm start` | Start production server |
| `pnpm lint` | Run ESLint checks |
| `pnpm lint:fix` | Auto-fix ESLint issues |
| `pnpm typecheck` | TypeScript type checking (`tsc --noEmit`) |
| `pnpm format` | Format code with Prettier |
| `pnpm format:check` | Check formatting without writing |
| `pnpm scrape` | Run scraper CLI (`tsx src/scraper/cli.ts`) |
| `pnpm test` | Execute test suite (see `src/tests/agent.md`) |

**Scraper CLI usage**: `tsx src/scraper/cli.ts --location "Hyderabad" --type "interior designer"`

## Architecture

### Agent-Based Pipeline (All Agents Communicate Via Supabase Only)

```
Lead Scraper → AI Processor → Preview Deploy → Outbound Messaging
     ↓              ↓               ↓                ↓
  Supabase DB ←─────────────────────────────────────┘
     ↑
  Next.js Dashboard (reads leads, shows previews)
```

Each agent is isolated in `src/<agent>/` with its own `agent.md` describing purpose and I/O. **No direct module imports between agents** — all data flows through Supabase `leads` table.

### Agent Responsibilities

| Agent | Path | Purpose |
|-------|------|---------|
| **Pipeline** | `src/pipeline/` | Orchestrator: triggers scraper → AI → preview → outbound in sequence |
| **Scraper** | `src/scraper/` | Pulls business listings from Apify Google Maps API, upserts to Supabase `leads` table |
| **AI** | `src/ai/` | Scores leads (0-100), generates personalized messages + HTML templates via OpenRouter API |
| **Preview** | `src/preview/` | Deploys HTML templates to Vercel/Netlify, stores preview URLs in Supabase |
| **Outbound** | `src/outbound/` | Sends messages via Mailgun/Gmail or WhatsApp (Meta Cloud API), updates lead status |
| **Dashboard** | `src/dashboard/` | Next.js server-side logic for lead table/detail views, consumes Supabase only |
| **Infra** | `src/infra/` | One-time provisioning scripts for Supabase/Vercel/secrets |
| **Scripts** | `src/scripts/` | Dev/CI helpers (seed data, cleanup, CLI wrappers) |

### Database Schema (Supabase `leads` table)

```sql
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  phone text not null,
  website text,
  rating numeric not null,
  maps_url text,
  created_at timestamp with time zone default now()
);
-- Unique index for upsert: (name, address)
```

Key columns added by AI/Preview/Outbound: `score`, `message`, `html_template`, `preview_url`, `status`, `sent_date`.

### Path Aliases

`@/` maps to `src/` (configured in `tsconfig.json` and `components.json`). Example: `import { supabase } from '@/lib/supabase'`.

## Environment Variables (`.env`)

```
APIFY_API_TOKEN=     # Apify Google Maps scraper token
SUPABASE_URL=        # Supabase project URL
SUPABASE_KEY=        # Supabase anon key
SCRAPER_BATCH_SIZE=100  # Batch size for Supabase upserts
OPENROUTER_API_KEY=  # (AI agent) OpenRouter API key (50 free daily requests)
MAILGUN_API_KEY=     # (Outbound) Mailgun sandbox key (5k emails/mo)
WHATSAPP_TOKEN=      # (Outbound) Meta WhatsApp Cloud API token (1k msgs/mo)
```

## Key Conventions

- **Agent isolation**: Agents must be stateless, rely on Supabase for persistence. No direct imports between agent modules.
- **Server Components**: Default for Next.js pages. Add `'use client'` only when using hooks/event handlers/browser APIs.
- **Formatting**: Single quotes, semicolons, trailing commas (es5), LF line endings (see `.prettierrc`).
- **TypeScript**: Strict mode enabled, `noUnusedLocals`/`noUnusedParameters` on, `noUncheckedIndexedAccess` enabled.
- **Tests**: Mock all external services (Apify, OpenRouter, Mailgun, Vercel). See `src/tests/agent.md`.
- **Outbound rate limits**: 30-60 second delay between sends to avoid WhatsApp/email bans.
- **RLS**: Row Level Security is disabled on `leads` table for MVP (see `supabase/migrations/2024_02_disable_rls_leads.sql`).

## Adding shadcn/ui Components

```bash
pnpm dlx shadcn@latest add [component-name]
```

Components install to `src/components/ui/`. Configure via `components.json` (New York style, base color zinc).

## Free Tier Services (MVP Stack)

| Service | Free Quota |
|---------|------------|
| Apify | $5/mo free credits (~300 requests) |
| OpenRouter | 50 daily requests |
| Mailgun | 5k emails/mo (sandbox) |
| Meta WhatsApp | 1k messages/mo (sandbox) |
| Supabase | 500MB storage |
| Vercel | Unlimited static builds |
