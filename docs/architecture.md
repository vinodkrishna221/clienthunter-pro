# Architecture Overview

This document describes the **full end‑to‑end pipeline** for the ClientHunter Pro MVP, from **lead collection** to **outreach** and **dashboard view**. All components are chosen from the free‑credit / $0‑cost stack.

---

## 1️⃣ High‑Level Flow Diagram

```
+---------------------+      +----------------------+      +-------------------+
| 1. Lead Scraper     | -->  | 2. AI Processor      | -->  | 3. Outreach Engine |
| (Apify Google Maps) |      | (GPT‑3.5 / Gemini)   |      | (Mailgun / WhatsApp|
+---------------------+      +----------------------+      +-------------------+
          |                           |                         |
          v                           v                         v
   +------------+              +-----------+            +----------------+
   | Supabase   |<------------| Vercel    |<-----------| Dashboard UI   |
   | (DB)       |   Store     | (Static   |   Track    | (Next.js)      |
   +------------+   Leads    | preview)  |   Status   +----------------+
                                    ^
                                    |
                              +------------+
                              | Vercel/    |
                              | Netlify    |
                              +------------+
```

* The **arrow direction** indicates data flow.
* All services have a *free tier* (or free credits) as described in the roadmap.

---

## 2️⃣ Detailed Steps

### Step 1 – Lead Scraping
1. **Trigger**: Manual run (CLI / GitHub Action) providing `location` and `business_type`.
2. **Tool**: **Apify Google Search & Maps Scraper** – $5 / month free credits.
3. **Output** (JSON per lead):
   ```json
   {
     "name": "Raju's Biryani",
     "address": "123 Main St, Hyderabad",
     "phone": "+91‑XXXXXXXXXX",
     "website": "https://rajusbiryani.com",
     "rating": 4.2
   }
   ```
4. **Store** the array into a Supabase table `leads` (fields match the JSON).

### Step 2 – AI Analysis & Content Generation
1. **Fetch** a batch of unscripted leads from Supabase.
2. **Prompt** (GPT‑3.5‑turbo / Gemini) – single API call per lead:
   ```text
   Input: {lead JSON}
   Output:
   • Likelihood score (0‑100) that the business needs a website.
   • Personalized outreach message (< 100 words) mentioning name, city, a specific observation.
   • One‑page HTML landing‑page skeleton for the business.
   ```
3. **Save** back to Supabase columns `score`, `message`, `html_template`.
4. **Deploy** the HTML to **Vercel** (or Netlify) using their programmatic API – each preview gets a unique slug, e.g. `https://demo-clienthunter.vercel.app/lead-12345`.
5. Store the preview URL in the `preview_url` column.

### Step 3 – Outreach Engine
| Channel | Service (free) | How it works |
|--------|----------------|--------------|
| Email  | **Mailgun sandbox** (5 k emails / mo) or Gmail SMTP | Send an email to `lead.email` (or fallback to `phone` via Twilio if you add it later). Body = `message` + `preview_url`.
| WhatsApp| **Meta WhatsApp Business Cloud API** sandbox (1 k messages / mo) | POST to `https://graph.facebook.com/v13.0/<PHONE_NUMBER_ID>/messages` with the same `message` text and link.

*Add a **30‑60 s delay** between each send to stay under rate limits.*

### Step 4 – Dashboard UI
1. **Next.js** app hosted on Vercel (free). Pages:
   - `/leads` – table view (Supabase client) with columns: name, score, status, preview link, sent‑date.
   - `/lead/[id]` – detail view showing the generated message and live preview iframe.
2. **Authentication** – optional; can use Supabase Auth with a single admin email.
3. **Status updates** – after each successful send, the backend updates `status` (`sent`, `error`).

### Step 5 – Monitoring & Iteration
- **GitHub Actions** run the entire pipeline nightly (or on demand) → ensures fresh leads.
- **Supabase logs** give you quick stats: total leads, % sent, reply rate (manual flag).
- Adjust the **AI prompt** based on reply quality.

---

## 3️⃣ Deployment Checklist (Free‑Only)
| Component | Service | Free quota | Action needed |
|-----------|---------|------------|---------------|
| Scraper   | Apify   | $5 / mo (≈ 300 requests) | Create API token, store in GitHub Secrets as `APIFY_TOKEN`. |
| AI        | OpenRouter  | Free tier, 50 daily requests | Add `OPENROUTER_API_KEY` secret. |
| Email     | Mailgun | 5 k emails / mo sandbox | Verify domain, add `MAILGUN_API_KEY` secret. |
| WhatsApp  | Meta WA Cloud | 1 k messages / mo sandbox | Set up Facebook App, store `WHATSAPP_TOKEN`. |
| DB        | Supabase| 500 MB storage | Create project, add `SUPABASE_URL` & `SUPABASE_KEY`. |
| Host      | Vercel  | Unlimited static builds | Connect repo, enable preview URLs. |
| UI        | Next.js | Free plan | Deploy from `frontend/` folder. |

---

## 4️⃣ Quick Start Script (CLI)
```bash
# 1️⃣ Clone repo & install deps
git clone <repo-url>
cd clienthunter-pro
npm ci

# 2️⃣ Populate .env (use the secrets above)
cp .env.example .env
# edit .env with your keys

# 3️⃣ Run a single end‑to‑end cycle (location + type)
node src/pipeline.js --location "Hyderabad" --type "interior designer"

# 4️⃣ Open dashboard
npm run dev   # starts Next.js on http://localhost:3000
```

`pipeline.js` orchestrates the steps: scrape → AI → deploy preview → send email/WhatsApp → update DB.

---

## 5️⃣ Glossary
- **Apify** – SaaS platform that runs headless Chrome scrapers as an API.
- **GPT‑3.5‑turbo** – OpenAI model used for text generation; fits within free credit limits.
- **Supabase** – Open‑source Firebase alternative (PostgreSQL + Auth).
- **Vercel/Netlify** – Server‑less static hosting with instant deployments.
- **Mailgun sandbox** – Test email domain; works for outbound only.
- **Meta WhatsApp Cloud API sandbox** – Free developer environment for low‑volume WhatsApp messages.

---

### TL;DR
1. **Apify** → JSON leads → **Supabase**.
2. **GPT‑3.5** → score, message, HTML → store & deploy to **Vercel**.
3. **Mailgun / WhatsApp sandbox** → send outreach.
4. **Next.js Dashboard** → monitor & iterate.

All steps stay inside the free tiers; you can scale later by swapping paid plans if needed.
