# ClientHunter Pro 🚀

An autonomous, multi-tenant lead generation, outreach automation, and real-time AI voice calling platform designed for agency owners.

ClientHunter Pro scrapes local business listings, scores relevance, generates custom website previews, sends targeted outreach campaigns via email or WhatsApp, and conducts real-time conversational follow-ups using an AI phone agent.

---

## 📂 Repository Structure

The project is structured as a monorepo containing a Next.js frontend and a Python FastAPI voice/pipeline backend:

```
clienthunter-pro/
├── frontend/                 # Next.js 15 App Router Dashboard & Waitlist UI
│   ├── src/app/              # Web pages: /(dashboard), /(admin), /(marketing)
│   ├── src/settings/         # BYOK database & settings managers
│   └── docs/                 # Detailed frontend & roadmap documentation
│
├── Backend/LIvekitAIVoice/     # Python FastAPI voice agent & lead processing pipeline
│   ├── agent.py              # LiveKit real-time conversational agent (Gemini Live)
│   ├── server.py             # FastAPI REST endpoints & orchestrator
│   ├── db.py                 # Async Supabase integration helper
│   ├── pipeline_*.py         # Programmatic scraper, scorer, preview, & outbound modules
│   └── requirements.txt      # Python dependencies
│
└── docs/                     # Integration guides, migrations, and developer walkthroughs
```

---

## ⚙️ Architecture & Data Flow

ClientHunter Pro implements a stateless, privacy-first data model:

1. **Dual Supabase Architecture**:
   - **Admin Supabase (Central)**: Manages waitlist submissions, early-access approvals, invitation flows, active/suspended user profiles, and global API usage statistics.
   - **User Supabase (BYOK)**: Each user brings their own Supabase project. Scraping data, templates, campaign logs, and personal third-party credentials (Apify, OpenRouter, Mailgun, Meta WhatsApp, LiveKit, Vobiz) are stored inside the user's isolated database.

2. **Lead Outreach Pipeline (Stage 1)**:
   - Scrape (Apify Google Maps) ➔ Score (Programmatic Weighted scoring) ➔ Personalize message (OpenRouter LLM) ➔ Preview Site (programmed template filled & deployed to Vercel) ➔ Outbound outreach (Mailgun / WhatsApp).
   - Fully executed asynchronously in the Python backend to bypass serverless timeouts.

3. **AI Voice Calling (Stage 2)**:
   - Automated campaigns fetch qualified leads, dial them using a LiveKit room connected via SIP (Vobiz), and use Gemini Live for ultra-low latency real-time voice conversations to book appointments.

---

## 🛠️ Quick Start (Local Development)

### 1. Start the Voice & Pipeline Backend

Ensure you have Python 3.11+ installed:

```powershell
cd Backend/LIvekitAIVoice
pip install -r requirements.txt

# Terminal 1 — Run the FastAPI server (Port 8000)
uvicorn server:app --host 0.0.0.0 --port 8000 --reload

# Terminal 2 — Run the LiveKit Voice Agent Worker
python agent.py start
```

### 2. Start the Next.js Dashboard

Ensure you have Node.js 18+ and `pnpm` installed:

```powershell
cd frontend
pnpm install
pnpm dev
# → Serves the dashboard locally at http://localhost:3000
```

---

## 📚 Key References & Documentation

- [Unified Architecture Overview](file:///d:/clienthunter-pro/frontend/docs/architecture.md) — Unified data flow and channel topology.
- [Folder Structure Directory](file:///d:/clienthunter-pro/frontend/docs/folder-structure.md) — Detailed overview of files and folders.
- [Project Build Roadmap](file:///d:/clienthunter-pro/frontend/docs/clienthunter-pro-roadmap.md) — MVP details and phase completions.
- [Detailed Project Description](file:///d:/clienthunter-pro/frontend/docs/clienthunter_pro_description.md) — Supabase schema mappings and scoring algorithm.
- [Google Maps Scraper Guide](file:///d:/clienthunter-pro/frontend/docs/google_maps_scraper.md) — Apify actor details.
- [Backend Integration Instructions](file:///d:/clienthunter-pro/docs/instructions.md) — In-depth tutorial connecting frontend to FastAPI.
