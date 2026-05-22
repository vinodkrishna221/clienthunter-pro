# AI Agent

*Context*: Receives lead records from Supabase, calls OpenRouter models (free tier, 50 daily requests) to:
1. Score the lead's need for a website (0-100).
2. Generate a personalized outreach message (<100 words).

**HTML generation is NOT done by the AI agent.** A single static template in `src/preview/template.html` with `{{PLACEHOLDERS}}` is used instead. The preview agent substitutes values and generates a URL. This reduces AI calls from 2-3 per lead to **1 per lead**, enabling all 50 daily requests to go toward scoring + messaging.

*Key responsibilities*:
- Fetch leads where `status='new'` and `permanently_closed=false`, prioritized by: no website first, then high rating, then high review count.
- Build the OpenRouter request with structured JSON output (enforce `response_format: { type: "json_object" }`).
- Parse the response and validate shape: `score` (integer 0-100), `message` (string <100 words).
- Write `score`, `message` back to Supabase and transition status: `new` → `processing` → `scored`.
- If AI call fails or response is malformed: set `status='failed'`, log error, continue to next lead (fail-isolated).
- Only high-scoring leads (score >= 80) should receive further processing by downstream agents (preview + outbound).

*State machine*:
```
new → processing → scored
        ↓
      failed (with error logged, skips downstream)
```

*Isolation*: Purely AI-focused; interacts only with Supabase (read/write). No direct dependency on preview/outbound — those agents read from Supabase independently.

*Prompt design*:
- System prompt enforces JSON-only output with schema: `{ "score": int, "message": string }`.
- User prompt includes full context: name, businessType, rating (with review count), hasWebsite, address.
- Scoring weights: no website (40pts), business type relevance (25pts), established w/ reviews (20pts), has phone (15pts).

*Files in this agent*:
| File | Purpose |
|------|---------|
| `types.ts` | `ScoringInput`, `ScoringOutput` interfaces |
| `prompts.ts` | System + user prompt templates with JSON schema |
| `client.ts` | OpenRouter API client with retry logic + JSON validation |
| `index.ts` | Main logic: fetch → prioritize → call AI → validate → update Supabase |
