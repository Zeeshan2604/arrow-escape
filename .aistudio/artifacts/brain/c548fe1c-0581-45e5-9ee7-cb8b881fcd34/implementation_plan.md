# Dynamic Arrow Pattern Generation on Play & Replay

Enable dynamic procedural puzzle generation so every time a player starts, restarts, or replays a level (such as replaying to achieve 3 stars), a brand-new, unique valid arrow arrangement is generated matching the exact difficulty parameters for that level.

### User Review & Critical Decisions

> [!IMPORTANT]
> The dynamic generation behavior has been confirmed based on your preferences:
> - **Fresh Random Patterns on Every Attempt**: Opening a level, tapping restart, or clicking "Replay for 3 stars" generates a fresh, distinct puzzle board instead of repeating the previous layout.
> - **Daily Challenge Remains Fixed Daily**: As confirmed, the Daily Challenge uses a deterministic daily seed so the puzzle remains identical for all players throughout the 24-hour cycle.
> - **Strict Adherence to Level Difficulty & Grid Tiers**: Dynamic seeds continue to strictly adhere to the established grid sizes (3×3 for levels 1–4, 4×4 for 5–9, 5×5 for 10–17, 6×6 for 18–25) and arrow density/bias parameters.

---

### 1. Overview & Core Concept

- **What It Does**: Transitions level generation from a static single-seed formula to a dynamic, entropy-driven generator. Each attempt presents fresh spatial challenges, eliminating rote memorization and boosting replay value.
- **Target Audience / Persona**: Players who enjoy replayability and fresh puzzle configurations when attempting to master levels and earn perfect 3-star ratings.
- **Key Value**: Guarantees that repeating a level to get 3 stars is a genuine new test of skill rather than repeating a memorized tap sequence.

---

### 2. User Experience & Visual Design

#### Key User Flows & Interactions
1. **Initial Level Play**:
   - Player selects Level 2. The game generates a valid 3×3 pattern with 4 arrows.
2. **Replay for 3 Stars**:
   - Player completes the level with 2 stars. The victory screen offers **"Replay for 3 stars"**.
   - Tapping the button immediately generates and animates a fresh, alternative 4-arrow pattern on the 3×3 grid.
3. **Leaving & Reopening**:
   - Player leaves a level and re-enters from the level select screen. A new pattern is loaded dynamically.
4. **Restart Button**:
   - Tapping restart prompts the confirmation modal, which upon acceptance deals a new valid board variation.
5. **Daily Challenge**:
   - The Daily Challenge retains its calendar date seed so players across the globe solve the exact same daily puzzle.

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1: Entropy Source for Dynamic Seeds**
  - *Chosen Approach*: Generate seeds using cryptographic/high-entropy mixing: `(0x9E3779B1 ^ (level * 2654435761) ^ (Math.random() * 0xFFFFFFFF) ^ performance.now()) >>> 0`.
  - *Why*: Ensures high entropy with zero chance of consecutive identical boards while maintaining the 32-bit unsigned integer range required by the Mulberry32 RNG.
  - *Alternatives Considered*: Pure incrementing counter requires persistent storage writes; random entropy generation gives unlimited fresh variations with zero storage overhead.

- **Decision 2: Replay Determinism Support (Debugging & Analytics)**
  - *Chosen Approach*: Support an optional `seed` parameter in `generateLevel(level, seed = null)`. If a seed is passed, it reproduces that exact board; if omitted or `null`, it generates a fresh dynamic board.
  - *Why*: Provides production randomness while preserving the ability to reproduce specific board seeds for QA and debugging.

---

### 4. Technical Architecture & Data Strategy

```
┌────────────────────────────────────────────────────────────────────────┐
│                   Dynamic Level Generation Lifecycle                   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
       ┌─────────────────────────────────────────────────────────┐
       │                User Action Triggers                     │
       │                                                         │
       │  • Level Select / Play Next:  startLevel(n)             │
       │  • Level Restart:             restartLevel()            │
       │  • Victory "Replay for 3★":   startLevel(n)             │
       └────────────────────────────┬────────────────────────────┘
                                    │
                                    ▼
       ┌─────────────────────────────────────────────────────────┐
       │               levelgen.js: generateLevel()              │
       │                                                         │
       │  • Generates high-entropy seed if none provided         │
       │  • Evaluates paramsFor(level) (3×3, 4×4, 5×5, 6×6)       │
       │  • Builds 14 candidates via reverse solve algorithm     │
       │  • Selects optimal solvable candidate                   │
       └────────────────────────────┬────────────────────────────┘
                                    │
                                    ▼
       ┌─────────────────────────────────────────────────────────┐
       │               Board Load & Flight Setup                 │
       │                                                         │
       │  • Board resets animation layers & loads fresh grid     │
       │  • Solvable guarantee verified via reverse path trace   │
       │  • Public Android assets synchronized                   │
       └─────────────────────────────────────────────────────────┘
```

#### Implementation Steps
1. **Update `www/js/levelgen.js`**:
   - Update `generateLevel(level, seed = null)`: If `seed == null`, generate a dynamic high-entropy seed combining `level`, `Math.random()`, and `performance.now()`.
   - Preserve deterministic date-based seed in `generateDaily(dateKey, playerLevel)`.
2. **Synchronize Android Public Assets**:
   - Copy updated `levelgen.js` and `chapters.js` to `/android/app/src/main/assets/public/js/`.
3. **Verify Build**:
   - Run `compile_applet` and `lint_applet` to confirm successful compilation and error-free execution.
