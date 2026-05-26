# ClientHunter Pro — Landing Page Hero Section Designs

> **Purpose**: Pre-launch lead capture page (email waitlist)  
> **Target Audience**: Web agencies + small businesses  
> **Stack**: Will be built in Stitch  

---

## Design Decisions (Confirmed)

- **Message**: Lead with outcomes/ROI, not product mechanics  
- **CTA**: Email input + "Get Early Access" button  
- **Visuals**: No dashboard screenshots in the hero — keep it clean  
- **Trust**: Social proof counter + tech logos + tagline  
- **Aesthetic**: Clean SaaS with a cinematic feel  

---

## Option A — Clean Centered (Light)

![Clean minimal hero](./assets/hero_clean_minimal.png)

**Inspired by**: Linear.app, Notion, Stripe

### Structure
- Navbar: logo left, links center, CTA button right
- Centered content block with generous top padding (~160px)
- Pill badge → headline → subtitle → email capture → social proof → tech logos

### Copy

| Element | Text |
|---------|------|
| **Badge** | `AI-Powered Sales Automation` |
| **Headline** | `Close More Clients. Without The Chase.` |
| **Subtitle** | `AI finds, scores, and calls your ideal leads — booking meetings while you focus on delivering great work.` |
| **CTA** | `Get Early Access →` |
| **Proof** | `● 2,400+ agencies on the waitlist` |

### Colors & Fonts

| Token | Value |
|-------|-------|
| Background | `#FAFAF8` (warm off-white) |
| Headline | `#1A1A1A` (near black) |
| Subtitle | `#6B6B6B` |
| CTA Button | `#FF9900` (amber) bg, `#1A1A1A` text |
| Badge | `#FFF5E6` bg, `#CC7A00` text |
| Green dot | `#2DB55D` |

### Implementation Notes
- Headline: 48–64px, bold sans-serif (try Satoshi, Clash Display, or Geist)
- Subtitle: 18px, regular weight, max-width 560px
- Email input: 48px tall, pill shape, light border `#E0E0DC`
- CTA button: attached inline to input on desktop, stacked on mobile
- Pill badge: small rounded pill with amber tint, 13px text
- Tech logos: grayscale, 24px height, row with even spacing
- **No animations needed** — clean static layout works. Optional: subtle fade-in on load

---

## Option B — Dark Cinematic (Centered)

![Dark gradient hero](./assets/hero_dark_gradient.png)

**Inspired by**: Vercel, Linear dark mode, Cal.com

### Structure
Same centered layout as Option A, but on a dark background with a subtle warm glow behind the headline area.

### Copy

| Element | Text |
|---------|------|
| **Badge** | `● Now in Early Access` (with green pulse dot) |
| **Headline** | `Your Next Client Is One Call Away.` |
| **Subtitle** | `AI-powered pipeline that discovers leads, scores them, and makes the call — so you don't have to.` |
| **CTA** | `Join Waitlist →` |
| **Proof** | `2,400+ agencies waiting · No credit card required` |

### Colors & Fonts

| Token | Value |
|-------|-------|
| Background | `#0A0A0F` (near black) |
| Glow | Radial gradient of `rgba(255, 153, 0, 0.06)` behind center |
| Headline | `#FFFFFF` |
| Subtitle | `#999999` |
| CTA Button | `#FF9900` bg, `#0A0A0F` text |
| Input | `#1A1A1F` bg, `#333` border |
| Badge | `#1A1F1A` bg, `#2DB55D` text + dot |

### Implementation Notes
- Same sizing as Option A
- Background: solid dark + a single `radial-gradient` centered behind headline (300-500px radius, very low opacity amber)
- Input field: dark background with subtle border, white placeholder text
- Tech logos: white/light gray at 40% opacity
- The amber glow adds just enough warmth — don't overdo it
- This option matches the existing app's dark aesthetic, so it creates visual continuity between landing page → app

---

## Option C — Split Layout (Light)

![Split layout hero](./assets/hero_split_layout.png)

**Inspired by**: Clay.com, HubSpot, Attio

### Structure
- Navbar across full width
- 50/50 split: left = text content (left-aligned), right = abstract brand visual
- Text side is padded and vertically centered

### Copy

| Element | Text |
|---------|------|
| **Label** | `AI SALES AUTOMATION` (small, amber, uppercase) |
| **Headline** | `Find Clients. Score Leads. Book Meetings. All on Autopilot.` |
| **Subtitle** | `The end-to-end sales pipeline that scrapes, qualifies, and calls your prospects using AI voice agents.` |
| **CTA** | `Get Early Access` |
| **Proof** | `Trusted by 2,400+ agencies` |

### Colors & Fonts

Same as Option A palette. The right side visual uses:
- Amber circle/ring: `#FF9900` at varying opacities
- Green accent: `#2DB55D`
- Keep shapes simple — circles, rings, or a subtle gradient blob

### Implementation Notes
- Left column: 50% width, left-aligned text, max-width 520px
- Right column: centered abstract shape (CSS gradient circles work fine, no need for SVG)
- Email + CTA stacked vertically on this layout (not inline)
- On mobile: stacks to single column, visual moves below or hides
- The abstract shape is just branding — keep it simple. A large amber ring or gradient orb is enough

---

## Alternate Headline Options

Pick whichever resonates most. Test a few if possible.

| # | Headline | Angle |
|---|----------|-------|
| 1 | Close More Clients. Without The Chase. | Outcome + relief |
| 2 | Your Next Client Is One Call Away. | Proximity/ease |
| 3 | Stop Prospecting. Start Closing. | Action/contrast |
| 4 | Find Clients. Score Leads. Book Meetings. All on Autopilot. | Comprehensive |
| 5 | The Sales Team That Never Sleeps. | Personification |
| 6 | From Cold Lead to Booked Meeting. Automatically. | Journey |

---

## Recommended Approach

**Start with Option B (Dark)** for these reasons:

1. It matches the existing app's dark industrial aesthetic — visitors won't get visual whiplash when they sign up and enter the dashboard
2. Dark backgrounds with amber accent = instant premium feel with minimal effort
3. The centered layout is the simplest to build and the hardest to mess up
4. It works great on both desktop and mobile without complex responsive breakpoints

If you want a lighter, more "approachable" vibe for a broader audience, go with **Option A**.

If you want more visual interest and don't mind extra responsive work, **Option C** is the most dynamic layout.

---

## Navbar Structure (All Options)

```
[Logo: C icon + "CLIENTHUNTER PRO"]     [Features]  [Pricing]  [About]     [Get Early Access →]
```

- Logo: amber square with "C", text in dark/white depending on theme
- Nav links: 14px, medium weight, subtle hover underline
- CTA button: amber, rounded, stands out from nav links
- On mobile: hamburger menu

---

## Below The Hero (Quick Notes)

After the hero, the page should flow into:

1. **Social proof bar** — "Trusted by teams at..." with logos
2. **3 feature cards** — Scraping, AI Scoring, Voice Calling (brief, icon + title + 1 line)
3. **How it works** — 3 steps with numbered icons
4. **Testimonial/quote** — single impactful quote
5. **Final CTA** — repeat email capture
6. **Footer** — links, legal, socials
