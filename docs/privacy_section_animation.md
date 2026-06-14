# Privacy Section Animation Specification: PrivacyScene.tsx & landing.css

This document serves as the single source of truth for engineering and design teams to understand, verify, and maintain the interactive, scroll-triggered, and micro-animated sequence implemented in the Privacy section ("BYOK. Your keys. Your advantage.").

Relevant components:
* [PrivacyScene.tsx](file:///d:/clienthunter-pro/frontend/src/app/(marketing)/components/PrivacyScene.tsx)
* [landing.css](file:///d:/clienthunter-pro/frontend/src/app/(marketing)/landing.css)

---

## 1. Copywriting Brief & Content Specifications
*Applied Skill: Copywriting (Clarity over Cleverness, Feature ➔ Benefit ➔ Outcome)*

### A. Copy Brief Summary
* **Page Goal**: Convince privacy-conscious agency owners and developers that ClientHunter Pro keeps credentials secure, drastically lowers lead acquisition costs, and runs outbound campaigns autonomously without centralized database risks.
* **Target Audience**: Agency owners, lead generation professionals, and enterprise sales teams.
* **Core Value Prop**: Decoupled database architecture (Bring-Your-Own-Keys) routing automated tasks via your own Supabase, Apify, OpenRouter, and Vercel instances, offering 100% cost transparency and absolute privacy.
* **Primary CTA**: "Start Hunting with BYOK" (directs to setup waitlist).

### B. Core Copy Matrix (Feature ➔ Benefit ➔ Outcome)
| Feature | Direct Benefit | Business Outcome |
|:---|:---|:---|
| **Decoupled Supabase DB** | Keys and scraped leads reside strictly in your isolated User Supabase database project. | Absolute credential security; data remains entirely in user ownership. |
| **Stateless Task Execution** | Outreach pipelines run via stateless backend scripts, never transiting key data to central servers. | Total compliance with strict enterprise data privacy standards. |
| **Direct API Accounts** | Connect your raw provider keys directly (Apify, OpenRouter, Mailgun, Meta WhatsApp, Vercel). | 60-80% lower monthly platform fees by paying raw API costs only. |

### C. Final Copy Mapping

#### Left Column Branding Copy
* **Premium Badge**: `PREMIUM FEATURE`
* **Headline**: `BYOK.` / `Your keys.` / `Your advantage.`
* **Subhead**: `Bring your own API keys and power ClientHunter Pro with your own credentials.`
* **Key Highlights (Mini cards)**:
  * 🔒 `Maximum Privacy`
  * ⚡ `Zero Markups`
  * 🚀 `Full Data Ownership`
* **Local Storage Box Callout**:
  * 🛡️ **Your keys stay in your database.**
  * `Stored securely in your isolated User Supabase settings table. Completely decoupled from ClientHunter Pro control.`

#### Right Column: BYOK Vault Mockup Content
* **Vault Header**: `BYOK Vault` | `All keys stored locally` (Green Indicator) | `Encrypted` (Yellow Badge)
* **Sidebar Tab Labels**:
  * 🔑 `API Keys` (Active state highlight)
  * 📊 `Usage`
  * 🕒 `Activity`
  * 🛡️ `Security`
* **API Keys List**:
  * **Apify** — `Google Maps scraping (actor nwua9Gu5YrADL7ZDj)` ➔ `Active`
  * **OpenRouter** — `AI messaging (GPT-3.5 / Gemini)` ➔ `Active`
  * **Vercel** — `Programmatic website preview hosting` ➔ `Active`
  * **Meta / Mailgun** — `WhatsApp & Email outbound dispatch` ➔ `Active`
* **Add Key Button**: `+ Add New API Key`

#### Bottom Row Value Cards (4 Columns)
1. **Client-Side Encrypted**: `Keys are encrypted in your local browser settings and synchronized directly to your own Supabase project.`
2. **Zero Server Transit**: `Search, scraping, and email dispatch tasks route directly to providers—never through our servers.`
3. **Zero Server Storage**: `We never store or access your API keys. Decoupled SaaS database architecture ensures total privacy.`
4. **Pay Providers Directly**: `You pay raw provider usage costs. No markup fees on scrapes, OpenAI calls, or email sends.`

### D. Copy Alternatives
* **Headline Option 2**: `Your APIs. Your Control.` / `No markups.` / `No data transit.` *(Rationale: Focuses purely on cost and security transparency).*
* **Headline Option 3**: `Zero-Trust Lead Generation.` / `Client-Side Execution.` / `Raw API Pricing.` *(Rationale: Targets highly technical developer audiences).*
* **Primary CTA Option 2**: `Initialize BYOK Vault` *(Rationale: Sounds technical and secure).*
* **Primary CTA Option 3**: `Deploy with Your Keys` *(Rationale: Action-oriented deployment focus).*

---

## 2. Timeline & Layout Architecture
*Applied Skill: Scroll Experience (Depth, Layer Speeds, Mobile Graceful Degradation)*

The section employs scroll-triggered entry reveals and desktop-only parallax depth effects:

### ScrollTrigger Config & Layer Speeds
| Element / Layer | Depth Speed | Start Trigger | Animation Properties | Easing & Duration |
|:---|:---:|:---|:---|:---|
| **Branding Copy** (Headline/Subhead) | `1.0x` | `top 85%` | `y: 40px -> 0`, `opacity: 0 -> 1` | `power3.out`, `0.8s` |
| **Pill Badges & Highlights** | `1.1x` | `top 88%` | `y: 20px -> 0`, `opacity: 0 -> 1` (Stagger: `0.1s`) | `power2.out`, `0.5s` |
| **Vault Mockup Container** | `1.0x` | `top 80%` | `y: 80px -> 0`, `opacity: 0 -> 1`, `rotateX: -12deg -> -6deg` | `power3.out`, `1.0s` |
| **Mockup Parallax Drift** | `0.9x` | `top bottom` | `yPercent: -4%` translation relative to viewport scroll | Scrubbed (`scrub: 0.5`) |
| **Bottom Value Cards** | `1.0x` | `top 92%` | `y: 30px -> 0`, `opacity: 0 -> 1` (Stagger: `0.12s`) | `power3.out`, `0.7s` |

### Mobile Graceful Degradation
* On mobile viewports (`< 1024px`), the section collapses into a single-column layout.
* Desktop 3D tilt interaction is disabled via pointer checks.
* Mockup parallax scroll trigger (`yPercent`) is skipped entirely to prevent mobile jitter.

#### ASCII Diagram (Mobile Layout)
```text
+------------------------------------+
|             05 / 07                |
|       [ PREMIUM FEATURE ]          |
|  BYOK. Your keys. Your advantage.  |
|  [Priv]    [Costs]    [Potential]  |
|  Your keys stay in your browser... |
|                                    |
|  +------------------------------+  |
|  | [Key] BYOK Vault    [Enc]    |  |
|  | ---------------------------- |  |
|  | (Apify)   Scrape    [Active] |  |
|  | (OpenRouter) Models [Active] |  |
|  | + Add New API Key            |  |
|  +------------------------------+  |
|                                    |
|  [Client Enc]      [Zero Transit]  |
|  [Zero Store]      [Direct Pay]    |
+------------------------------------+
```

---

## 3. Performance & Rendering Optimization
*Applied Skill: Fixing Motion Performance (Compositor-Only, Layer Safety, Visibility Pausing)*

To guarantee constant 60/120fps across all target displays, the component implements strict rendering boundaries:

* **Compositor Properties Only**:
  * Hover rotations use `transform: rotateX() rotateY() translate3d()`. No sizing shifts.
  * Reveals animate `transform: translateY()` and `opacity`. No layout mutations.
  * No animated blur filter operations are applied. Glassmorphic backdrops use static filters (`backdrop-filter: blur(16px)`).
* **IntersectionObserver Idle Pausing**:
  * A React `IntersectionObserver` monitors `#privacy`. 
  * When the section is scrolled out of viewport (`isIntersecting === false`), the fake activity log streams and simulated chart updates are instantly paused, dropping CPU usage to `0%`.
* **will-change Lifecycle**:
  * Styles apply `willChange: transform, opacity` temporarily on GSAP animation start, returning to `auto` inside the `onComplete` callback.

---

## 4. Motion Design & Micro-Interactions
*Applied Skill: Magic Animator (Purposeful Curves, Satisfying Interactions)*

### A. 3D Card Tilt on Hover
* **Trigger**: Mouse movement across `.dm-privacy-vault-mockup`.
* **Easing**: Elastic easing curve applied to target `rotateX` / `rotateY` offsets.
* **Tween Formula**:
  * `rotateY` limit: `3deg` max.
  * `rotateX` limit: `-3deg` max.
  * Glow spotlight follows mouse using: `radial-gradient(circle at x y, rgba(255,229,102,0.06) 0%, transparent 50%)`.

### B. Tab Content Swapping
* Clicking sidebar tabs switches display cards inside the mockup frame.
* **Transition**:
  * Active tab slide indicator: `translateY` uses `power3.inOut` over `0.25s`.
  * Panel cross-fade: Outgoing panel fades out (`opacity: 0, y: -6px`, `0.15s` duration). Incoming panel fades in (`opacity: 0 -> 1, y: 6px -> 0`, `0.25s` duration).

### C. Details of Mockup Views

#### 1. API Keys View (Default)
Displays the active list of connected keys with active green indicator rings and a dashed `+ Add New API Key` trigger button.

#### 2. Usage View
Displays cost saving graphs comparing standard SaaS markup rates with raw BYOK cost metrics:
* Platform SaaS markups: `$150.00 / month`
* Raw BYOK cost aggregate: `$14.20 / month`
* Cost Breakdown bar charts:
  * **Apify Scrapes**: `$2.50` (raw Maps scraping credit)
  * **OpenRouter**: `$1.80` (raw personalization GPT-3.5/Gemini API calls)
  * **Vercel hosting**: `$0.00` (free deployments)
  * **Outreach channels**: `$4.90` (WhatsApp/Mailgun raw API usage)

#### 3. Activity Logs View
A scrolling log of the real-time pipeline execution stages:
* `[12:04:12] [Apify] Scraped 48 local listings from Google Maps`
* `[12:04:14] [Scorer] Evaluated 48 leads. 18 qualified (Score >= 60). 30 deleted.`
* `[12:04:16] [OpenRouter] Generated personalized outreach email via Gemini`
* `[12:04:18] [Vercel] Compiled and deployed preview site: nova-dental.app`
* `[12:04:20] [Meta API] Dispatched WhatsApp link preview to +13125550192`
* `[12:04:22] [Mailgun] Dispatched cold email outreach to info@novadental.com`

#### 4. Security View
Details the dual Supabase security layers:
* Central Auth project isolation (waitlist, profiles, usage metrics).
* Decoupled User database instance where all private keys and scraped lead rows reside.
* Local AES-GCM browser encryption protocol summary.

### D. "+ Add New API Key" Simulation Sequence
1. **Trigger**: Click `+ Add New API Key` button.
2. **Modal Fade**: Add Key overlay slides in (`opacity: 0 -> 1, scale: 0.96 -> 1`) using `back.out(1.1)`.
3. **Type Simulation**: Key input field fills with simulated typed chars (`sk-proj-••••••••••••••••`) at `60ms` per character.
4. **Encryption Lock Spin**:
   * Hitting "Save Key" triggers a Lottie-style loop on the lock icon.
   * Lock icon spins 360deg using `elastic.out(1, 0.5)` over `0.6s`.
   * A brief glowing border flash (`animation: dm-glow-border 0.8s ease-in-out`) triggers on the input wrapper.
5. **Success Close**: Modal closes (`scale: 0.95, opacity: 0`) and the new row slides into the main API Keys list with a scale pop.

---

## 5. QA Checklist & Verification

- [ ] **Copywriting Integrity**: Verify that no placeholder text is present. Ensure all names, services, and benefits are specific to ClientHunter Pro's scraper/Vercel/outbound services.
- [ ] **Compositor Verification**: Profile using Chrome DevTools. Check that no Paint or Layout steps are triggered during scroll reveals or 3D tilt.
- [ ] **IntersectionObserver**: Verify that the simulated logging intervals on the Activity tab are completely paused when the section is not visible in the viewport.
- [ ] **Mobile Performance**: Confirm that mouse hover glow and 3D tilts are completely deactivated on touch screens.
- [ ] **Reduced Motion Support**: Verify that sections reveal instantly and tab transitions skip fades when `prefers-reduced-motion: reduce` is active.

---

## 6. Visual & Styling Specifications

### CSS Tokens Mapping

The design uses custom properties from [landing.css](file:///d:/clienthunter-pro/frontend/src/app/(marketing)/landing.css):

| Property / Token | Visual Value | CSS Variable Reference | Usage in Privacy Scene |
|:---|:---|:---|:---|
| **Background color** | `#12130C` | `--dm-bg` | Full section backing color |
| **Elevated box backplate** | `#181912` | `--dm-bg-elevated` | Vault sidebar & main panel backdrop |
| **Accent Amber** | `#FFE566` | `--dm-accent-amber` | Active tab highlights, key icons, "Encrypted" badge |
| **Accent Coral** | `#D6D58B` | `--dm-accent-coral` | Cost bar indicators, alert icons |
| **Muted Grey-Olive** | `#A09F7A` | `--dm-text-muted` | Inactive tab text, sub-labels |
| **Cream Text** | `#FAF8E5` | `--dm-text-primary` | Main titles and header copy |
| **Display Font** | `Syne` | `--dm-font-display` | Display headers and mockup titles |
| **Body Font** | `Karla` | `--dm-font-body` | Detail copy, labels, activity logs |
