# Pipeline Agent

*Context*: Orchestrates the end-to-end flow for a single execution cycle. Coordinates all agents in sequence, handling errors gracefully so one failure doesn't poison the entire run.

*Key responsibilities*:
1. **Trigger Scraper Agent** — pass `location` + `business_type`, wait for completion.
2. **Trigger AI Agent** — call with no args; it auto-fetches `status='new'` leads from Supabase, scores them, writes `score` + `message`.
3. **Trigger Preview Agent** — call with no args; it reads `status='scored'` leads, generates preview URLs, sets `status='ready_to_send'`.
4. **Trigger Outbound Agent** — call with no args; it reads `status='ready_to_send'` leads, sends messages, sets `status='sent'`.
5. **Log progress at each stage** (leads scraped, scored, previewed, sent).
6. Can be called from CLI (`pnpm scrape` then `pnpm pipeline`) or a scheduled GitHub Action.

*Isolation*: Acts only as a coordinator; each sub-agent remains independently testable and runnable in isolation. Pipeline reads no data directly — delegates all DB/API work to agents.

*Flow diagram*:
```
Scraper (location, type)
  → leads with status='new'
  → AI Agent (score + message, status: new→processing→scored)
    → Preview Agent (generate URL, status: scored→ready_to_send)
      → Outbound Agent (send message, status: ready_to_send→sent)
```

*Error handling*:
- If scraper fails: log error, abort pipeline (nothing to process).
- If AI fails on a lead: that lead gets `status='failed'`, pipeline continues with remaining leads.
- If preview fails on a lead: skip (outbound can still send message without preview URL).
- If outbound fails on a lead: that lead gets `status='failed'`, continue with remaining.

*Files in this agent*:
| File | Purpose |
|------|---------|
| `index.ts` | Orchestrator: sequence scraper → AI → preview → outbound |
| `agent.md` | This file |
