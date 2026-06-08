# Feast-or-Famine Animation Specification: ProblemScene.tsx

This document serves as the single source of truth for engineering and design teams to understand, verify, and maintain the scroll-driven, cinematic "Feast-or-Famine" animation sequence implemented in [ProblemScene.tsx](file:///d:/clienthunter-pro/frontend/src/app/(marketing)/components/ProblemScene.tsx).

---

## 1. Timeline Architecture

The scroll-driven experience pins the user's viewport over a scroll distance equal to 600% of the viewport height (`+=600%`). The animation speed is directly bound to the user's scrollbar.

### ScrollTrigger Configuration
* **Trigger Element**: `sectionRef` (`#problem`)
* **Pin**: `pin: true` (keeps the section centered and fixed in the viewport)
* **Start**: `'top top'` (pins when the top of the section reaches the top of the viewport)
* **End**: `'+=600%'` (stays pinned for 6 viewports of scroll)
* **Scrub**: `0.6` (synchronizes animations with the scroll position; the value `0.6` introduces a minor inertia smoothing factor to damp scroll jitter and limit shader calculation frequency)
* **Anticipate Pin**: `1` (pre-calculates layout pinning to avoid visual jumps on initialization)

### Scroll Progress to Timeline Units Mapping
The Master GSAP timeline is defined with a total duration of **6.0 units**, meaning 1.0 unit of timeline duration corresponds exactly to 100% of viewport scroll distance.

| Scroll Progress (%) | Timeline Unit (Marker) | Phase | Primary Action |
|---------------------|-----------------------|-------|----------------|
| **0.0% – 5.0%**     | 0.0 – 0.3             | **Phase 1** | Background fades in from black. |
| **5.0% – 35.0%**    | 0.3 – 2.1             | **Phase 2** | Waveform draws + month labels appear + motivation bar fills. |
| **10.0% – 35.0%**   | 0.6 – 2.1 (overlap)   | **Phase 2b**| Emotional label fades in, pulses, changes text, and exits. |
| **35.0% – 45.0%**   | 2.1 – 2.7             | **Phase 3** | Waveform blurs (first blur); labels & motivation bar fade out. |
| **45.0% – 65.0%**   | 2.7 – 3.9             | **Phase 4** | 4 supporting copy lines reveal in center one-by-one. |
| **65.0% – 71.7%**   | 3.9 – 4.3             | **Phase 5** | Copy lines slide left and scale down. |
| **71.7% – 80.0%**   | 4.3 – 4.8             | **Phase 6** | Waveform blurs completely + copy group scales to 0 and exits. |
| **80.0% – 100.0%**  | 4.8 – 6.0             | **Phase 7** | Climax text rises from bottom + bottom corner lights glow. |

---

## 2. Performance Optimizations

To maintain a consistent 60/120fps on target displays and avoid layout thrashing during scrubbing, the following design architectures are implemented in [ProblemScene.tsx](file:///d:/clienthunter-pro/frontend/src/app/(marketing)/components/ProblemScene.tsx) and [FeastFamineShader.tsx](file:///d:/clienthunter-pro/frontend/src/app/(marketing)/components/FeastFamineShader.tsx):

* **Cached Viewport Heights**:
  We cache `window.innerHeight` once when the component mounts. Reading `window.innerHeight` inside GSAP tick updates forces layout recalculations (thrashing). Instead, the cached value is referenced during timeline compilation.
* **Translate-Only Transformations (`will-change` optimized)**:
  Position transformations avoid layout properties (`left`, `top`, `margin`). 
  * Phase 5 uses `x: '-42vw'` and `xPercent: 0` to slide the copy group.
  * Phase 7 uses `y` translation to rise the climax group.
  * Interactive components are scoped under a custom CSS helper `.dm-will-animate` (declaring `will-change: transform, opacity`) which is applied when mounted and cleared on unmount to prevent GPU memory leaks.
* **ScrollTrigger Deactivation via IntersectionObserver**:
  An `IntersectionObserver` monitors `#problem`. When the section is off-screen (beyond a `200px` boundary margin), `scrollTriggerInstance.disable(false)` is invoked. This decouples GSAP calculation hooks entirely when the section is not visible.
* **Shader Drawing Logic (Dirty-Flag Architecture)**:
  To prevent redrawing static frames on the GPU:
  * Render updates are skipped if the difference between current values (`progressRef`, `blurRef`, `climaxFadeRef`) and previous values is less than `0.001`.
  * `u_time` uniform updates are throttled: time is only updated when `u_blur < 0.01` and `u_progress > 0.01` (when leading edge particles are actively visible).
* **Low-Performance GPU Fallback**:
  We calculate viewport megapixels on load. If the screen has a device pixel ratio > 2 or a canvas size > 2 megapixels, the uniform `u_low_perf` is set to `1.0`. This bypasses the multi-tap fragment shader blur operations, falling back to a lightweight 1-tap drawing path to preserve mobile frame rates.
* **GSAP Looping Tween Replacing CSS Keyframes**:
  The pulsing animation of the emotional label is moved from a CSS keyframe loop to a GSAP looping tween. The tween is programmatically paused when the label is hidden to prevent background CPU cycles.

---

## 3. Step-by-Step Animation Phases

### Phase 1: Background Fade In
* **GSAP Timeline Unit**: `0.0` ──> `0.3`
* **Scroll Range**: `0.0%` ──> `5.0%`

#### A. Component State
The section transition initializes from a black void. The background overlay fades in to the dark sand canvas color, establishing the scene boundary. WebGL rendering starts but remains transparent because `u_progress` is initialized at `0.0`.

#### B. WebGL Uniform Values
* `u_progress`: `0.0`
* `u_blur`: `0.0`
* `u_climax_fade`: `0.0`
* **Particle State**: Inactive.

#### C. DOM & Style Modifications
* `#problem` background transitions from solid black to `--dm-bg` (represented as `oklch(0.15 0.02 65)` / `#1A1610` fallback).
* Background overlay (`bgOverlayRef`) opacity transitions from `0` to `1`.
* Scene Indicator `02 / 07` is visible at `opacity: 0.5`.

#### D. ASCII Diagram
```text
+--------------------------------------------------------------+
| 02 / 07                                                      |
|                                                              |
|                                                              |
|                                                              |
|                                                              |
|                        ( Pure Black )                        |
|                              |                               |
|                              v                               |
|             ( Dark Sand: oklch(0.12 0.02 65) )               |
|                                                              |
|                                                              |
|                                                              |
|  MOTIVATION                                                  |
|  [                                                        ]  |
+--------------------------------------------------------------+
```

---

### Phase 2: Waveform Draws + Month Labels + Motivation Bar
* **GSAP Timeline Unit**: `0.3` ──> `2.1`
* **Scroll Range**: `5.0%` ──> `35.0%`

#### A. Component State
The WebGL shader draws the organic waveform from left to right. Month labels fade in sequentially. The motivation bar fills dynamically, tracking the wave's progress.

#### B. WebGL Uniform Values
* `u_progress`: `0.0` ──> `1.0` (linearly mapped to timeline)
* `u_blur`: `0.0`
* `u_climax_fade`: `0.0`
* **Particle State**: Active. Orange/coral particles emit at the leading edge coordinates: `vec2(u_progress, 0.5 + getWaveY(u_progress))`.

#### C. DOM & Style Modifications
* `motivationBarRef` style transforms via `scaleX(u_progress)` from `0` to `1`.
* Month labels (`labelRefs`) fade in (`opacity: 0 -> 1`) and settle vertically (`y: -8px -> 0px` for peaks; `y: 8px -> 0px` for valleys) as the drawing tip passes their horizontal coordinate.

##### Month Label Positions:
* **Month 1** (Peak): x = `13.7%`, top = `29%`
* **Month 2** (Valley): x = `23.5%`, top = `71%`
* **Month 3** (Peak): x = `33.3%`, top = `29%`
* **Month 4** (Valley): x = `43.1%`, top = `71%`
* **Month 5** (Peak): x = `52.9%`, top = `29%`
* **Month 6** (Valley): x = `62.7%`, top = `71%`
* **Month 7** (Peak): x = `72.5%`, top = `29%`
* **Month 8** (Valley): x = `82.3%`, top = `71%`

#### D. ASCII Diagram
```text
+--------------------------------------------------------------+
| 02 / 07                                                      |
|                                                              |
|        [Month 1]              [Month 3]                      |
|           / \                    / \                         |
|          /   \                  /   \                        |
| --------*-----*----------------*-----*------------*------->  |
|                \   /                  \   /  (Drawing Tip    |
|                 \ /                    \ /   & Particles)    |
|              [Month 2]              [Month 4]                |
|                                                              |
|  MOTIVATION (Progress: 75%)                                  |
|  [=========================================               ]  |
+--------------------------------------------------------------+
```

---

### Phase 2b: Emotional State Label (Overlapping Phase 2)
* **GSAP Timeline Unit**: `0.6` ──> `2.1`
* **Scroll Range**: `10.0%` ──> `35.0%`

#### A. Component State
The emotional indicator fades in at the top-center. It updates its text content and color dynamically based on the current scroll position, reflecting the mental state of the freelancer during the timeline. It begins pulsing via a looping GSAP tween.

#### B. WebGL Uniform Values
* Identical to Phase 2. Shader continues drawing the waveform.

#### C. DOM & Style Modifications
* `emotionalLabelRef` opacity transitions from `0` to `1` (at `0.6`), pulses, and fades out to `0` (at `1.8`).
* Text and colors are dynamically updated in the DOM:

| Progress Threshold | Display Text | OKLCH Color Token | Hex Approximation |
|--------------------|--------------|-------------------|-------------------|
| **< 0.3**          | High Motivation | `oklch(0.75 0.15 75)` | `#E8A445` (Amber) |
| **0.3 – 0.55**     | Doubt Creeping In | `oklch(0.65 0.08 70)` | `#C29F78` (Dim Gold)|
| **0.55 – 0.8**     | Where Are The Clients? | `oklch(0.55 0.12 30)` | `#BD5E53` (Warm Coral)|
| **> 0.8**          | Burnout | `oklch(0.35 0.05 30)` | `#703833` (Deep Red) |

#### D. ASCII Diagram
```text
+--------------------------------------------------------------+
| 02 / 07              [ D O U B T   C R E E P I N G   I N ]   |
|                               (Amber/Coral Pulse)            |
|        [Month 1]              [Month 3]                      |
|           / \                    / \                         |
|          /   \                  /   \                        |
| --------*-----*----------------*-----*---------------------> |
|                \   /                  \   /                  |
|                 \ /                    \ /                   |
|              [Month 2]              [Month 4]                |
|                                                              |
|  MOTIVATION (Progress: 60%)                                  |
|  [=================================                       ]  |
+--------------------------------------------------------------+
```

---

### Phase 3: Waveform First Blur
* **GSAP Timeline Unit**: `2.1` ──> `2.7`
* **Scroll Range**: `35.0%` ──> `45.0%`

#### A. Component State
The sharp waveform is completely drawn. The shader now begins to blur the line into a soft, defocused backdrop glow. Month labels and the motivation bar fade out, cleaning the screen to prepare for text reveals.

#### B. WebGL Uniform Values
* `u_progress`: `1.0` (static)
* `u_blur`: `0.0` ──> `0.6` (soft blur)
* `u_climax_fade`: `0.0` (static)
* **Particle State**: Decreasing. u_blur increases above `0.01`, which stops the u_time uniform updates, freezing particle emission.

#### C. DOM & Style Modifications
* All Month labels (`labelRefs`) transition: `opacity: 1.0 -> 0.0`.
* Motivation Bar parent container transitions: `opacity: 1.0 -> 0.0`.

#### D. ASCII Diagram
```text
+--------------------------------------------------------------+
| 02 / 07                                                      |
|                                                              |
|          . . . .                . . . .                      |
|        :         :            :         :                    |
|       :           :          :           :                   |
| ......:...........:..........:...........:...............    |
|        :         :            :         :  (Defocused Wave)  |
|         :       :              :       :                     |
|          ' . . '                ' . . '                      |
|                                                              |
|  MOTIVATION (Faded Out)                                      |
|  [                                                        ]  |
+--------------------------------------------------------------+
```

---

### Phase 4: Copy Lines Enter Center One-by-One
* **GSAP Timeline Unit**: `2.7` ──> `3.9`
* **Scroll Range**: `45.0%` ──> `65.0%`

#### A. Component State
The blurred waveform acts as a background canvas. Four narrative text lines enter the screen sequentially in the center. Because of the container's width restrictions (`maxWidth: 65ch`, `width: 90%`) and large font sizes, the lines wrap naturally into distinct visual rows.

#### B. WebGL Uniform Values
* `u_progress`: `1.0`
* `u_blur`: `0.6` (static backdrop blur)
* `u_climax_fade`: `0.0`

#### C. DOM & Style Modifications
* The copy group container (`copyGroupRef`) is centered: `left: 50%`, `top: 50%`, `transform: translate(-50%, -50%)`, `text-align: center`.
* Each copy line (`copyRefs`) is revealed with a stagger:
  * **2.7**: Line 1 reveals: *"You're incredible / at what you do."* (3xl, display font)
  * **3.0**: Line 2 reveals: *"But finding clients? That's a different skill / entirely."* (xl, body font)
  * **3.3**: Line 3 reveals: *"Cold emails go unanswered. Referrals are / unpredictable."* (xl, body font)
  * **3.6**: Line 4 reveals: *"You didn't become a / freelancer to become a / salesperson."* (2xl, display font, Amber color)
* Stagger reveal animation per line: `fromTo(ref, { opacity: 0, y: 30, scale: 0.95 }, { opacity: 1, y: 0, scale: 1, duration: 0.3 })`.

#### D. ASCII Diagram
```text
+--------------------------------------------------------------+
| 02 / 07                                                      |
|                                                              |
|                     . . . [Blurred Wave] . . .               |
|                                                              |
|                      You're incredible                       |
|                       at what you do.                 (3xl)  |
|                                                              |
|              But finding clients? That's a different         |
|                        skill entirely.                (xl)   |
|                                                              |
|               Cold emails go unanswered. Referrals           |
|                       are unpredictable.              (xl)   |
|                                                              |
|                       You didn't become a                    |
|                     freelancer to become a                   |
|                          salesperson.             (2xl, Amber)
|                                                              |
|  MOTIVATION                                                  |
+--------------------------------------------------------------+
```

---

### Phase 5: Copy Lines Slide Left + Shrink
* **GSAP Timeline Unit**: `3.9` ──> `4.3`
* **Scroll Range**: `65.0%` ──> `71.7%`

#### A. Component State
The copy lines group slides to the left edge of the viewport and shrinks to fit an editorial layout format. The text alignment transitions to left-aligned.

#### B. WebGL Uniform Values
* `u_progress`: `1.0`
* `u_blur`: `0.6`
* `u_climax_fade`: `0.0`

#### C. DOM & Style Modifications
* `copyGroupRef` slides and shrinks: `to(copyGroupRef, { x: '-42vw', xPercent: 0, scale: 0.75, duration: 0.4 })` (shifting text to visual coordinates beginning at `8vw` from the left edge).
* Text alignment switches to left-aligned: `textAlign: 'left'`. The lines retain their specific wrapping layout but are aligned to the left margin.

#### D. ASCII Diagram
```text
+--------------------------------------------------------------+
| 02 / 07                                                      |
|                                                              |
|                     . . . [Blurred Wave] . . .               |
|                                                              |
|    You're incredible                                         |
|    at what you do.                                    (3xl)  |
|                                                              |
|    But finding clients? That's a different                   |
|    skill entirely.                                    (xl)   |
|                                                              |
|    Cold emails go unanswered. Referrals                      |
|    are unpredictable.                                 (xl)   |
|                                                              |
|    You didn't become a                                       |
|    freelancer to become a                                    |
|    salesperson.                                (2xl, Amber)  |
|                                                              |
|    MOTIVATION                                                |
+--------------------------------------------------------------+
```

---

### Phase 6: Everything Blurs Out + Copy Exits + Graph Dims
* **GSAP Timeline Unit**: `4.3` ──> `4.8`
* **Scroll Range**: `71.7%` ──> `80.0%`

#### A. Component State
The narrative copy dissolves. The background waveform blurs completely into the dark sand background and dims out. The viewport becomes a dark, empty slate.

#### B. WebGL Uniform Values
* `u_progress`: `1.0`
* `u_blur`: `0.6` ──> `1.0` (deep blur)
* `u_climax_fade`: `0.0` ──> `1.0` (wave opacity dims to `15%`)

#### C. DOM & Style Modifications
* `copyGroupRef` vanishes: `to(copyGroupRef, { scale: 0, opacity: 0, duration: 0.5 })`.
* *Performance Note*: No CSS blur filters are applied to the text elements. Defocus is handled entirely by scale/opacity and WebGL background uniform transitions.

#### D. ASCII Diagram
```text
+--------------------------------------------------------------+
| 02 / 07                                                      |
|                                                              |
|                  . . . . . . . . . . . .                     |
|                :                         :                   |
|                :   (Graph Dims: 15%      :                   |
| ............. : . . . . . . . . . . . . : ................  |
|                :    Wave Blurs to 1.0)   :                   |
|                :                         :                   |
|                  ' . . . . . . . . . . '                     |
|                                                              |
|          +-----+ (Scale -> 0)                                |
|          | [*] | (Opacity -> 0)                              |
|          +-----+                                             |
+--------------------------------------------------------------+
```

---

### Phase 7: Climax Rises from Below + Radial Corner Lights
* **GSAP Timeline Unit**: `4.8` ──> `6.0`
* **Scroll Range**: `80.0%` ──> `100.0%`

#### A. Component State
The cinematic resolution reveals the primary question in the center. Simultaneously, soft colored lights expand from the bottom corners, illuminating the text.

#### B. WebGL Uniform Values
* `u_progress`: `1.0`
* `u_blur`: `1.0`
* `u_climax_fade`: `1.0`

#### C. DOM & Style Modifications
* Climax text container (`climaxRef`) rises and fades in: `fromTo(climaxRef, { y: cachedViewportHeight, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2 })`.
* Bottom-left radial light (`lightLeftRef`) transitions: `opacity: 0 -> 1` (Amber glow: `radial-gradient(ellipse at 0% 100%, oklch(0.75 0.15 75 / 0.35) 0%, transparent 60%)`).
* Bottom-right radial light (`lightRightRef`) transitions: `opacity: 0 -> 1` (Coral glow: `radial-gradient(ellipse at 100% 100%, oklch(0.65 0.18 30 / 0.35) 0%, transparent 60%)`).
* Climax Line 2 text displays the CSS linear gradient and shimmer mask: `.dm-climax-shimmer` with `--dm-gradient-primary`.

#### D. ASCII Diagram
```text
+--------------------------------------------------------------+
| 02 / 07                                                      |
|                                                              |
|                  What if the clients                         |
|                     came to you?                             |
|                          ^                                   |
|                          |                                   |
|                    (Rise from y)                             |
|                                                              |
|                                                              |
|    /\                                                 /\     |
|  /    \  (Amber Glow)                 (Coral Glow)  /    \   |
|/________\                                         /________\ |
+--------------------------------------------------------------+
```

---

## 4. Reduced Motion Support

When `prefers-reduced-motion: reduce` is active on the user's operating system, the scroll-driven, WebGL-heavy timeline transitions are deactivated. This prevents physical discomfort (motion sickness) and ensures readability.

### Styling & Animation Overrides
1. **Instant Opacity**:
   The dark sand background overlay is set to `opacity: 1` immediately.
2. **Text Static Positioning**:
   * All month labels (`labelRefs`) bypass translations and display immediately at `opacity: 1`.
   * The motivation progress bar displays statically at `scaleX(1)`.
   * The 4 center copy lines bypass staggers and translate properties, displaying immediately at `scale: 1`, `y: 0`, and `opacity: 1` in their layout position.
   * The climax text container (`climaxRef`) displays immediately in the center (`opacity: 1`, `y: 0`).
3. **Typography & Gradient Changes**:
   * The climax text gradient is removed. The text color is overridden to solid `--dm-text-primary` (`oklch(0.92 0.02 80)`) to prevent high-contrast shimmer flicker.
   * Shimmer keyframe loop (`dm-shimmer-sweep`) is disabled.
4. **WebGL Rendering Optimization**:
   * `u_progress` is set to `1.0` immediately.
   * `u_blur` and `u_climax_fade` are set to `0.0`.
   * A single, static frame is drawn on canvas initialization.
   * The requestAnimationFrame loop is cancelled, and `FeastFamineShader` remains completely static (no GPU processing during scroll).

---

## 5. QA Checklist & Verification

Engineers and QA teams should check the following items during verification:

- [ ] **Scroll Continuity**: Scroll forward and backward through the section. Verify that no elements flick or jump during pinning or unpinning.
- [ ] **Fast Scroll Performance**: Flick-scroll rapidly using a trackpad or scroll wheel. Verify that frame rates remain above 60fps and the shader does not stutter.
- [ ] **Viewport Resize Integrity**: Resize the browser window at different phases. Verify that month labels align properly with their corresponding coordinates on the waveform, and the copy group centers correctly.
- [ ] **Low-Performance GPU Check**: Verify that the shader bypasses blur effects (uniform `u_low_perf` set to `1.0`) on high-DPI screens or mobile devices.
- [ ] **Visibility Cleanup**: Scroll completely past the section. Verify that the `IntersectionObserver` successfully disables the ScrollTrigger instance and halts WebGL `requestAnimationFrame` loops.
- [ ] **Reduced Motion Check**: Enable "Reduce Motion" in the system settings. Refresh the page and verify that all copy lines and the climax text are fully visible, readable, and static.

---

## 6. Visual & Styling Specifications

### CSS Variables Linked to Tokens
The following tokens from [landing.css](file:///d:/clienthunter-pro/frontend/src/app/(marketing)/landing.css) are used to construct the scene styles:

* **Background Sand**: `oklch(0.12 0.02 65)` (used for scene-dark overlays)
* **Warm Cream Text**: `oklch(0.92 0.02 80)` (used for primary headlines and climax line 1)
* **Muted Text**: `oklch(0.65 0.02 80)` (used for secondary labels and supporting copy)
* **Warm Amber**: `oklch(0.75 0.15 75)` (used for motivation bar highlights, primary accents, and climax text gradient start)
* **Warm Coral**: `oklch(0.65 0.18 30)` (used for particle glows, right corner lights, and climax text gradient end)
* **Display Font**: `Syne` (`var(--dm-font-display)`)
* **Body Font**: `Karla` (`var(--dm-font-body)`)

### WebGL Uniform State Table

| Timing Unit | Phase | `u_progress` | `u_blur` | `u_climax_fade` | Particle Emitters |
|-------------|-------|--------------|----------|-----------------|-------------------|
| **0.0**     | Phase 1 Start | `0.0` | `0.0` | `0.0` | Off |
| **0.3**     | Phase 2 Start | `0.0` ──> `1.0` | `0.0` | `0.0` | **On** (Leading Edge) |
| **2.1**     | Phase 3 Start | `1.0` | `0.0` ──> `0.6` | `0.0` | Off (Starts to freeze) |
| **2.7**     | Phase 4 Start | `1.0` | `0.6` | `0.0` | Off |
| **3.9**     | Phase 5 Start | `1.0` | `0.6` | `0.0` | Off |
| **4.3**     | Phase 6 Start | `1.0` | `0.6` ──> `1.0` | `0.0` ──> `1.0` | Off |
| **4.8**     | Phase 7 Start | `1.0` | `1.0` | `1.0` | Off |
| **6.0**     | End | `1.0` | `1.0` | `1.0` | Off |

---

> [!IMPORTANT]
> The WebGL shader relies on additive blend functions (`gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)`). Any modifications to color tokens in `landing.css` must preserve dark background contrast ratios to prevent glowing elements from becoming unreadable.

> [!NOTE]
> The performance metrics assume standard viewport ratios. Viewports taller than wide (portrait mobile screens) cap devicePixelRatio at `0.5` of the raw screen value to prevent fill-rate limitations on mobile GPUs.
