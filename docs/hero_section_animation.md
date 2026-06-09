# Hero Section Layout & Animation Specification: HeroScene.tsx

This document serves as the single source of truth for engineering and design teams to understand, verify, and maintain the entrance choreography, layout layering, interactive states, and performance optimizations implemented in [HeroScene.tsx](file:///d:/clienthunter-pro/frontend/src/app/(marketing)/components/HeroScene.tsx) and [RadarShader.tsx](file:///d:/clienthunter-pro/frontend/src/app/(marketing)/components/RadarShader.tsx).

---

## 1. Timeline Architecture

The hero section features a page-load entrance choreography driven by GSAP. All animations use GSAP's `power2.out` easing with a base duration of `0.6s` (except the WebGL Radar Shader canvas fade-in, which has a duration of `0.8s`).

### Entrance choreography sequence:

| Start Time (s) | Target Element(s) | Animation Properties | GSAP Configuration Details |
| :--- | :--- | :--- | :--- |
| **0.00s** (0ms) | Nav Header (`.dm-landing header`) | `y: -80` ──> `0`<br>`opacity: 0` ──> `1` | Slides down from the top. Easing: `power2.out`, duration: `0.6s`. |
| **0.00s** (0ms) | Radar Canvas (`.dm-hero-shader`) | `opacity: 0` ──> `1` | Fades in smoothly over `0.8s`. Easing: `power2.out`. |
| **0.00s** (0ms) | Badge (`.dm-hero-badge`) | `opacity: 0` ──> `1`<br>`scale: 0.95` ──> `1` | Scales up slightly and fades in. Duration: `0.6s`. |
| **0.15s** (150ms)| Headline Words (`.dm-hero-word`) | `y: 20` ──> `0`<br>`opacity: 0` ──> `1` | Staggered reveal of each word in the `h1` container. Easing: `power2.out`, duration: `0.6s`, `stagger: 0.08`. |
| **0.50s** (500ms)| Elegant Divider (`subheadlineRef`) | `y: 20` ──> `0`<br>`opacity: 0` ──> `1` | Center diamond and gradient line borders slide up. Duration: `0.6s`. |
| **0.70s** (700ms)| Descriptor & Features (`.dm-hero-descriptor`) | `y: 10` ──> `0`<br>`opacity: 0` ──> `1` | Paragraph body text and bottom features row fade in together. Duration: `0.6s`. |
| **0.90s** (900ms)| CTA Buttons (`ctaRef`) | `y: 15` ──> `0`<br>`opacity: 0` ──> `1` | Primary and secondary buttons slide up. Duration: `0.6s`. |
| **1.10s** (1100ms)| Scroll Indicator (`scrollIndicatorRef`)| `opacity: 0` ──> `1` | Fades in as the final element in the entrance choreography. Duration: `0.6s`. |

---

## 2. Visual Layer Stack

To create a depth of field and premium layout aesthetics, elements in the hero section are stacked using precise `z-index` positions, gradients, and custom noise textures:

```text
  [ LAYER 3: Content Container (z-index: 10) ]
        - Badge (✨ Powered by AI)
        - h1 Headline (Syne font, fluid sizing)
        - Divider & Descriptor Paragraph
        - CTA Buttons (Book a Demo / See How It Works)
        - Features Row (Icons + descriptions)
                          │
                          ▼
  [ LAYER 2: Floating Parallax Shapes (z-index: 5) ]
        - Shape 1: Rotated square border (top 15%, left 10%)
        - Shape 2: Circle border (top 25%, right 15%)
        - Shape 3: Horizontal gradient line (bottom 30%, left 20%)
                          │
                          ▼
  [ LAYER 1.8: Floating Ambient Particles (z-index: 4) ]
        - 4 absolute-positioned amber circles (width/height: 4px)
        - Glowing shadows, drifting on staggered 10s-16s dm-float loops
                          │
                          ▼
  [ LAYER 1.5: Gradients & Noise Overlay (z-index: 2-3) ]
        - z-index: 2: Radial amber gradient (ellipse at 30% 60%, 12% opacity)
        - z-index: 3: Grainy texture SVG overlay (opacity: 0.035)
                          │
                          ▼
  [ LAYER 1: Background WebGL Canvas (z-index: 0) ]
        - RadarShader (.dm-hero-shader) full-bleed canvas
        - Sweeping amber-coral beam + interactive mouse tracking
```

### Layer Detail Specifications

1. **Layer 1 (Background Canvas)**:
   * **Element**: `RadarShader` (`.dm-hero-shader`) component rendering an HTML `<canvas>` element.
   * **CSS Classes**: `absolute inset-0 z-0`
   * **Rendering Mode**: WebGL2 rendering pipeline with a fragment shader computing a procedural radar sweep beam (amber-coral gradient) rotating on a ~8s interval, 250 deterministic amber/sage dots, mouse coordinate tracking to boost regional brightness, and dynamic expansion rings. Falls back to three animated CSS radial gradients (Amber, Coral, Sage) in case of WebGL incompatibility.

2. **Layer 1.5 (Gradients & Textures)**:
   * **Amber Glow Overlay**:
     * **Element**: Absolute-positioned `div` container.
     * **CSS Styles**: `pointer-events-none absolute inset-0 z-[2]`
     * **Background**: `radial-gradient(ellipse at 30% 60%, rgba(245,158,11,0.12) 0%, transparent 60%)`
   * **SVG Grain Overlay**:
     * **Element**: Absolute-positioned `div` container.
     * **CSS Styles**: `pointer-events-none absolute inset-0 z-[3]`
     * **Opacity**: `0.035`
     * **Background Pattern**: SVG filter (`feTurbulence`) drawing a fine fractal noise texture:
       ```xml
       <svg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'>
         <filter id='noiseFilter'>
           <feTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/>
         </filter>
         <rect width='100%' height='100%' filter='url(#noiseFilter)'/>
       </svg>
       ```

3. **Layer 1.8 (Floating Particles)**:
   * **Element**: Absolute-positioned container `div` with `pointer-events-none overflow-hidden absolute inset-0 z-[4]`.
   * **Sub-elements**: Array of 4 absolute-positioned circles representing ambient dust particles.
   * **Individual Properties**:
     * **Sizing**: `width: 4px`, `height: 4px`, `borderRadius: 50%`.
     * **Styling**: Background color `rgba(245,158,11,0.6)` with a glow shadow `0 0 10px rgba(245,158,11,0.8)`.
     * **Placement & Animation Timeline**:
       * *Particle 1*: `top: 20%`, `left: 15%`, delay: `0s`, duration: `10s`.
       - *Particle 2*: `top: 40%`, `left: 40%`, delay: `1s`, duration: `12s`.
       - *Particle 3*: `top: 60%`, `left: 65%`, delay: `2s`, duration: `14s`.
       - *Particle 4*: `top: 80%`, `left: 20%`, delay: `3s`, duration: `16s`.
       - *Formula*: `top: 20 + i * 20%`, `left: 15 + (i * 25) % 70%`. Animation: `dm-float` (`ease-in-out infinite`).

4. **Layer 2 (Geometric Parallax Shapes)**:
   * **Element**: Absolute-positioned parallax shape container `div` referenced by `shapesRef`.
   * **CSS Styles**: `pointer-events-none overflow-hidden absolute inset-0 z-[5]`
   * **Shape 1 (Rotated Square)**:
     * **Styling**: `position: absolute`, `top: 15%`, `left: 10%`, `width: 60px`, `height: 60px`, border `1px solid oklch(0.75 0.15 75 / 0.08)`, rotated 45 degrees (`transform: rotate(45deg)`).
     * **Animation**: Loop via `dm-float 8s ease-in-out infinite`.
   * **Shape 2 (Circle)**:
     * **Styling**: `position: absolute`, `top: 25%`, `right: 15%`, `width: 40px`, `height: 40px`, border `1px solid oklch(0.65 0.18 30 / 0.06)`, `borderRadius: 50%`.
     * **Animation**: Loop via `dm-float 10s ease-in-out infinite 2s` (2s stagger).
   * **Shape 3 (Horizontal Line)**:
     * **Styling**: `position: absolute`, `bottom: 30%`, `left: 20%`, `width: 100px`, `height: 1px`, background `linear-gradient(90deg, transparent, oklch(0.68 0.06 155 / 0.1), transparent)`.
     * **Animation**: Loop via `dm-float 12s ease-in-out infinite 1s` (1s stagger).

5. **Layer 3 (Foreground Content)**:
   * **Element**: Centered layout wrapper `div`.
   * **CSS Styles**: `relative z-10 text-center max-w-[1200px] flex flex-col items-center mx-auto` (styled inline with `padding: 120px 1.5rem 0`).
   * **Interactive Elements**: Fully accessible badge, headline words, diamond divider, paragraph, CTAs, and a responsive feature list.

---

## 3. Step-by-Step Animation Phases

### Phase 1: Initial Load State (0.0s)
* **Choreography Timestamp**: `0.0s`
* **Target Elements**: `.dm-landing header`, `.dm-hero-shader`, `.dm-hero-badge`

#### A. Component State
The section initializes as the page loads. The dark sand background layout mounts. The navigation bar slides down into position, while the WebGL radar shader fades in to full opacity. The `✨ Powered by AI` badge scales slightly from 0.95 and fades in to 1. All other text lines, divider, buttons, and scroll indicators remain hidden at `opacity: 0`.

#### B. DOM & Style Modifications
* `.dm-landing header` style transitions:
  * **From**: `transform: translateY(-80px)`, `opacity: 0`
  * **To**: `transform: translateY(0px)`, `opacity: 1` (duration: `0.6s`, ease: `power2.out`)
* `.dm-hero-shader` style transitions:
  * **From**: `opacity: 0`
  * **To**: `opacity: 1` (duration: `0.8s`, ease: `power2.out`)
* `.dm-hero-badge` style transitions:
  * **From**: `transform: scale(0.95)`, `opacity: 0`
  * **To**: `transform: scale(1)`, `opacity: 1` (duration: `0.6s`, ease: `power2.out`)

#### C. Visual Layout & Movement Vector Diagram
```text
+--------------------------------------------------------------+
| [Logo]           [Header: Slide Down (y: -80 -> 0)]          |
|                               │                              |
|                               ▼                              |
|                                                              |
|                        ✨ Powered by AI                      |
|                       (Scale 0.95 -> 1)                      |
|                               │                              |
|                               ▼                              |
|                                                              |
|                                                              |
|                     . . . . . . . . . .                      |
|                   :                     :                    |
|                  :    (Radar Shader      :                   |
|                  :       Fade In)        :                   |
|                   :                     :                    |
|                     . . . . . . . . . .                      |
|                                                              |
|                                                              |
|                                                              |
+--------------------------------------------------------------+
```

---

### Phase 2: Headline Reveal & Staggers (0.15s)
* **Choreography Timestamp**: `0.15s` (150ms delay)
* **Target Elements**: `.dm-hero-word`

#### A. Component State
The badge is now static. The headline words (`.dm-hero-word`) stagger up from `y: 20px` to `y: 0px` and fade in from `opacity: 0` to `opacity: 1` sequentially. Wrapping is prevented by wrapping the first row ("Your next client") in a `nowrap` span, and styling the second row ("is already out there.") inline, where the keyword "already" is colored amber.

#### B. DOM & Style Modifications
* `.dm-hero-word` elements inside the `h1` container undergo staggered transitions:
  * **From**: `transform: translateY(20px)`, `opacity: 0`
  * **To**: `transform: translateY(0px)`, `opacity: 1`
  * **GSAP Options**: `stagger: 0.08` (80ms spacing between the start of each word's animation), duration: `0.6s`, ease: `power2.out`.
  * **Word Order**:
    1. "Your" (0.150s)
    2. "next" (0.230s)
    3. "client" (0.310s)
    4. "is" (0.390s)
    5. "already" (0.470s - amber text: `#F59E0B`)
    6. "out" (0.550s)
    7. "there." (0.630s)

#### C. Visual Layout & Movement Vector Diagram
```text
+--------------------------------------------------------------+
| [Logo]                      Header                           |
|                                                              |
|                        ✨ Powered by AI                      |
|                                                              |
|          Your      next      client      is      already...  |
|           ^         ^          ^          ^         ^        |
|           │         │          │          │         │        |
|           └─────────┴──────────┴──────────┴─────────┘        |
|                    Staggered Reveal Vectors (y: 20 -> 0)     |
|                                                              |
|                                                              |
|                                                              |
|                                                              |
+--------------------------------------------------------------+
```

---

### Phase 3: Divider & Descriptor Fade (0.5s - 0.7s)
* **Choreography Timestamps**: `0.5s` (divider) and `0.7s` (descriptor/features)
* **Target Elements**: `subheadlineRef` (repurposed for divider), `.dm-hero-descriptor`

#### A. Component State
The headline words complete their stagger. The Elegant Divider container slides up from `y: 20px` and fades in at `0.5s`. Shortly after at `0.7s`, the main descriptor paragraph and the bottom features row slide up slightly from `y: 10px` and fade in.

#### B. DOM & Style Modifications
* `subheadlineRef` (Elegant Divider parent container) style transitions:
  * **From**: `transform: translateY(20px)`, `opacity: 0`
  * **To**: `transform: translateY(0px)`, `opacity: 1` (duration: `0.6s`, ease: `power2.out`, start: `0.5s`)
* `.dm-hero-descriptor` (both the descriptor `<p>` and the features wrapper `<div>`) style transitions:
  * **From**: `transform: translateY(10px)`, `opacity: 0`
  * **To**: `transform: translateY(0px)`, `opacity: 1` (duration: `0.6s`, ease: `power2.out`, start: `0.7s`)

#### C. Visual Layout & Movement Vector Diagram
```text
+--------------------------------------------------------------+
| [Logo]                      Header                           |
|                                                              |
|                        ✨ Powered by AI                      |
|                                                              |
|             Your next client is already out there.           |
|                                                              |
|          ───────>  [Rotated Diamond (45deg)]  <───────       |
|                       Slide Up (y: 20 -> 0)                  |
|                                 ▲                            |
|                                                              |
|             AI-powered lead discovery, qualification...      |
|                       Slide Up (y: 10 -> 0)                  |
|                                 ▲                            |
|                                                              |
+--------------------------------------------------------------+
```

---

### Phase 4: CTA and Features Reveal (0.9s)
* **Choreography Timestamps**: `0.9s` (CTAs) and `1.1s` (Scroll Indicator)
* **Target Elements**: `ctaRef`, `scrollIndicatorRef`

#### A. Component State
The layout completes its textual content animation. At `0.9s`, the CTA button container (`ctaRef`) fades in and slides up from `y: 15px`. Finally, at `1.1s`, the bottom scroll indicator (`scrollIndicatorRef`) fades in vertically, drawing the user's eye to scroll.

#### B. DOM & Style Modifications
* `ctaRef` style transitions:
  * **From**: `transform: translateY(15px)`, `opacity: 0`
  * **To**: `transform: translateY(0px)`, `opacity: 1` (duration: `0.6s`, ease: `power2.out`, start: `0.9s`)
* `scrollIndicatorRef` style transitions:
  * **From**: `opacity: 0`
  * **To**: `opacity: 1` (duration: `0.6s`, ease: `power2.out`, start: `1.1s`)
* **Scroll Dot Animation**: The internal scroll dot runs an infinite keyframe loop (`dm-scroll-dot-loop`) shifting its offset and fading out over `3s`.

#### C. Visual Layout & Movement Vector Diagram
```text
+--------------------------------------------------------------+
| [Logo]                      Header                           |
|                                                              |
|                        ✨ Powered by AI                      |
|                                                              |
|             Your next client is already out there.           |
|                         ─────── ◆ ───────                    |
|             AI-powered lead discovery, qualification...      |
|                                                              |
|                    [Book a Demo]   [See How It Works]        |
|                          ^                  ^                |
|                          └────────┬─────────┘                |
|                      Slide Up Vector (y: 15 -> 0)            |
|                                                              |
|                  Find Clients   Qualify   Voice outreach     |
|                                                              |
|                             SCROLL                           |
|                            (Fade In)                         |
+--------------------------------------------------------------+
```

---

### Phase 5: Scroll Interactions (Indicator Fade & Shape Parallax)
* **Scroll Range**: First `100px` of scroll (indicator fade) and whole page scroll (parallax)
* **Target Elements**: `scrollIndicatorRef`, `shapesRef`

#### A. Component State
When the user begins scrolling:
1. The **Scroll Indicator** fades out immediately, becoming completely invisible once scroll reaches 33.3px.
2. The **Ambient Parallax Shapes** (Layer 2) translate vertically, moving upwards as the user scrolls down to establish a strong parallax separation effect.

#### B. DOM & Style Modifications
* `scrollIndicatorRef` is bound to a ScrollTrigger tracking window scroll:
  * **Trigger**: `#hero` (start: `'top top'`, end: `'+=100'`)
  * **Style Update**: `opacity` is updated dynamically on update ticks: `opacity = 1 - progress * 3` (reaches `0` when progress = `0.33`).
* `shapesRef` is bound to a ScrollTrigger (for screen widths >= 768px):
  * **Trigger**: `#hero` (start: `'top top'`, end: `'bottom top'`)
  * **GSAP Animation**: `yPercent: -20` (translates container upwards by 20% of its size, creating a trailing parallax speed).
  * **Ease**: `none`, scrubbed directly to the scrollbar (`scrub: true`).

#### C. Visual Layout & Movement Vector Diagram
```text
+--------------------------------------------------------------+
| [Logo]                      Header                           |
|                                                              |
|   [Shape 1]                                                  |
|     ▲ (Parallax Translation)                                 |
|     │                                                        |
|             Your next client is already out there.           |
|                                                              |
|             AI-powered lead discovery, qualification...      |
|                                                              |
|                    [Book a Demo]   [See How It Works]        |
|                                                                          |
|                                                        [Shape 2] |
|                                                            ▲     |
|                                                            │     |
|                      (Scroll Indicator Faded Out)            |
+--------------------------------------------------------------+
```

---

## 4. Reduced Motion Support

For users who have enabled "Reduce Motion" in their operating system preferences (`prefers-reduced-motion: reduce`), the WebGL heavy updates, transitions, and GSAP timelines are completely bypassed to ensure accessibility and prevent visual discomfort.

### JavaScript Overrides (`HeroScene.tsx`)

On mount, `window.matchMedia('(prefers-reduced-motion: reduce)').matches` is queried. If active:
1. The main entrance timeline is **not compiled**.
2. **Instant Visibility**: All layout layers are initialized immediately to `opacity: 1`, `y: 0`, and `scale: 1`.
3. GSAP transforms are cleared using `clearProps: 'all'` for:
   * `.dm-hero-badge`
   * `.dm-hero-descriptor`
   * `.dm-landing header`
   * `.dm-hero-word` elements inside the headline
   * `subheadlineRef` (Divider)
   * `ctaRef` (CTA buttons)
   * `scrollIndicatorRef` (Scroll indicator is kept visible at a static `opacity: 1`).

### WebGL Shader Optimizations (`RadarShader.tsx`)

If `prefers-reduced-motion: reduce` is active:
1. The WebGL context skips compiling the `requestAnimationFrame` loop.
2. Uniforms are set to static values on context compilation:
   * `u_time` = `0.0`
   * `u_resolution` = `[canvas.width, canvas.height]`
   * `u_mouse` = `[0.5, 0.5]`
   * `u_scroll` = `0.0`
   * `u_opacity` = `1.0`
3. A single frame is drawn using `gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)` and the execution loop terminates.
4. No event listeners (`mousemove`, `scroll`) are attached to the window.

### CSS Global Overrides (`landing.css`)

```css
@media (prefers-reduced-motion: reduce) {
  .dm-landing *,
  .dm-landing *::before,
  .dm-landing *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }

  .dm-custom-cursor {
    display: none !important;
  }

  .dm-cursor-none .dm-landing,
  .dm-cursor-none .dm-landing * {
    cursor: auto !important;
  }
}
```

---

## 5. Interactive States (Button Hovers)

The primary and secondary CTA buttons feature responsive, high-performance styling transitions on hover:

### 1. Primary Button ("Book a Demo →")
* **HTML Element**: `<a href="#book-demo">`
* **Default Styles**:
  * Background: `#F59E0B` (Amber Accent)
  * Text Color: `#1A1610` (Dark Sand)
  * Border Radius: `8px`
  * Padding: `14px 32px`
  * Font Weight: `700`
  * Transition: `all 0.3s ease`
* **Hover Interaction (`onMouseEnter`)**:
  * Scale: Scales up by 3% (`transform: scale(1.03)`).
  * Glow Effect: Displays a strong amber shadow box glow `0 0 30px rgba(245,158,11,0.5)`.
* **Out Interaction (`onMouseLeave`)**:
  * Resets to `transform: scale(1)` and `boxShadow: none`.

### 2. Secondary Button ("See How It Works")
* **HTML Element**: `<a href="#how-it-works">`
* **Default Styles**:
  * Background: `transparent`
  * Border: `1px solid rgba(255,255,255,0.25)`
  * Text Color: `#ffffff`
  * Border Radius: `8px`
  * Padding: `14px 32px`
  * Font Weight: `600`
  * Transition: `all 0.3s ease`
* **Hover Interaction (`onMouseEnter`)**:
  * Background Color: Fades in a subtle white tint overlay (`rgba(255,255,255,0.06)`).
* **Out Interaction (`onMouseLeave`)**:
  * Resets background to `transparent`.

---

## 6. QA Checklist & Verification

Engineers and QA teams must verify the following checklist items to ensure implementation correctness:

- [ ] **Entrance Timing Sequence**: Refresh the page. Confirm the entrance hierarchy follows the timeline: Nav slide -> Shader/Badge reveal -> Word staggers -> Divider slide -> Descriptor slide -> CTAs fade -> Scroll indicator reveal.
- [ ] **Headline Layout Wraps**: Verify the headline does not wrap unpredictably on mobile. Row 1 ("Your next client") must stay on a single line, and Row 2 ("is already out there.") must stay on the second line.
- [ ] **Responsive Buttons**: Scale down window width to `< 768px`. Verify both CTA buttons adapt to full width (`width: 100%`) through the `.dm-full-width-mobile` CSS class helper.
- [ ] **Custom Cursor Modes**: Hover over links and buttons. Check that the custom crosshair and reticle follow cursor movements and transition smoothly into `.dm-cursor-state-link` and `.dm-cursor-state-button` (LOCK text) configurations.
- [ ] **Scroll Fade Threshold**: Verify that scrolling down by 34px completely fades out the scroll indicator to `opacity: 0`.
- [ ] **Ambient Shapes Parallax**: Scroll down on desktop width (>= 768px). Check that the background geometric shapes translate upwards by `-20%` relative to scroll speed.
- [ ] **Reduced Motion Behavior**: Turn on "Reduce Motion" in system settings. Reload page and check that all elements appear immediately and statically without animation, and the canvas remains static with no active rendering loop.
- [ ] **DPR Capping Performance**: Confirm that device pixel ratio caps are applied inside the `ResizeObserver` handler of the canvas (capped at `0.5x` for mobile, `1.5x` for tablet, and `2.0x` for desktop) to maintain a stable 60/120fps on mobile GPUs.

---

> [!NOTE]
> All styling matches the Desert Mirage design tokens defined in [landing.css](file:///d:/clienthunter-pro/frontend/src/app/(marketing)/landing.css). The font weight configurations, line-height constraints, and color selections are linked directly to standard variables.

> [!IMPORTANT]
> The floating particles and geometric shapes container use `pointer-events: none` and `overflow: hidden` to prevent click interception with interactive text and button targets. Ensure these styles are maintained across layouts.
