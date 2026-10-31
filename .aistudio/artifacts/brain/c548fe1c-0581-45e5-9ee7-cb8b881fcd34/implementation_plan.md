# Multi-Layered Ocean Scenery Upgrade

Upgrade the visual atmosphere for Chapter 2 (Ocean) across gameplay and level select with a 5-layer decorative ocean biome system that preserves all touch controls, gameplay logic, and board readability.

## User Review & Critical Decisions

> [!IMPORTANT]
> The following user preferences were confirmed in Phase 1 and guide this implementation:

- **Confirmed Scope**: Upgraded Ocean scenery is active in both Ocean gameplay (`#screen-game`) and Chapter 2 Level Select (`#screen-levels`).
- **Confirmed Seabed Profile**: Low-profile purple sand seabed and coral clusters tucking cleanly behind the bottom HUD and action buttons, preventing visual crowding on mobile portrait viewports.
- **Confirmed Palette Accent**: Glossy bubblegum pink, deep violet, and radiant aqua, matching the candy-like tile palette and dark purple water depth without harsh black outlines.
- **Zero Gameplay Impact**: All decorative layers strictly use `pointer-events: none` and GPU-composited CSS transforms (`transform`, `opacity`) ensuring 60 FPS mobile performance and unblocked touch controls.

---

## 1. Overview & Core Concept

- **What It Delivers**: Transforms Chapter 2 from simple silhouettes into an immersive, living aquatic environment with 5 distinct z-index depth planes:
  1. **Far Background (`z-index: 0`)**: God-rays from top-left, blurred deep-violet kelp stalks, drifting jellyfish, and slow school silhouettes.
  2. **Mid Background (`z-index: 1`)**: 5 individual glossy fish (goldfish, clownfish, blue tang, pink fish, tiny yellow fish) with sine-wave vertical swimming and tail/fin wiggles.
  3. **Game Board & Controls (`z-index: 10`)**: Completely untouched; tiles and touches remain 100% responsive and prominent.
  4. **Foreground Seabed (`z-index: 20`)**: Purple sand strip, pebbles, shells, sea urchin, starfish, treasure chest, swaying pink fan & magenta branching corals, and a walking cartoon crab.
  5. **Floating Bubbles (`z-index: 21`)**: 16-20 rising translucent bubbles with horizontal drift and size variation.
- **Target Experience**: Relaxing, vibrant, candy-like visual polish matching the existing arrow puzzle aesthetic.

---

## 2. User Experience & Visual Design

### Layer Architecture & Depth Composition

```
┌─────────────────────────────────────────────────────────────────┐
│ Top Left: Soft Sunbeam / Light Rays Gradient (z 0)              │
│                                                                 │
│   (z 0) Silhouetted Tiny Fish School   (z 0) Drifting Jellyfish │
│   [ < < < < < < ]                      (脉 scale 1 -> 1.08)     │
│                                                                 │
│   (z 1) Swimming Mid-Fish (Sine-drift, tail waggle)             │
│         ><(((°> Clownfish       ><(((°> Blue Tang               │
│                                                                 │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │                                                         │   │
│   │           GAME BOARD & ARROW TILES (z 10)               │   │
│   │            (Fully clear & unobstructed)                 │   │
│   │                                                         │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│   (z 21) Rising Wobbling Bubbles  o  .   O   o  .               │
│                                                                 │
│   (z 20) Foreground Seabed & Corals (Behind Touch Targets)     │
│   [Large Edge Kelp]  [Purple Sand, Starfish, Chest, Crab]       │
└─────────────────────────────────────────────────────────────────┘
```

### Visual Identity & Thematic Tokens
- **Ambient Water**: `#050d24` to `#16082c` deep ocean purple gradient.
- **Sunbeams**: Soft linear radial rays (`rgba(56, 189, 248, 0.12)` to transparent) angled at $35^\circ$ from top-left.
- **Coral & Seaweed**: Glossy magenta (`#e11d48`, `#f43f5e`), bubblegum pink (`#f472b6`), radiant aqua (`#2dd4bf`), and orchid purple (`#a855f7`).
- **Seabed**: Soft mauve-purple sand contour with smooth pebbles, golden seashell, glowing pearl starfish, and miniature treasure chest.
- **Mobile Responsive Fit**: Designed for portrait $380\text{px}\times700\text{px}$ up to modern tall screens, scaling elements via viewport-relative percentages (`vh`, `%`) so elements frame the screen edges and never obscure the board.

---

## 3. Key Technical Decisions & Trade-Offs

- **Modular `OceanScenery` Structure in JavaScript**:
  - Encapsulate the entire scenery generator into modular sub-generators:
    `OceanScenery = { renderFarBg(), renderMidFish(), renderSeabed(), renderBubbles(), getSvgDefs() }`.
  - Reuses shared `<defs>` and `<symbol>` definitions for repeated elements (kelp stalks, bubbles, fish silhouettes, coral branches) to minimize DOM overhead.
- **CSS Compositor-Only Motion**:
  - All movements (swimming crossings, tail wags, sine bobbing, coral swaying, crab walking, bubble rise) utilize exclusively `transform: translate3d(...) rotate(...) scale(...)` and `opacity`.
  - Zero layout reflow or repaint during game interactions.
- **Accessibility & Reduced Motion**:
  - Includes a `@media (prefers-reduced-motion: reduce)` block that pauses all swimming loops, bubble ascents, and swaying rotations, rendering peaceful static underwater illustrations.
- **Pointer-Events Isolation**:
  - Every layer container is explicitly styled with `pointer-events: none !important;` so that puzzle board taps, powerup buttons, and top navigation are never intercepted.

---

## 4. Technical Architecture & Integration

```
www/js/
├── ocean-scenery.js      <-- [NEW] Modular OceanScenery renderer (Defs, FarBg, MidFish, Seabed, Bubbles)
├── main.js               <-- Mounts OceanScenery into #ocean-scenery-container for Game & Levels
└── ...
www/css/
└── style.css             <-- Layer z-indices, 60fps keyframes (finFlutter, crabWalk, bubbleWobble, kelpSway)
```

### Component & DOM Hierarchy
1. `#ocean-scenery-container` (Mounted dynamically during Chapter 2 Ocean mode)
   - `.ocean-layer-far` (`z-index: 0`)
     - Light rays canvas/SVG overlay
     - 4 tall blurred kelp stalks
     - School of 7 tiny fish silhouettes with staggered delays
     - 2 pulsating translucent jellyfish
   - `.ocean-layer-mid` (`z-index: 1`)
     - Goldfish, clownfish, royal blue tang, bubblegum pink fish, tiny canary yellow fish
   - `.ocean-layer-foreground` (`z-index: 20`)
     - Purple sand seabed strip
     - Left & right blurred framing seaweed leaves
     - Branching coral, fan coral, sea urchin, starfish, shells, and treasure chest
     - Animated walking cartoon crab
   - `.ocean-layer-bubbles` (`z-index: 21`)
     - 18 rising translucent bubbles with horizontal drift

### Execution Steps
1. Create `www/js/ocean-scenery.js` with structured, lightweight SVG symbols and procedural layer assemblers.
2. Add animation keyframes and layer rules in `www/css/style.css` (with `prefers-reduced-motion` fallbacks).
3. Connect `OceanScenery` into `applyChapterAtmosphere` in `www/js/main.js` so it automatically activates for Chapter 2 on both `#screen-game` and `#screen-levels`.
4. Mirror assets to the Android capacitor assets folder (`android/app/src/main/assets/public/`).
5. Run linting and build validation.
