# ClientHunter Pro — Idea Validation & Build Roadmap

> **Last Updated**: 2026-06-17 | **Version**: 4.0

## Executive Summary

ClientHunter Pro is a multi-tenant, SaaS-ready lead generation, outreach automation, and AI voice calling tool built for agency owners. It scrapes local businesses from Google Maps, analyzes them as potential clients, auto-generates a personalized website template demo, sends a tailored pitch via WhatsApp or email, and follows up with an automated AI phone call — all automatically, operating under a privacy-first, User Bring-Your-Own-Keys (BYOK) database model.

---

## Idea Validation Report

### Scores

| Dimension | Score | Explanation |
|---|---|---|
| **Market Demand** | 9/10 | Cold outreach is a painful, time-consuming problem every solo agency owner faces. The "0 replies from 50 messages" pain point is extremely real and shared by thousands of freelancers and small agencies globally. |
| **Uniqueness** | 8/10 | Most tools (Apollo, Instantly, Hunter.io) handle emails for B2B SaaS — not local businesses. The combo of Maps scraping + personalized website preview + WhatsApp outreach for local SMBs is genuinely differentiated. |
| **Buildability** | 8/10 | Each individual piece (scraping, template gen, WhatsApp messaging, LiveKit voice follow-up, dual Supabase setup) is now fully implemented and integrated. |
| **Monetization** | 8/10 | High potential as a premium SaaS. Decoupled admin/BYOK architecture makes the platform highly secure, scalable, and compliant. |
| **Time to Value** | 9/10 | Users get value immediately upon launching their first campaign — personalized templates combined with automated phone follow-up drastically increase conversion rates. |

---

## The Core Product (Stage 1 & Stage 2)

**ClientHunter Pro is fully built:** A Next.js dashboard + FastAPI Python backend orchestrator. It manages the entire outreach lifecycle:
1. Google Maps Lead Scraping (Apify)
2. Programmatic Scoring & AI Personalization (OpenRouter)
3. Preview Website Generation (programmatic Vercel deployments)
4. Outbound Delivery (Mailgun email + Meta WhatsApp)
5. Outbound Conversational Voice Agent (LiveKit + Gemini Live + Vobiz SIP)
6. Administrative & Waitlist Controls (Dual Supabase Auth + Approvals + Usage Audit Logs)

---

## Build Roadmap

### Week 1 — Scrape Local Business Leads ✅ DONE
- **Details**: Built Google Maps scraping interface using Apify actor (`nwua9Gu5YrADL7ZDj`).
- **Files**: `pipeline_scraper.py` maps response items to Supabase `leads` table.

### Week 2 — AI-Powered Lead Analysis & Message Generation ✅ DONE
- **Details**: Programmatic scoring filters out low-relevance leads. OpenRouter LLM drafts tailored outreach drafts.
- **Files**: `pipeline_scorer.py` (weighted 0-100 score, deleting leads < 60) and `pipeline_ai.py` (OpenRouter API caller).

### Week 3 — WhatsApp / Email Outreach Automation ✅ DONE
- **Details**: Email (Mailgun) and WhatsApp (Meta Cloud API) outbound pipeline with a 30-second delay throttle between dispatches.
- **Files**: `pipeline_outbound.py`.

### Week 4 — Personalized Website Template Preview ✅ DONE
- **Details**: Automatically matches HTML designs, injects lead variables, and deploys pages via Vercel deployments API.
- **Files**: `pipeline_preview.py`.

### Week 5 — Dashboard & UI ✅ DONE
- **Details**: Next.js 15 dashboard for leads, pipelines, templates, and settings.
- **Files**: `src/app/(dashboard)/leads/`, `pipeline/`, `settings/`.

### Week 6 — Pipeline Migration to Python Backend ✅ DONE
- **Details**: Offloaded the 5-stage pipeline from Next.js serverless functions (to bypass 300s timeout limits) to FastAPI.
- **Files**: FastAPI server endpoints, `pipeline_orchestrator.py`.

### Week 7 — Connect Voice Backend to Frontend ✅ DONE
- **Details**: Configured `/voice-api/*` proxy paths in Next.js, applied Supabase voice migrations, and created a fully typed connection client.
- **Files**: `frontend/next.config.ts`, `frontend/src/lib/voice-api.ts`.

### Week 8 — Voice Dashboard Pages ✅ DONE
- **Details**: Built the complete suite of conversational dashboard pages, allowing users to review logs, CRM contacts, appointments, and custom agent prompts.
- **Files**: `frontend/src/app/(dashboard)/voice/*` (including `/calls`, `/campaigns`, `/agents`, `/prompt`, `/crm`, `/logs`).

### Week 9 — Call Scheduler & Check System ✅ DONE
- **Details**: Automated campaign scheduler running as an background async queue on FastAPI. Restricts calls to business hours, enforces Vobiz capacity limits, and manages retries.
- **Files**: `Backend/LIvekitAIVoice/server.py` campaign runner, Supabase campaign tracking.

### Week 10 — SaaS Admin & Waitlist System ✅ DONE
- **Details**: Platform waitlist form and administrative workspace. Controls user profiles (active, suspended) and tracks global API usage metrics across accounts.
- **Files**: `frontend/src/app/(admin)/*` and public waitlist questionnaire page.
