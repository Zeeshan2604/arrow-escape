# ArrowEscape: Wave Transition, Horizontal Flame VFX, Boss Replay Balance & Contextual Settings

A comprehensive refinement plan to correct the horizontal flame trail rotation, introduce a screen-covering layered ocean wave transition when chapters advance, balance repeated boss victories with a replay reward policy (50 coins and zero power-ups), and contextually hide Shop and Reset buttons when opening Settings from the Level Select screen.

### User Review & Critical Decisions

> [!IMPORTANT]
> The following user preferences were confirmed during clarification and will be implemented directly:

- **Confirmed Decision 1 (Wave Transition)**: When advancing to a new chapter, layered ocean waves will surge upward from the bottom to submerge the full screen, present the chapter title and milestone info at peak crest, and wash down smoothly to unveil the new level.
- **Confirmed Decision 2 (Boss Replay Rewards)**: Replaying an already-cleared boss level awards a balanced 50 coins (halved) with zero power-ups, preventing infinite power-up farming while keeping replays rewarding.
- **Confirmed Decision 3 (Horizontal Flame Orientation)**: Fix CSS keyframe animation so horizontal flame tongues stream backwards horizontally (`rotate(90deg)` / `rotate(-90deg)`) rather than snapping vertical due to scale overwrites.
- **Confirmed Decision 4 (Contextual Settings Modal)**: When Settings is opened from Level Select (`#screen-levels`), the Shop and Reset Progress buttons are hidden to prevent navigation distractions.

---

### 1. Overview & Core Concept

- **What It Does**:
  1. Fixes the flame meteor arrow flight trail so horizontal arrows produce true horizontal flame plumes instead of vertical fire tongues.
  2. Implements a fluid screen-filling ocean wave surge transition between chapters, replacing the static center line with undulating water waves that engulf the viewport, display the chapter milestone banner, and recede.
  3. Updates the boss reward system to track whether a boss stage was previously beaten (`Save.starsFor(game.level) > 0`). First-time victory grants 100 coins and all 3 power-ups; replays award 50 coins with power-up rewards hidden/omitted.
  4. Contextualizes the Settings modal: when opened from the Level Select screen, the "Shop (Themes & Trails)" and "Reset progress" buttons are hidden.

- **Target Audience**: Players progressing through the campaign and replaying challenging boss levels.
- **Key Value**: Polished visual immersion, balanced economy progression, and clean contextual navigation.

---

### 2. User Experience & Visual Design

#### A. Horizontal Flame Trail Realignment
- In `style.css`, the `@keyframes flameTonguePulse` animation currently alters `transform: scaleX(...) scaleY(...)` without factoring in rotation. This caused horizontal arrows (`fly-dir-1` and `fly-dir-3`) to discard their 90° rotation and point straight up.
- Dedicated directional keyframes (`@keyframes flameTonguePulseRight` and `@keyframes flameTonguePulseLeft`) will be introduced to maintain the exact `rotate(90deg)` and `rotate(-90deg)` transforms alongside scale pulsing.

#### B. Full-Screen Ocean Wave Surge Chapter Transition
- Replaces the curtain pane transition with a multi-layered SVG ocean surge overlay (`#chapter-wave-transition`).
- Three overlapping wave crests with varying blue and teal tones (`rgba(14, 116, 144, 0.95)`, `rgba(6, 182, 212, 0.9)`, and `rgba(56, 189, 248, 0.92)`) surge upwards from below the viewport (`translateY(100%)` to `translateY(0%)`).
- At maximum crest, the chapter announcement card floats smoothly into view with the chapter title, subtitle, and badge.
- As the wave crest washes back downward (`translateY(-105%)` or receding downward), the newly generated level and thematic scenery are revealed.

#### C. Boss Victory Replay Policy
- First victory modal displays the grand celebration: `👑 BOSS DEFEATED!`, `+100 Coins`, and `+1 Hammer`, `+1 Rotate`, `+1 Compass`.
- Replay victory modal displays: `👑 BOSS CLEARED (REPLAY)`, `+50 Coins`, with the power-up pills omitted and replaced with a clean `"Power-ups already claimed on first clear"` note.

#### D. Contextual Settings Modal
- In `openSettings()`, check the current active screen:
  - If opened from `#screen-levels`, add a `.level-select-context` class to the settings modal, hiding `#set-shop` and `#set-reset`.
  - If opened from `#screen-home` or `#screen-game`, remove the class so all options remain accessible.

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1: Direction-Specific Keyframes for Flame Trails**
  - *Chosen Approach*: Separate keyframe definitions for horizontal directions (`flameTonguePulseRight` / `flameTonguePulseLeft`) that bundle rotation directly with the scale pulse.
  - *Why*: Eliminates CSS transform collision bugs where generic scale animations override directional rotation.

- **Decision 2: 50 Coin Replay Reward**
  - *Chosen Approach*: Halve the boss reward on replays (50 coins vs 100 coins) and zero out power-up grants.
  - *Why*: Directly honors user clarification, prevents infinite power-up accumulation, and maintains healthy coin progression.

- **Decision 3: Multi-Layer Wave SVG Transition**
  - *Chosen Approach*: Three layered SVG wave paths animated with staggered cubic-bezier curves over 1.6s.
  - *Why*: Provides organic, fluid motion that feels like a real ocean wave rolling over the screen without lagging on mobile web engines.

---

### 4. Technical Architecture & Data Strategy

```
┌─────────────────────────────────────────────────────────────┐
│                       SCREEN FLOW                           │
│                                                             │
│  [ Level Select ] ──► (Settings Click) ──► Hide Shop/Reset │
│         │                                                   │
│         ▼                                                   │
│  [ In-Game Board ] ──► (Horizontal Flight) ──► Flame Trail  │
│         │                                      (rotate ±90°)│
│         ▼                                                   │
│  [ Boss Defeat ]                                            │
│    ├── First Time ──► +100 Coins + 3 Power-ups              │
│    └── Replay     ──► +50 Coins (No Power-ups)              │
│         │                                                   │
│         ▼                                                   │
│  [ Chapter Advance ] ──► Wave Surge Animation               │
│                          (3 Layers Submerge & Recede)       │
└─────────────────────────────────────────────────────────────┘
```

#### Files to Modify:
1. `www/css/style.css`:
   - Direction-specific flame pulse animations (`flameTonguePulseRight`, `flameTonguePulseLeft`, `flameTonguePulseDown`).
   - Wave surge transition styles (`.chapter-wave-transition`, `.wave-layer-1`, `.wave-layer-2`, `.wave-layer-3`).
   - `.level-select-context #set-shop, .level-select-context #set-reset { display: none !important; }`.
2. `www/index.html`:
   - Update transition HTML to `#chapter-wave-transition` containing 3 undulating SVG wave crests and the chapter announcement card.
   - Add id `#set-shop` to the shop button in Settings for clean DOM targeting.
3. `www/js/main.js`:
   - `playChapterWaveTransition(toChapter, onDone)` replacing the curtain transition.
   - Boss reward logic in `win()`: check `isFirstTimeBoss = Save.starsFor(game.level) === 0`.
   - Update `openSettings()` to detect when active screen is `#screen-levels`.
   - Sync files to `android/app/src/main/assets/public/`.
