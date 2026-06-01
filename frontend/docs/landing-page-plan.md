# ClientHunter Pro — Awwwards Landing Page Implementation Plan

> **Codename**: Desert Mirage
> **Goal**: Build a 7-scene immersive landing page that wins Awwwards Site of the Day
> **Approach**: Phased build inside the existing `frontend/` project using Next.js Route Groups

---

## Design Decisions (Locked)

| Decision | Choice |
|---|---|
| **Architecture** | Route Groups: `(marketing)/` for landing, `(dashboard)/` for existing app |
| **Styling** | Tailwind v4 utilities + custom `landing.css` for new design tokens |
| **Color System** | "Desert Mirage" — dark sand `#1A1610`, amber-coral gradient `#E8A445 → #E06C5D`, sage green `#8DAA91`, warm cream text |
| **Typography** | Syne (headlines) + Karla (body) via `next/font/google` |
| **WebGL Shader** | Radar Sweep / Signal Discovery — warm-toned radar scanning for leads |
| **Custom Cursor** | Radar Ping — crosshair + pulsing radar ring, scanning reticle on hover |
| **Animations** | GSAP + ScrollTrigger for all scroll/sequence animations |
| **Smooth Scroll** | Lenis for buttery scroll feel |
| **CTA Behavior** | "Book a Demo" → external booking link (placeholder `#book-demo`) |
| **Pricing** | Waitlist tease — no price shown, "Coming Soon / Invite Only" |
| **Logo** | "ClientHunter" (Syne bold) + "Pro" (accent coral) + animated SVG radar arc icon |

---

## File Structure (Final State)

```
frontend/src/
├── app/
│   ├── (marketing)/                    ← NEW: Landing page route group
│   │   ├── layout.tsx                  ← Immersive layout (no sidebar, Lenis, cursor)
│   │   ├── page.tsx                    ← Landing page entry (assembles all scenes)
│   │   ├── landing.css                 ← Desert Mirage design tokens + animations
│   │   └── components/                 ← Landing-specific components
│   │       ├── Navbar.tsx              ← Fixed morphing nav bar
│   │       ├── CustomCursor.tsx        ← Radar Ping cursor
│   │       ├── LenisProvider.tsx       ← Smooth scroll wrapper
│   │       ├── RadarShader.tsx         ← WebGL radar sweep canvas
│   │       ├── HeroScene.tsx           ← Scene 1: Hero
│   │       ├── ProblemScene.tsx        ← Scene 2: Feast-or-Famine
│   │       ├── SolutionScene.tsx       ← Scene 3: Meet ClientHunter Pro
│   │       ├── HowItWorksScene.tsx     ← Scene 4: Three Steps
│   │       ├── DashboardScene.tsx      ← Scene 5: Dashboard Preview
│   │       ├── PricingScene.tsx        ← Scene 6: Waitlist Tease
│   │       ├── FinalCTAScene.tsx       ← Scene 7: Final CTA
│   │       ├── Footer.tsx              ← Minimal footer
│   │       └── MagneticButton.tsx      ← Reusable magnetic hover button
│   ├── (dashboard)/                    ← MOVED: Existing dashboard routes
│   │   ├── layout.tsx                  ← Current DashboardLayout wrapper
│   │   ├── page.tsx                    ← Current dashboard (moved from app/page.tsx)
│   │   ├── leads/                      ← Moved from app/leads/
│   │   ├── pipeline/                   ← Moved from app/pipeline/
│   │   ├── voice/                      ← Moved from app/voice/
│   │   ├── settings/                   ← Moved from app/settings/
│   │   └── templates/                  ← Moved from app/templates/
│   ├── layout.tsx                      ← Root layout (shared: html, body, fonts)
│   ├── globals.css                     ← Shared base CSS (Tailwind config)
│   └── ...                             ← Other shared files (favicon, etc.)
└── ...
```

> **Note**: The `(dashboard)/` route group does NOT exist yet. It will be created in Phase 1
> by moving all existing routes (`leads/`, `pipeline/`, `voice/`, `settings/`, `templates/`,
> `page.tsx`, `components/`) into it. Route groups use parentheses in the folder name and are
> invisible in URLs — so `/leads` stays `/leads`, not `/dashboard/leads`.

---

## Phase 1: Foundation + Route Group Migration

**Estimated effort**: Medium
**What you get**: Working route group split, new dependencies installed, landing page skeleton
rendering at `/`, dashboard untouched at existing URLs

### 1.1 Install Dependencies

```bash
pnpm add gsap @gsap/react lenis
```

| Package | Purpose |
|---|---|
| `gsap` + `@gsap/react` | Animation engine — timelines, tweens, ScrollTrigger |
| `lenis` | Smooth scroll library |

### 1.2 Restructure Routes with Route Groups

This is the highest-risk step. All existing routes move under `(dashboard)/`.
URLs remain unchanged — route groups are invisible in the URL path.

**Files to create:**

| File | Purpose |
|---|---|
| `src/app/(marketing)/layout.tsx` | Standalone layout — NO sidebar, NO DashboardLayout. Loads Syne + Karla fonts, imports `landing.css`, wraps in LenisProvider, renders CustomCursor |
| `src/app/(marketing)/page.tsx` | Landing page entry — assembles all 7 scene components. Server Component |
| `src/app/(marketing)/landing.css` | Desert Mirage design tokens (oklch colors, typography vars, spacing scale, animation keyframes) |
| `src/app/(dashboard)/layout.tsx` | Wraps children in existing DashboardLayout + TooltipProvider. Preserves Orbitron + JetBrains Mono fonts |

**Files to move (existing → new location):**

| Current Path | New Path |
|---|---|
| `src/app/page.tsx` | `src/app/(dashboard)/page.tsx` |
| `src/app/leads/` | `src/app/(dashboard)/leads/` |
| `src/app/pipeline/` | `src/app/(dashboard)/pipeline/` |
| `src/app/voice/` | `src/app/(dashboard)/voice/` |
| `src/app/settings/` | `src/app/(dashboard)/settings/` |
| `src/app/templates/` | `src/app/(dashboard)/templates/` |
| `src/app/components/` | `src/app/(dashboard)/components/` |

**Files to modify:**

| File | Changes |
|---|---|
| `src/app/layout.tsx` | Strip DashboardLayout wrapper — becomes minimal shell (`<html>`, `<body>`, font vars, `globals.css`). Both route groups inherit from this |

### 1.3 Landing.css — Desert Mirage Design Tokens

```css
/* Color tokens using oklch() for perceptual uniformity */
--dm-bg: oklch(0.15 0.02 65);           /* Dark sand #1A1610 */
--dm-bg-elevated: oklch(0.18 0.02 65);   /* Slightly lighter sand */
--dm-accent-amber: oklch(0.75 0.15 75);  /* Warm amber #E8A445 */
--dm-accent-coral: oklch(0.65 0.18 30);  /* Coral #E06C5D */
--dm-accent-sage: oklch(0.68 0.06 155);  /* Sage green #8DAA91 */
--dm-text-primary: oklch(0.92 0.02 80);  /* Warm cream */
--dm-text-body: oklch(0.82 0.02 80);     /* Slightly dimmer */
--dm-text-muted: oklch(0.55 0.02 80);    /* Muted */

/* Typography */
--dm-font-display: 'Syne', sans-serif;
--dm-font-body: 'Karla', sans-serif;
```

### 1.4 Skeleton Components

| Component | Description |
|---|---|
| `Navbar.tsx` | Placeholder nav with logo text + 3 anchor links + CTA button. Client component for future scroll morphing |
| `Footer.tsx` | Minimal: logo, copyright, Privacy / Terms / Contact links. Static |

### 1.5 Verification Checklist

- [ ] `pnpm dev` — Landing page renders at `http://localhost:3000/`
- [ ] Dashboard renders at `http://localhost:3000/leads` (and all other existing routes)
- [ ] No visual regressions in the dashboard
- [ ] `pnpm build` — No TypeScript/build errors

---

## Phase 2: Hero Scene (The $10M Money Shot)

**Estimated effort**: High
**What you get**: Full-screen hero with WebGL radar sweep shader, GSAP text reveal animations,
magnetic CTA buttons, parallax layers, and smooth scroll via Lenis

### 2.1 Lenis Smooth Scroll

**`LenisProvider.tsx`** — Client component wrapping the page in Lenis:
- Integrates with GSAP ScrollTrigger via `lenis.on('scroll', ScrollTrigger.update)`
- Config: `duration: 1.2`, `smoothWheel: true`
- Cleans up on unmount

### 2.2 Custom Cursor — Radar Ping

**`CustomCursor.tsx`** — Client component rendering a cursor overlay:

| State | Behavior |
|---|---|
| **Default** | Small crosshair (`+`) centered on mouse with spring-physics lerp |
| **Radar ping** | Every 2s, a faint ring animates outward (CSS `@keyframes` scale + opacity) |
| **Hover (links)** | Crosshair morphs into rotating scanning reticle (CSS border segments + `animation: rotate`) |
| **Hover (buttons)** | Reticle expands, faint "LOCK" text fades in beside it |
| **Touch devices** | Detects touch → hides entirely, restores native cursor |
| **Viewport exit** | Cursor hides when mouse leaves window |

- Uses `requestAnimationFrame` for 60fps tracking
- CSS `cursor: none` on marketing layout body

### 2.3 WebGL Radar Sweep Shader

**`RadarShader.tsx`** — Client component with `<canvas>` + WebGL2 context:

**Vertex shader**: Full-screen quad (two triangles)

**Fragment shader (GLSL)**:
- Dark sand background with subtle noise grain texture
- Rotating radar sweep beam (angular gradient, warm amber glow) — 360° every ~8 seconds
- As beam passes: glowing dots (leads) are "discovered" and persist with slow fade
- Dots pulse gently with randomized phase offsets
- Mouse position (uniform `u_mouse`) influences beam focal area — beam brightens, discovers more dots near cursor
- Occasional pulse rings from discovered dots (concentric expanding circles)
- Colors: warm amber dots, coral sweep beam, sage green for "qualified" highlights

**Uniforms**: `u_time`, `u_resolution`, `u_mouse`, `u_scroll`

**Performance**: Fixed ~200-300 dots computed entirely in shader (no JS particle overhead)

**Fallback**: WebGL unavailable → CSS gradient background with animated opacity layers

**Responsiveness**: Canvas resizes on window resize with DPI handling (`devicePixelRatio`)

### 2.4 Hero Content + GSAP Animations

**`HeroScene.tsx`** — Full viewport height (`100vh` / `100dvh`):

**Layer Stack** (back to front):
1. `RadarShader` canvas — `position: absolute`, `z-index: 0`
2. Floating ambient geometric shapes — `opacity: 0.1`, 0.5x scroll speed via ScrollTrigger
3. Content layer — headline, subheadline, CTAs
4. Foreground grain overlay — CSS noise texture

**Headline**: *"Your next client is already out there. We bring them to you."*
- Manual text split into `<span>` per character
- GSAP `fromTo()`: `clip-path: inset(0 100% 0 0)` → `clip-path: inset(0 0% 0 0)`
- Stagger: `0.03s` per character, ease: `power3.inOut`
- 1.5s initial delay

**Subheadline**: *"AI-powered lead discovery, qualification, and voice outreach — running on autopilot while you focus on what you do best."*
- `gsap.fromTo()`: `y: 30, opacity: 0` → `y: 0, opacity: 1`
- Triggers 0.4s after headline completes, ease: `power2.out`

**CTA Buttons**:
- Primary: "Book a Demo →" (filled, amber-coral gradient)
- Secondary: "See How It Works ↓" (outlined, warm cream border)
- Scale in: `scale: 0.8, opacity: 0` → `scale: 1, opacity: 1`, spring ease, 0.2s stagger

**Scroll indicator**: Animated chevron at bottom — CSS `@keyframes` pulse, fades on first scroll

### 2.5 Magnetic Button Component

**`MagneticButton.tsx`** — Reusable:
- Subtly follows mouse within ~100px tolerance radius
- `transform: translate(dx, dy)` capped at ±15px
- Springs back on mouse leave (GSAP spring)
- Two variants: `filled` (gradient bg) and `outlined` (border only)

### 2.6 Page Load Choreography (GSAP Timeline)

| Step | Animation | Duration | Ease |
|---|---|---|---|
| 1 | Custom cursor fades in | 0.3s | — |
| 2 | Nav slides down from top | 0.5s | `power3.out` |
| 3 | Radar shader canvas fades in | 0.8s | — |
| 4 | Headline characters clip-path reveal | 1.2s total | `power3.inOut` (stagger 0.03s) |
| 5 | Subheadline fades up | 0.6s (0.3s after headline) | `power2.out` |
| 6 | CTA buttons scale in | 0.4s (0.2s stagger) | `elastic.out` |
| 7 | Scroll indicator pulses | ∞ loop | — |

### 2.7 Verification Checklist

- [ ] Shader renders and responds to mouse movement
- [ ] Cursor changes state on hover (links vs buttons vs text)
- [ ] Text animation sequence plays on page load in correct order
- [ ] Lenis smooth scroll works
- [ ] 60fps on mid-range hardware (DevTools Performance tab)
- [ ] Fallback renders on devices without WebGL
- [ ] Responsive: correct on mobile (no custom cursor, shader scales)

---

## Phase 3: Scenes 2–4 (Problem → Solution → How It Works)

**Estimated effort**: High
**What you get**: Three scroll-triggered scenes with pinned animations, feature cards,
and step-by-step reveals

### 3.1 Navbar Scroll Morphing

**Modify `Navbar.tsx`**:
- GSAP ScrollTrigger at `scrollY > 100`
- Transparent → compact with `backdrop-filter: blur(12px)` + semi-transparent dark sand
- Height: ~80px → ~60px, logo scales down
- Transition: `power2.inOut`, 0.3s

### 3.2 Scene 2: The Problem — "The Feast-or-Famine Cycle"

**`ProblemScene.tsx`**:

- **ScrollTrigger pin**: Pins in viewport, animation plays over ~3x viewport height of scroll
- **Background**: Darker than base sand, higher-intensity CSS grain/noise overlay
- **Feast-or-Famine Graph**:
  - SVG `<path>` with organic curves (hand-drawn feel)
  - `stroke-dashoffset` animated by ScrollTrigger scrub
  - Labels at peaks ("Busy month") and valleys ("Where are the clients?")
  - Muted warm tones: dim amber peaks, dim coral valleys
- **Copy reveals** (line by line on scroll progress):
  1. "You're incredible at what you do."
  2. "But finding clients? That's a different skill entirely."
  3. "Cold emails go unanswered. Referrals are unpredictable."
  4. "You didn't become a freelancer to become a salesperson."
  5. **"What if the clients came to you?"** — accent color shift, background brightens
- Final line triggers atmosphere transition into Scene 3

### 3.3 Scene 3: The Solution — "Meet ClientHunter Pro"

**`SolutionScene.tsx`**:

- **Atmosphere shift**: Background transitions from dark moody → brighter warm sand
- **Three feature cards** with parallax (different scroll speeds: 1x, 0.95x, 0.9x)
- Each card: staggered scroll-triggered reveal

| Feature | Icon Animation | Headline | Micro-animation |
|---|---|---|---|
| AI Lead Discovery | SVG radar rotation + pulse rings (CSS) | "Find clients in any city, any niche" | Miniature radar scanning |
| AI Voice Calling | SVG waveform undulation (CSS) | "An AI agent that speaks for you" | Sound waveform bars |
| Pipeline & CRM | SVG pipeline stages lighting up (CSS) | "From stranger to client, tracked end-to-end" | Dots flowing through stages |

### 3.4 Scene 4: How It Works — "Three Steps to Autopilot"

**`HowItWorksScene.tsx`**:

- **Horizontal progression** (vertical on mobile)
- **Connecting thread**: SVG line animating between steps via ScrollTrigger scrub on `stroke-dashoffset`
- **Step numbers**: Large semi-transparent "01", "02", "03" in background

| Step | Title | Description |
|---|---|---|
| 01 | "Tell us your niche" | Choose industry, target location, ideal client type. Our AI knows where to look. |
| 02 | "We find & qualify leads" | AI scrapes, scores, ranks by conversion probability. Only the best reach your dashboard. |
| 03 | "AI calls & books for you" | Voice agent makes calls, handles conversations, books appointments while you sleep. |

- **Result animation** after Step 3: Calendar notification card pops in
  - Slide-up + scale, elastic ease
  - "New appointment booked — Tomorrow, 2:00 PM"
  - Gentle glow behind card

### 3.5 Verification Checklist

- [ ] Navbar morphs correctly on scroll
- [ ] Scene 2 pins and animates through scroll correctly
- [ ] Scene 2 → Scene 3 atmosphere transition is smooth
- [ ] Feature cards have depth/parallax effect
- [ ] How It Works connecting line draws on scroll
- [ ] Calendar notification appears after Step 3
- [ ] All animations respect `prefers-reduced-motion`

---

## Phase 4: Scenes 5–7 (Dashboard + Pricing + Final CTA)

**Estimated effort**: Medium
**What you get**: Animated dashboard mockup, pricing tease, and full-circle final CTA

### 4.1 Scene 5: Dashboard Preview

**`DashboardScene.tsx`**:

- **3D-tilted mockup**: CSS `perspective` + `rotateX/Y` (NOT a screenshot — stylized representation)
- **Animated counters** (GSAP ScrollTrigger, triggered on viewport entry):
  - "147 Leads Found This Week"
  - "23 Calls Made Today"
  - "8 Appointments Booked" (+ celebration micro-animation)
  - "89% Lead Quality Score" (SVG circular progress ring via `stroke-dashoffset`)
- **Glassmorphic card overlays**: Floating stat cards with slight parallax
- **Glow halo**: Radial gradient behind the frame (amber → transparent)
- Mobile: flattened, stacked cards

### 4.2 Scene 6: Pricing Tease — Waitlist

**`PricingScene.tsx`**:

- **Clean, minimal section** — contrast with the immersive scenes
- **Single card** with:
  - Animated border glow (CSS `@keyframes` through amber → coral → sage)
  - Mouse-driven 3D tilt (`perspective(1000px) rotateX() rotateY()`)
  - Badge: "Coming Soon" (subtle pulse animation)
  - Headline: "Early access pricing. Invite only."
  - Subtext: "Book a demo to see our plans."
  - CTA: "Get Early Access →" (MagneticButton, filled)
- **NO price. NO features. Pure intrigue.**
- GSAP: Card scales 0.9 → 1.0, fades in on scroll entry

### 4.3 Scene 7: Final CTA — "Your Clients Are Waiting"

**`FinalCTAScene.tsx`**:

- Full viewport height
- **Shader bookend**: Radar effect returns INVERTED — dots converge INWARD (or simplified CSS version)
- Visual full-circle closure
- **Content**:
  - Headline: "Stop hunting. Start attracting."
  - Subheadline: "Book a 15-minute demo and see how ClientHunter Pro fills your pipeline on autopilot."
  - CTA: "Book Your Demo →" (large MagneticButton)
  - Sub-text: "No credit card required. Setup in under 5 minutes."
- GSAP: Same clip-path headline technique as hero

### 4.4 Verification Checklist

- [ ] Dashboard mockup tilts in 3D on scroll entry
- [ ] Counters animate from 0 → target
- [ ] Pricing card tilts with mouse
- [ ] Final CTA has visual distinction from hero
- [ ] All sections reachable via nav links
- [ ] Full page scroll is smooth and cohesive

---

## Phase 5: Polish, Performance & Responsive

**Estimated effort**: Medium
**What you get**: Production-ready landing page — responsive, accessible, performant, SEO-optimized

### 5.1 Responsive Breakpoints

| Breakpoint | Adjustments |
|---|---|
| **Mobile (< 768px)** | No custom cursor; shader at 0.5x DPI; cards stack vertically; How It Works vertical; dashboard mockup flat; full-width CTAs; parallax disabled |
| **Tablet (768–1024px)** | Reduced parallax; 2-column feature cards; reduced shader quality |
| **Desktop (> 1024px)** | Full experience |

### 5.2 Performance

- WebGL: `requestAnimationFrame` with tab visibility check (pause when hidden)
- GSAP: `will-change: transform` during animation, remove after
- Images: `next/image` with proper sizing
- Fonts: `display: swap` via `next/font`
- `prefers-reduced-motion`: Disable all GSAP, disable shader motion, show static content
- Lazy-load below-fold scenes with `IntersectionObserver`

### 5.3 SEO & Meta

```tsx
export const metadata: Metadata = {
  title: 'ClientHunter Pro — AI-Powered Lead Generation for Freelancers',
  description: 'Stop cold-emailing. ClientHunter Pro discovers, qualifies, and calls your leads on autopilot.',
  openGraph: {
    title: 'ClientHunter Pro — Your Clients Are Already Looking For You',
    description: 'AI-powered lead discovery, qualification, and voice outreach on autopilot.',
    type: 'website',
  },
};
```

### 5.4 Accessibility

- Visible focus states on all interactive elements
- WCAG AA color contrast (warm cream on dark sand)
- Semantic HTML: `<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`
- `aria-labels` on icon-only buttons
- Skip-to-content link
- Full keyboard navigation

### 5.5 Final Verification

- [ ] Lighthouse: Performance > 90, Accessibility > 90, SEO > 95
- [ ] Cross-browser: Chrome, Firefox, Safari, Edge
- [ ] Mobile: iOS Safari, Android Chrome
- [ ] `pnpm build` — zero errors
- [ ] `pnpm lint` — zero warnings
- [ ] Full page scroll recorded for review

---

## Risk Mitigation

| Risk | Mitigation |
|---|---|
| Route group migration breaks existing routes | Test all existing routes after Phase 1 before proceeding |
| WebGL performance on low-end devices | CSS gradient fallback; reduced particle count; lower DPI |
| GSAP + Lenis conflicts | Follow official integration pattern; test in Phase 2 |
| Tailwind class conflicts between marketing/dashboard | Scope via `landing.css` custom properties; no Tailwind theme overrides |
| Custom cursor accessibility | Native cursor fallback on touch + `prefers-reduced-motion` |

---

## Open Questions

1. **Dashboard root URL**: After migration, `/` becomes the landing page. Existing routes
   like `/leads`, `/pipeline` keep their URLs (route groups are invisible). The current
   dashboard home (`/`) would need a new path — should it be accessible at `/dashboard`
   or just through the sidebar links?

2. **"Book a Demo" URL**: Using `#book-demo` as placeholder. Do you have a Calendly/Cal.com
   link ready, or should we build a simple email capture form as fallback?

3. **"View Plans →" link**: Where should it point? Same `#book-demo`, a future `/pricing`
   page, or nowhere for now?
