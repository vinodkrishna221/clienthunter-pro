# Navbar Layout & Animation Specification: NavbarExplorer.md

This document serves as the single source of truth for engineering and design teams to understand, verify, and implement the layout arrangements, structural styling, responsive drawers, and morphing transitions across the 8 distinct navbar variations designed for **ClientHunter Pro**.

---

## 1. Timeline & Animation Architecture

All layout transitions, scroll morphs, and interactive states utilize **Framer Motion** or **GSAP** spring transitions to ensure organic, fluid movement.

### Animation Tokens & Easing
- **Primary Morph Spring**: `{ type: "spring", stiffness: 120, damping: 22 }`
- **Secondary Hover Ease**: `ease: "easeInOut", duration: 0.25s`
- **Mobile Drawer Spring**: `{ type: "spring", stiffness: 200, damping: 25 }`
- **Active Tab Transition**: `{ type: "spring", stiffness: 150, damping: 18 }` (runs a shared `layoutId="activeTab"` pill/underline overlay).

---

## 2. The 8 Navbar Layout Variations (ASCII Specifications)

### Variation 1: Classic Left (Standard SaaS)
A standard, high-conversion SaaS header layout. Keeps logo visible on the left, links clustered in the center, and conversion targets on the right.
- **Scroll Behavior**: Remains sticky at the top, transitioning to a glassmorphic background.

#### Desktop Wireframe:
```text
+------------------------------------------------------------------------------------+
|  [Logo]              [The Problem] [How It Works] [Architecture]      [Login] [CTA] |
|  (Left-Aligned)      (Centered Navigation Links)                      (Far Right)   |
+------------------------------------------------------------------------------------+
```

#### Mobile Wireframe:
```text
+------------------------------------------------------------------------------------+
|  [Logo]                                                                  [CTA] [=] |
|                                                                          (Hamburger)
+------------------------------------------------------------------------------------+
```

---

### Variation 2: Centered Split
Balances the logo in the absolute center, flanking it with balanced link structures. 
- **Scroll Behavior**: Shrinks slightly and floats as a balanced banner.

#### Desktop Wireframe:
```text
+------------------------------------------------------------------------------------+
|  [The Problem] [How It Works]         [Logo]        [Architecture] [Features] [CTA]|
|  (Left Flank Links)               (Center Anchor)   (Right Flank Links & Action)   |
+------------------------------------------------------------------------------------+
```

#### Mobile Wireframe:
```text
+------------------------------------------------------------------------------------+
|  [=]                                  [Logo]                                 [CTA] |
|  (Hamburger Left)                                                  (Button Right)  |
+------------------------------------------------------------------------------------+
```

---

### Variation 3: Floating Dock (Apple Style)
A floating glass dock positioned at the top or bottom of the screen. Hovering over icons/labels triggers a magnification curve (fisheye scale).

#### Desktop Wireframe (Top Centered Floating):
```text
                   +---------------------------------------------------+
                   | [Logo] | [Prob] [How] [Arch] [Feat] | [Log] [CTA] |
                   | (Glass Container floating 16px from top border)   |
                   +---------------------------------------------------+
```

#### Magnification Effect on Hover:
```text
                   +---------------------------------------------------+
                   | [Logo] |  [Prob]   [How]  [Arch] [Feat] | [Log] [CTA] |
                   |           ^scale   ^scale                                 |
                   +---------------------------------------------------+
```

---

### Variation 4: Minimalist Drawer
Completely declutters the header. Only showing the Logo and primary Action trigger. All navigation links are tucked into a full-screen dynamic sliding panel.

#### Desktop Wireframe (Closed):
```text
+------------------------------------------------------------------------------------+
|  [Logo]                                                                  [CTA] [=] |
|                                                                          (Menu Trg)|
+------------------------------------------------------------------------------------+
```

#### Desktop Wireframe (Open - Full Screen Drawer):
```text
+------------------------------------------------------------------------------------+
|  [Logo]                                                                        [X] |
|                                                                                    |
|                     1.   T H E   P R O B L E M                                     |
|                     2.   H O W   I T   W O R K S                                   |
|                     3.   A R C H I T E C T U R E                                   |
|                     4.   F E A T U R E S                                           |
|                                                                                    |
|                     [Login Button]               [Social Links]                    |
+------------------------------------------------------------------------------------+
```

---

### Variation 5: Double Deck (Two-Tier)
Optimized for data-dense sites. Separates global system status / utility links (top row) from core navigation and branding (bottom row).

#### Desktop Wireframe:
```text
+------------------------------------------------------------------------------------+
| [Status Badge: Active]   [System Logs]                           [Login] [Help]    | (Tier 1: Darker)
|------------------------------------------------------------------------------------|
|  [Logo]                 [The Problem] [How It Works] [Architecture]          [CTA] | (Tier 2: Primary)
+------------------------------------------------------------------------------------+
```

---

### Variation 6: Command Search Header
A modern tech-aesthetic header featuring a centralized search bar that triggers a modal command palette.

#### Desktop Wireframe:
```text
+------------------------------------------------------------------------------------+
|  [Logo]            [ Search or press Ctrl+K ...       ]                [Login] [CTA]|
|                    (Center Command Bar Input Field)                                |
+------------------------------------------------------------------------------------+
```

#### Interactive Command Modal (Triggered on Click/Hotkey):
```text
                 +--------------------------------------------------+
                 |  > _ Search commands or navigation...            |
                 |  ----------------------------------------------  |
                 |   # Go to The Problem                         ⏎  |
                 |   # Go to How It Works                        ⏎  |
                 |   # Trigger AI Outreach Pipeline              ⏎  |
                 +--------------------------------------------------+
```

---

### Variation 7: Compact Hover Sidebar (Dock Navigation)
A vertical dock fixed to the left edge. Shrinks into icons, and expands horizontally on hover.

#### Desktop (Collapsed State):
```text
+----+-------------------------------------------------------------------------------+
| L  |                                                                               |
| -  |                                                                               |
| P  |                                                                               |
| H  |                                                                               |
| A  |                             MAIN SCREEN AREA                                  |
| -  |                                                                               |
| ⚙  |                                                                               |
+----+-------------------------------------------------------------------------------+
```

#### Desktop (Hover Expanded State):
```text
+----------------+-------------------------------------------------------------------+
| [Logo] ClientH |                                                                   |
| -------------- |                                                                   |
| [P] Problem    |                                                                   |
| [H] How It Wk  |                                                                   |
| [A] Arch       |                             MAIN SCREEN AREA                      |
| -------------- |                                                                   |
| [⚙] Settings   |                                                                   |
+----------------+-------------------------------------------------------------------+
```

---

### Variation 8: Scroll-Morphing Pill
Our current default behavior. Starts as a full-width header block and morphs dynamically on scroll into a floating center-dock pill using spring transitions.

#### Scroll Position < 80px (Initial State):
```text
+------------------------------------------------------------------------------------+
|  [Logo] ClientHunter Pro       [Problem] [How] [Arch] [Feat]          [Login] [CTA]|
|  (Full-width block, height: 80px, background: transparent)                         |
+------------------------------------------------------------------------------------+
```

#### Scroll Position >= 80px (Morphed Pill State):
```text
                 +----------------------------------------------------+
                 | [Logo] | [Problem] [How] [Arch] [Feat] | [Log] [CTA]|
                 | (Centered pill shape, height: 64px, width: fit)    |
                 +----------------------------------------------------+
```

---

## 3. Morphing Mechanics & Shared Layout Transition

To achieve the "multiple select animation" where the user can smoothly toggle between these 8 layouts, the component implements a shared transition strategy:

### The `layoutId` Morphing Engine
Every interactive component (Logo, Link List, CTA Button Group, Border Container) is wrapped in a Framer Motion component:

```tsx
// Example concept for shared elements
<motion.div layout layoutId="navbar-logo">
  <Logo />
</motion.div>
```

When the active variation index changes, Framer Motion automatically calculates the bounding boxes of the element in its old layout vs. new layout and runs a seamless spring animation across the transition.

### Staggered Link Entry
When transitioning to layouts like the **Minimalist Drawer (Variation 4)**, links must stagger animate into view:

```text
  Link 1 (y: 20 -> 0)  ────────> [Delay: 0.0s]
  Link 2 (y: 20 -> 0)  ───────────> [Delay: 0.08s]
  Link 3 (y: 20 -> 0)  ──────────────> [Delay: 0.16s]
  Link 4 (y: 20 -> 0)  ─────────────────> [Delay: 0.24s]
```

---

## 4. Scroll Integration: "How It Works" Section

The navbar includes a `How It Works` nav link. Since `page.tsx` was missing the corresponding section, follow these steps to integrate `HowItWorksScene` correctly:

1. **Import the Scene** inside `frontend/src/app/(marketing)/page.tsx`:
   ```tsx
   import { HowItWorksScene } from './components/HowItWorksScene';
   ```
2. **Mount the Scene** after `ProblemScene` inside the `<main>` tag, wrapped in the `<LazyScene>` wrapper to preserve performance:
   ```tsx
   {/* Scene 2: The Problem — Phase 3 */}
   <LazyScene>
     <ProblemScene />
   </LazyScene>

   {/* Scene 3: How It Works — Phase 3 (Added) */}
   <LazyScene>
     <HowItWorksScene />
   </LazyScene>

   {/* Scene 4: Architecture Pipeline */}
   <LazyScene>
     <ArchitectureScene />
   </LazyScene>
   ```
3. **Verify Anchor Target**:
   - The link is configured with `href="#how-it-works"`.
   - The `HowItWorksScene` root element is configured with `id="how-it-works"`.
   - This ensures smooth scroll navigation via Lenis Scroll works perfectly.
