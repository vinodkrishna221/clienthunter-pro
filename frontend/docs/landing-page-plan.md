# ClientHunter Pro — Landing Page Implementation Plan

> **Codename**: Desert Mirage
> **Goal**: Build a 5-scene immersive, modern landing page with animations
> **Approach**: Next.js Route Groups splitting marketing from user dashboard

---

## Design Decisions (Locked)

| Decision | Choice |
|---|---|
| **Architecture** | Route Groups: `(marketing)/` for landing, `(dashboard)/` for user app, `(admin)/` for auth & waitlist management |
| **Styling** | Tailwind v4 utilities + custom `landing.css` for new design tokens |
| **Color System** | "Desert Mirage" — dark sand `#1A1610`, amber-coral gradient `#E8A445 → #E06C5D`, sage green `#8DAA91`, warm cream text |
| **Typography** | Syne (headlines) + Karla (body) via `next/font/google` |
| **WebGL Shader** | Radar Sweep / Signal Discovery — warm-toned radar scanning for leads |
| **Custom Cursor** | Radar Ping — crosshair + pulsing radar ring, scanning reticle on hover |
| **Animations** | GSAP + ScrollTrigger for all scroll/sequence animations |
| **Smooth Scroll** | Lenis for smooth scroll performance |
| **CTA Behavior** | "Book a Demo" ➔ redirects to book-demo routing, waitlist captures early users |
| **Logo** | "ClientHunter" (Syne bold) + "Pro" (accent coral) + animated SVG radar arc icon |

---

## Implemented File Structure

```
frontend/src/
├── app/
│   ├── (marketing)/                    ← Landing page route group
│   │   ├── layout.tsx                  ← Immersive layout (no sidebar, Lenis, cursor)
│   │   ├── page.tsx                    ← Landing page entry (assembles scenes 1-5)
│   │   ├── landing.css                 ← Desert Mirage design tokens + animations
│   │   └── components/                 ← Landing-specific components
│   │       ├── Navbar.tsx              ← Fixed morphing nav bar
│   │       ├── CustomCursor.tsx        ← Radar Ping cursor
│   │       ├── LenisProvider.tsx       ← Smooth scroll wrapper
│   │       ├── RadarShader.tsx         ← WebGL radar sweep canvas
│   │       ├── HeroScene.tsx           ← Scene 1: Hero
│   │       ├── ProblemScene.tsx        ← Scene 2: Feast-or-Famine
│   │       ├── ArchitectureScene.tsx   ← Scene 3: How the Pipeline works
│   │       ├── PrivacyScene.tsx        ← Scene 4: Your Privacy (BYOK)
│   │       └── FinalCTAScene.tsx       ← Scene 5: Waitlist CTA / Join
│   ├── (dashboard)/                    ← Dashboard routes
│   └── (admin)/                        ← Admin approval panel routes
```

---

## Implementation Details

### Scene 1: Hero Scene (`HeroScene.tsx`) ✅ COMPLETE
- Full-screen quad using WebGL2 shader (`RadarShader.tsx`) rendering an amber-tinted radar sweep.
- Glowing dots represent leads, brightening as the sweep line passes.
- Headline and subheadline animate in with staggering letter-by-letter GSAP reveals.
- Hovering over CTA triggers custom cursor reticle state.

### Scene 2: The Problem (`ProblemScene.tsx`) ✅ COMPLETE
- Depicts the "Feast-or-Famine Cycle" using ScrollTrigger to draw an organic SVG line chart representing revenue spikes and dips.
- Darker background with a high-intensity noise shader (`FeastFamineShader.tsx`) highlights the pain points of manual lead searching.

### Scene 3: The Architecture Pipeline (`ArchitectureScene.tsx`) ✅ COMPLETE
- Combines the *Solution* and *How It Works* sections into an interactive, step-by-step visual map.
- Animates data dots flowing from Apify maps scraper ➔ AI scoring ➔ template previews ➔ email/WhatsApp dispatches.

### Scene 4: Your Privacy / BYOK (`PrivacyScene.tsx`) ✅ COMPLETE
- An interactive scene explaining the Dual Supabase Architecture (Admin Auth vs BYOK database keys).
- Illustrates how third-party keys are kept strictly local to the user's project, preventing server-side key storage.

### Scene 5: Final CTA (`FinalCTAScene.tsx`) ✅ COMPLETE
- Standardized waitlist capture scene linking to `/waitlist`.
- Uses large magnetic buttons that snap to the cursor coordinates.
- Ends with a full-circle design utilizing the WebGL radar sweep.

---

## Performance & Optimization

- **Pre-rendering & Lazy Loading**: Below-fold scenes are wrapped in `LazyScene.tsx` which uses `IntersectionObserver` to defer mounting.
- **WebGL Frame Management**: Shader rendering loops pause automatically when the tab is hidden or when the section scrolls out of the viewport.
- **Accessibility (a11y)**: Fully navigatable via keyboard, with correct color contrasts (cream text on dark sand) and explicit `prefers-reduced-motion` fallbacks (disabling GSAP ScrollTrigger and shader animation loops).
