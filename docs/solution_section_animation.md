# Solution Section Animation Specification: SolutionScene.tsx & RadarShader.tsx

This document serves as the single source of truth for engineering and design teams to understand, verify, and maintain the interactive, WebGL-driven, and scroll-linked animation sequence implemented in the Solution section ("Meet ClientHunter Pro").

Relevant components:
* [SolutionScene.tsx](file:///d:/clienthunter-pro/frontend/src/app/(marketing)/components/SolutionScene.tsx)
* [RadarShader.tsx](file:///d:/clienthunter-pro/frontend/src/app/(marketing)/components/RadarShader.tsx)

---

## 1. Timeline & Layout Architecture

The Solution section incorporates scroll-triggered entrance reveals, desktop-only scroll-linked parallax offsets, and a real-time WebGL2 background shader representing a dynamic lead radar.

### ScrollTrigger Configuration

The scroll-driven experience uses standard entrance thresholds and scroll-linked parallax bindings:

| Element / Action | GSAP Target | Trigger Element | Start Threshold | Animation Properties | Easing & Duration |
|:---|:---|:---|:---|:---|:---|
| **Section Heading Reveal** | `headingRef` | `headingRef` | `top 85%` of viewport | `y: 50 -> 0`<br>`opacity: 0 -> 1` | `power3.out`, `0.8s` duration |
| **Feature Cards Staggered Reveal** | `.dm-feature-card-[i]` | `.dm-feature-card-[i]` | `top 88%` of viewport | `y: 60 -> 0`<br>`opacity: 0 -> 1`<br>`scale: 0.95 -> 1`<br>Stagger delay: `i * 0.15s` | `power3.out`, `0.7s` duration |
| **Feature Cards Scroll Parallax** | `.dm-feature-card-[i]` | `sectionRef` (`#features`) | `top bottom` to `bottom top` | `yPercent: (1 - scrollSpeed) * -50`<br>*(Desktop Only, `>=768px`)* | Linked directly to scroll bar (`scrub: true`) |

### Scroll Parallax Speed Multipliers

The scroll parallax effect is computed using individual multipliers configured in the feature definitions. This creates an organic depth effect (staggered speed of ascension) as the user scrolls past the section on desktop screens.

| Feature Card Index | Scroll Speed Multiplier | Target `yPercent` Offset at Scroll End |
|:---:|:---:|:---|
| **Card 0** (Radar) | `1.0x` | `(1.0 - 1.0) * -50` = **`0%`** (No vertical parallax translation) |
| **Card 1** (Voice) | `0.95x` | `(1.0 - 0.95) * -50` = **`-2.5%`** (Translates slightly upwards) |
| **Card 2** (Pipeline) | `0.9x` | `(1.0 - 0.90) * -50` = **`-5.0%`** (Translates moderately upwards) |

---

## 2. Performance Optimizations

To deliver consistent 60/120fps rendering on modern high-refresh displays while handling full-screen WebGL2 canvas draws and mouse interaction handlers, the following optimizations are implemented in [SolutionScene.tsx](file:///d:/clienthunter-pro/frontend/src/app/(marketing)/components/SolutionScene.tsx) and [RadarShader.tsx](file:///d:/clienthunter-pro/frontend/src/app/(marketing)/components/RadarShader.tsx):

* **Tiered Device Pixel Ratio (DPR) Capping**:
  To prevent GPU fill-rate bottlenecks on high-resolution screens (especially mobile and tablet GPUs), canvas dimensions are scaled dynamically using a tiered DPR mapping:
  * **Mobile (`< 768px`)**: Capped at `devicePixelRatio * 0.5` (sacrifices pixel-level resolution to prioritize rendering fluidity).
  * **Tablet (`>= 768px` and `< 1024px`)**: Capped at a maximum of `1.5`.
  * **Desktop (`>= 1024px`)**: Capped at a maximum of `2.0`.
* **Active Visibility Control (rAF Pausing)**:
  An event listener monitors `document.hidden` via the Page Visibility API.
  * When the page is backgrounded or tab-switched, the WebGL rendering loop (`requestAnimationFrame`) is immediately canceled.
  * When the tab becomes active, the loop is resumed. This eliminates unnecessary CPU/GPU overhead when the scene is invisible.
* **Dynamic `will-change` Lifecycle Management**:
  To prevent browser composite layers from leaking GPU memory:
  * During GSAP transition triggers, the style property `willChange` is set to `transform, opacity` in the `onStart` callback.
  * Upon animation completion (`onComplete`), the style is reset to `auto`, allowing the browser to release the allocated layers.
* **Intersection and Event Listener Cleanup**:
  The ResizeObserver and event listeners (`mousemove`, `scroll`, `visibilitychange`) are cleanly disconnected in the React hook cleanup lifecycle. All running GL program pointers, shader resources (vertex and fragment), and active timeouts are deleted to prevent memory leaks during client-side page routing.
* **Pointer Guard (Tilt Guard)**:
  The resource-intensive 3D mouse tilt listener and cursor tracking calculations are completely disabled on touch devices using the CSS Media Query check `window.matchMedia('(pointer: fine)').matches`.

---

## 3. Step-by-Step Animation Phases

### Phase 1: Initial Reveal & WebGL Canvas Initialization
* **Scroll Position**: Entrance to `#features`
* **Trigger Status**: WebGL canvas mounts and initializes

#### A. Component State
The WebGL2 canvas renders in the background behind the glassmorphic card boundaries. The rotating radar sweep beam begins sweep iterations from angle `0` (radians). The static SVG overlay (concentric rings, degree ticks, corner brackets) renders at low opacity to establish the high-tech heads-up display (HUD) styling.

#### B. WebGL Uniform Values
* `u_time`: Progresses linearly at `elapsed_seconds`
* `u_resolution`: Set based on canvas width/height multiplied by the capped DPR
* `u_mouse`: Initialized at center `(0.5, 0.5)`
* `u_scroll`: Progresses between `0.0` and `1.0` depending on global page scroll
* `u_opacity`: `1.0`

#### C. DOM & Style Modifications
* Canvas `opacity` is initialized to `1.0`.
* SVG overlay elements render: concentric circles at radii `180px` (`opacity: 0.15`), `320px` (`opacity: 0.1`), `420px` (`opacity: 0.08`), and `460px` dashed (`opacity: 0.06`).
* Corner brackets render in amber color (`opacity: 0.25`).
* Degree annotations render at angles `30°`, `60°`, `90°`, `120°`, and `240°` (`opacity: 0.3`).

#### D. ASCII Diagram
```text
+--------------------------------------------------------------+
| 03 / 07                                                      |
| L                                                          ⅃ |
|                              |                               |
|                          - - + - -                           |
|                        /     |     \                         |
|                       /      |      \                        |
|                      |   _ _ + _ _   |                       |
|                      |  /    |    \  |                       |
|                      | |     *---\ | |  (Sweep Beam          |
|  - - - - - - - - - - - - - - *====\ - - - - - - - - - - - -  |
|                      | |     |     | |   Amber->Coral Glow)  |
|                      |  \ _ _| _ _/  |                       |
|                      |       |       |                       |
|                       \      |      /                        |
|                        \     |     /                         |
|                          - - + - -                           |
|                              |                               |
| ⅂                                                          L |
+--------------------------------------------------------------+
```

---

### Phase 2: Heading & Card Entrance Staggers
* **Scroll Threshold**: `85%` (Heading) ──> `88%` (Feature Cards)
* **Animation Target**: `headingRef` and `.dm-feature-card-[0..2]`

#### A. Component State
As the user scrolls down, the heading and feature cards are sequentially revealed. The heading animates first, followed by a staggered entrance of the three glassmorphic feature cards. WebGL radar sweep beam continues background rotation at `0.8 rad/sec`.

#### B. WebGL Uniform Values
* `u_time`: Progresses linearly
* `u_mouse`: Tracks mouse positions (if pointer is active)
* `u_scroll`: Standard scroll calculation mapping

#### C. DOM & Style Modifications
* **Heading**: Translates from `y: 50` to `y: 0`, fading from `opacity: 0` to `opacity: 1`. Accent text uses primary gradient mask: `--dm-gradient-primary`.
* **Feature Cards**:
  * **Card 0 (Radar)**: Animates from `y: 60`, `scale: 0.95`, `opacity: 0` to final state. Starts at trigger + `0.0s`.
  * **Card 1 (Voice)**: Animates with delay. Starts at trigger + `0.15s`.
  * **Card 2 (Pipeline)**: Animates with delay. Starts at trigger + `0.30s`.
* Each card icon's CSS keyframes trigger:
  * Radar Line: Rotates at `4s` linear infinite.
  * Voice Bars: Scales vertically (`scaleY(0.3 -> 1.0)`) with staggered delays.
  * Pipeline Dot: Translates horizontally along SVG path via `<animateMotion>`.

#### D. ASCII Diagram
```text
+--------------------------------------------------------------+
| 03 / 07                                                      |
|                                                              |
|                         THE SOLUTION                         |
|                  Meet [ ClientHunter Pro ]           (Heading)
|                                                              |
|  +--------------+     +--------------+     +--------------+  |
|  | (Radar Icon) |     | (Voice Icon) |     |              |  |
|  | Find clients |     | An AI agent  |     |              |  |
|  | in any city, |     | that speaks  |     | (Entering...) |  |
|  | any niche.   |     | for you.     |     |              |  |
|  +--------------+     +--------------+     +--------------+  |
|     [Card 0]              [Card 1]             [Card 2]      |
|    (Fully In)           (Fading In)          (Opacity: 0)    |
+--------------------------------------------------------------+
```

---

### Phase 3: Interactive 3D Card Hover & Tilt
* **Trigger Event**: Cursor hover (`pointer: fine` devices only)
* **Animation Target**: Targeted `.dm-feature-card-[0..2]` boundary

#### A. Component State
When the user hovers over a feature card, the card tilts to reflect cursor proximity. A radial light glow tracks the mouse position inside the glassmorphic card container. On cursor exit, the card bounces back to flat alignment.

#### B. WebGL Uniform Values
* Active sweep continues in background.
* `u_mouse` tracks cursor coordinates across the full canvas area.

#### C. DOM & Style Modifications
* Hovered Card `perspective(1000px)` executes:
  * `rotateY`: Maps horizontal offset `(clientX - card.left) / width - 0.5` multiplied by `8` (range `-4°` to `+4°`).
  * `rotateX`: Maps vertical offset `(clientY - card.top) / height - 0.5` multiplied by `-8` (range `-4°` to `+4°`).
  * Rotation Tween duration is `0.3s` using `power2.out` easing.
* **Glow Div**: Moves dynamically (`left`, `top` matches relative cursor coordinates). Glow opacity transitions from `0` to `1` using `radial-gradient(circle, rgba(255, 229, 102, 0.12), transparent 70%)`.
* **Mouse Leave**: Rotates back to `rotateY: 0`, `rotateX: 0` using `elastic.out(1, 0.5)` over `0.5s`. Glow div fades back to `opacity: 0`.

#### D. ASCII Diagram
```text
+--------------------------------------------------------------+
| 03 / 07                                                      |
|                                                              |
|                     ( Hovered Card 3D Tilt )                 |
|                                                              |
|                    /¯¯¯¯¯¯¯¯¯¯¯¯¯¯¯¯¯¯¯¯\                    |
|                   /   (Radar Icon)       \                   |
|                  /     Find clients in    \  <- rotateY /    |
|                 /      any city, niche     \    rotateX tilt |
|                /                            \                |
|               |       *  (Cursor Glow:       |               |
|                \          #FFE566 @ 12%)    /                |
|                 \                          /                 |
|                  \                        /                  |
|                   \                      /                   |
|                    \____________________/                    |
|                                                              |
+--------------------------------------------------------------+
```

---

### Phase 4: Scroll Parallax Drift
* **Scroll Threshold**: Active section scrolling on desktop screen (`>= 768px`)
* **Animation Target**: `.dm-feature-card-[0..2]` positions

#### A. Component State
As the user scrolls through the features section, the cards ascend at different speeds. The offset is scroll-linked (`scrub: true`) based on speed multipliers, causing Card 2 (Pipeline) to drift faster than Card 1 (Voice), which in turn drifts faster than Card 0 (Radar).

#### B. WebGL Uniform Values
* `u_scroll`: Normalized progress (0.0 to 1.0) based on page-scroll bounds.
* `u_time`: Incrementing.

#### C. DOM & Style Modifications
* GSAP ScrollTrigger updates translate positions dynamically:
  * **Card 0**: `yPercent` remains at `0`.
  * **Card 1**: `yPercent` translates towards `-2.5%` as scroll approaches bottom.
  * **Card 2**: `yPercent` translates towards `-5.0%` as scroll approaches bottom.

#### D. ASCII Diagram
```text
+--------------------------------------------------------------+
| 03 / 07                                                      |
|                                                              |
|        [Scroll Direction: Down v]                            |
|                                                              |
|                                            +--------------+  |
|                                            | (Pipeline)   |  |
|                       +--------------+     | Tracked      |  |
|                       | (Voice Icon) |     | end-to-end   |  |
|  +--------------+     | Speaks       |     +--------------+  |
|  | (Radar Icon) |     | for you.     |      (Card 2: -5% y)  |
|  | Find clients |     +--------------+                       |
|  | in any city, |      (Card 1: -2.5% y)                     |
|  | any niche.   |                                            |
|  +--------------+                                            |
|   (Card 0: 0% y)                                             |
+--------------------------------------------------------------+
```

---

### Phase 5: Dynamic HUD Callout Detections
* **Trigger Event**: Radar sweep beam angle passes a lead dot coordinate
* **Animation Target**: SVG dynamic HUD elements

#### A. Component State
The WebGL shader computes 80 deterministic dot coordinates using a pseudo-random hash (`hash2`). As the radar sweep beam rotating at `0.8 rad/sec` intersects a dot, the dot lights up. Concurrently, the JavaScript loop detects this collision and triggers an SVG callout box display containing dynamic status text (e.g., "LEAD SIGNAL DETECTED"). The callouts automatically fade out after `4.5s`.

#### B. WebGL Uniform Values
* Sweep angle computed in React loop: `(elapsed * 0.8) % (2 * PI)`.
* Fragment shader draws deterministic dots. Discovered dots persist and slowly fade. Pulse effect uses `0.7 + 0.3 * sin(u_time * 2.0 + phase)`.

#### C. DOM & Style Modifications
* When a coordinate collision occurs (subject to a `2.0s` spawn cooldown and a max limit of `2` simultaneous active labels):
  * A new `ActiveLabel` is pushed to state.
  * SVG renders a glowing center circle (`cx, cy`, radius `3.5`) and an expanding ring (`class="dm-radar-ring-active"`).
  * A connection polyline is drawn from the dot to the callout boundary (`linePath`).
  * A glassmorphic bounding box is drawn at `boxX, boxY` containing text (`strokeOpacity: 0.4`, `fillOpacity: 0.08` in amber).
  * After `4.5s`, the active label is filtered out, fading from view.

#### D. ASCII Diagram
```text
+--------------------------------------------------------------+
| 03 / 07                                                      |
|                     [ LEAD SIGNAL DETECTED ]                 |
|                     | (Glassmorphic Box)                     |
|                     +---------------+                        |
|                                     |                        |
|                                     +----o (Detected Dot)    |
|                                   / \    | (Concentric Ring) |
|                                  /   \   v                   |
|                                 |  o  |                      |
|                                  \   /                       |
|                                   \ /                        |
|                                                              |
|                                      o (Inactive Dot)        |
|                                                              |
|                                         +--- [ QUALIFIED ]   |
|                                         |                    |
|                        o--------------- +                    |
|                (Active Sweep Beam)                           |
+--------------------------------------------------------------+
```

---

## 4. Reduced Motion Support

When the browser or operating system preference `prefers-reduced-motion: reduce` is active, the interactive features bypass all moving timelines and transition components into static, highly-readable layouts.

### Styling & Script Overrides

1. **Bypass ScrollTriggers**:
   * The GSAP timeline reveals are bypassed. Heading container is set immediately to `opacity: 1` and `y: 0`.
   * Stagger reveals on feature cards are disabled. All cards display immediately at `opacity: 1`, `scale: 1`, and `y: 0`.
2. **Parallax Removal**:
   * The desktop-only vertical translation scroll-triggers (`yPercent`) are completely skipped. Cards remain at their default flex-grid positions.
3. **Shader Animation Disabling**:
   * The canvas WebGL render loop is canceled. `requestAnimationFrame` is not scheduled.
   * `u_time` is locked to `0.0`.
   * A single static backdrop frame is rendered on canvas initialization, preventing CPU/GPU overhead while displaying the initial static design system layout.
4. **SVG HUD Overrides**:
   * Sweep angle calculation and dynamic target collision checks are disabled. No new callout labels are added to state.

---

## 5. QA Checklist & Verification

Engineers and QA verification teams must ensure compliance with the following operational validation tests:

- [ ] **Scroll Reveal Continuity**: Scroll down and up across the Section threshold. Ensure that heading and cards transition smoothly without flashes, clipping, or visual pops.
- [ ] **Stagger Timing Accuracy**: Verify that the stagger duration between Card 0, 1, and 2 matches the `0.15s` delay spec, and reveals complete over exactly `0.7s` per card.
- [ ] **3D Tilt Alignment**: On a desktop device with cursor hover (`pointer: fine`), verify that tilting matches cursor coordinate tracking (max `8` degrees rotateY/rotateX). Verify that tilt immediately deactivates and returns cards to `0` rotation using elastic easing when the cursor exits.
- [ ] **Mobile Touch Safety**: On touch interfaces, verify that the 3D tilt handlers are completely blocked (no card rotation should occur on swipe or touch-scroll).
- [ ] **Megapixel DPR Capping**: Profile the canvas using developer tools on high-DPR screens (e.g. Retina displays). Confirm that mobile devices render at `0.5x` DPR and desktop limits layout dimensions to `2.0x` DPR.
- [ ] **Tab Visibility Idle**: Open a new browser tab. Verify (using performance profilers) that the canvas CPU utilization falls to `0%` and `requestAnimationFrame` stops executing.
- [ ] **Callout Lifecycle Integrity**: Verify that dynamic HUD callouts draw their corresponding paths, display their text for exactly `4.5s`, and clean up from memory and state immediately upon dismissal.
- [ ] **Reduced Motion Clean State**: Enable "Reduce Motion" in OS settings. Reload page and verify that all cards are rendered statically, the background is static, and no javascript timelines run.

---

## 6. Visual & Styling Specifications

### CSS Variables Linked to Tokens

The styling tokens defined in [landing.css](file:///d:/clienthunter-pro/frontend/src/app/(marketing)/landing.css) govern the layout colors, typography, and visual assets of the Solution Scene:

| Token / CSS Property | Design Value | CSS Variable Reference | Usage in Scene |
|:---|:---|:---|:---|
| **Background Dark Olive** | `#12130C` (fallback) / `oklch(0.07 0.074 0.047)` | `--dm-bg` | Full section backing color |
| **Accent Amber** | `#FFE566` (Primary Zesty Lemon) | `--dm-accent-amber` | Sweep beam start color, dot glow highlights, HUD borders |
| **Accent Coral** | `#D6D58B` (Secondary Soft Sage) | `--dm-accent-coral` | Sweep beam trail color, voice waveform rects |
| **Accent Sage** | `#B3B347` (Tertiary Dark Mustard) | `--dm-accent-sage` | Sub-heading text, pipelines elements |
| **Cream Text** | `#FAF8E5` (Bright pale lemon-cream) | `--dm-text-primary` | Main headlines, primary card typography |
| **Body Text** | `#E6E5D3` (Soft light olive-gray) | `--dm-text-body` | Card description paragraphs |
| **Display Font** | `Syne` | `--dm-font-display` | Used for heading h2 and card h3 display names |
| **Body Font** | `Karla` | `--dm-font-body` | Used for card body paragraphs and descriptions |

### WebGL Uniform State Mapping

The uniform values remain bound to the canvas render loop execution parameters:

| Uniform Name | GL Type | Mapping Origin | Intended Visual Output |
|:---|:---|:---|:---|
| `u_time` | `float` | `elapsed_seconds` | Drives radar sweep rotation (`0.8` rad/sec) and grain noise frequency |
| `u_resolution` | `vec2` | `canvas.width, canvas.height` | Scales aspect ratios of grid rings, coordinates, and dot spacing |
| `u_mouse` | `vec2` | Normalized cursor `x, y` | Enhances beam intensity and dots glow within cursor proximity range |
| `u_scroll` | `float` | Normalized scroll position | Feeds scroll height coordinates into parallax translation tweens |
| `u_opacity` | `float` | Solid alpha channel value | Set at `1.0` to overlay additive blends cleanly on dark olive backgrounds |

---

> [!IMPORTANT]
> Because the WebGL Canvas uses additive blending, any modifications to color variables in `landing.css` must maintain deep dark background values to avoid color washouts.

> [!NOTE]
> The ResizeObserver throttles canvas size updates. If you undergo rapid layout adjustments or manual window resizing, wait for the observer callback to recalculate active bounding boxes.
