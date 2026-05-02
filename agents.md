# Global Agents Overview

- Each functional area lives under `src/` with its own `agent.md` describing purpose and I/O.
- **Pipeline Agent** (`src/pipeline/agent.md`) orchestrates the flow: scrape → AI → preview → outbound.
- All agents communicate **only via Supabase** tables; no direct module imports.

## Key Commands
1. `pnpm dev` – start Turbopack dev server (port 3000).
2. `pnpm lint && pnpm typecheck` – run linting then TypeScript check before any commit.
3. `pnpm test` – execute full test suite (see `src/tests/agent.md` for per‑agent details).
4. `pnpm build` / `pnpm start` – production build and serve.

## Execution Flow
1. Run Pipeline (CLI or GitHub Action) → triggers Scraper (`src/scraper/agent.md`).
2. AI Agent enriches leads (`src/ai/agent.md`).
3. Preview Agent deploys HTML and stores URL (`src/preview/agent.md`).
4. Outbound Agent sends messages (`src/outbound/agent.md`).
5. Dashboard reads Supabase for UI (`src/dashboard/agent.md`).

## Conventions & Gotchas
- Use the `@/` alias for imports (`src/` root).
- Agents must be **stateless**; rely on Supabase for persistence.
- Tests mock external services; ensure any new external calls are added to mocks.
- Infra scripts (`src/infra/`) are run once (or in CI) to provision Supabase/Vercel; do not invoke during normal runs.
- Scripts (`src/scripts/`) contain one‑off helpers – not part of the production pipeline.

Relevant docs:
- Individual `agent.md` files under each `src/*/` directory.
- `README.md` for dev setup and lint/format scripts.
