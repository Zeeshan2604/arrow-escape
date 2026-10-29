# Implementation Plan: Gameplay & Visual Polish, Boss Overhaul, Chapter Themes & AdMob Integration

## Overview
This plan addresses all items from the user request and clarifying answers:
1. **Chapter-Specific Change Animations**: Create custom full-screen elemental sweeps matching each chapter's motif (Ocean waves, Frost blizzard/ice shards, Canyon sandstone storm, Candy confection surge, Jungle vine/canopy sweep, Volcano magma wave, Night twilight aurora, Neon laser grid, Galaxy warp starfield, Meadow flower sweep).
2. **Flame Tongue Distance Bug**: Fix distance and margin between downward-flying arrows (`fly-dir-2`, `chev-dir-2`) and flame tongues so they stream behind rather than overlapping the tile.
3. **Theme Selection Border Colors**: Match active theme card outlines to each theme's accent color (Pink for Candy, Light Green for Classic, Teal for Neon, Golden for Golden Luxe, Orange for Halloween, Aqua for Deep Ocean).
4. **Level 4 Frozen Arrow & Tutorial Sync**: Ensure Level 4 generates a guaranteed frozen arrow so the coach tutorial ("Frozen arrow! Tap once to crack...") matches the puzzle.
5. **Level 8 Bonus Tap Arrow Tutorial**: Add an interactive tutorial coach step on Level 8 introducing the bonus tap (`+1`/`+2`) numbered arrow.
6. **Boss Level Overhaul (Level 10 & Milestones)**: Upscale boss grids (Level 10 to 5×5; higher bosses up to 7×7/8×8), increase interlocking depth and candidate bias, bury the crown core arrow behind deep blocker layers, and enforce strict minimal moves.
7. **Key Arrow Depth**: Make key arrows harder to reach by embedding them beneath multi-tiered blockers and padlock bottlenecks.
8. **Chapter Backgrounds & Foregrounds**: Add rich chapter-specific vector art and foreground elements (Frost: snowman, snow-draped pines, icicles; Ocean: swimming fish, corals, bubbles, foreground wave ribbons; Canyon: cacti, rock arches; Candy: giant lollipops, candy canes; etc.).
9. **Bomb Sound Effects & Reactions**: Play `Sound.boom()`, plus arrow shattering audio for destroyed neighbor arrows, and `Sound.rockBreak()` when adjacent rocks are pulverized.
10. **Google AdMob Production Integration**: Configure Android Gradle dependencies (`com.google.android.gms:play-services-ads:23.6.0`), verify AndroidManifest with user App ID (`ca-app-pub-2045017572246251~8003856281`), and set `ads.js` to target production interstitial ID `ca-app-pub-2045017572246251/9309199096` directly in live mode.

---

## Proposed Changes

### 1. Chapter Transitions & Atmospheric Effects
#### `www/index.html` & `www/css/style.css`
- Expand `#chapter-wave-transition` into a versatile `#chapter-transition-overlay` supporting 10 distinct chapter animation modes:
  - **Meadow**: Blooming petal rush and lush meadow grass sweep
  - **Ocean**: Deep sea tidal wave sweep with rising bubbles and foam crests
  - **Frost**: Freezing blizzard sheet with falling ice crystals and frosty vignette
  - **Canyon**: Sandstone rock tumble and red canyon dust storm
  - **Candy**: Colorful candy drops, wrapped sweets, and lollipop curtain
  - **Jungle**: Rainforest canopy vines and palm fronds sweeping across
  - **Volcano**: Rising magma surge, molten lava cracks, and fiery embers
  - **Night**: Crescent moonlight, drifting dark twilight clouds, and sparkling stardust
  - **Neon**: Cyberpunk grid laser beams and digital pulse
  - **Galaxy**: Hyperdrive starfield warp and spiral nebula vortex
- Update `playChapterWaveTransition` in `www/js/main.js` to inspect `toChapter` and activate the corresponding animation theme.

### 2. Flame Trail Downward Offset Fix
#### `www/css/style.css`
- Adjust `.fly-dir-2 .trail-flame-wrap`, `.warping-arrow.chev-dir-2 .trail-flame-wrap`, and `.trail-flame-tongue` positioning for downward flight:
  - Position `.arrow-trail` with a negative top offset (`top: -105px; bottom: auto;`) so flame tongues trail cleanly behind the top edge of the arrow without overlapping the tile face.

### 3. Active Theme Card Outline Colors
#### `www/css/style.css`
- Update `.theme-card.active` outline to dynamically use `var(--tp-accent, var(--star))` instead of hardcoded yellow.
- Theme accent values in `THEMES` (`www/js/themes.js`):
  - `classic`: `#5ee29a` (Light Green)
  - `candy`: `#ff6ba8` (Vibrant Pink)
  - `neon`: `#2ef0c6` (Teal Neon)
  - `gold`: `#ffd166` (Luxe Gold)
  - `ocean`: `#5ad1ff` (Aqua Cyan)
  - `halloween`: `#ff7700` (Pumpkin Orange)

### 4. Level 4 Frozen Arrow Guarantee
#### `www/js/levelgen.js`
- In `paramsFor(level)`:
  - For Level 4: Set `ice: 1` so that `buildCandidate` guarantees at least one frozen arrow in the solution order (at index >= 2).
  - Ensures the Level 4 tutorial dialog ("Frozen arrow! Tap once to crack the ice coating.") matches the board.

### 5. Level 8 Bonus Tap Arrow Tutorial
#### `www/js/main.js`
- Update `buildTutorial(level)`:
  - Add `else if (level === 8)` tutorial coach step:
    - Finds the arrow with `c.bonus > 0`.
    - Shows dialog: *"Bonus tap arrow! Clear this arrow to add extra taps to your counter."*
    - Points to the bonus arrow on the board.

### 6 & 7. Boss Level Hardening & Key Arrow Obstruction
#### `www/js/levelgen.js`
- **Level 10 Boss**:
  - Upscale grid from 4×4 to 5×5.
  - Increase arrows to 16, with bias `1.6`.
  - Add locked paths and key arrows with strict tap limit.
- **Milestone Bosses (Levels 20, 30, 40, etc.)**:
  - Upscale grid size by +1 (e.g. Level 20: 6×6, Level 40: 7×7, Level 60: 7×7, Level 80+: 8×8).
  - Bury the crown boss core arrow deeply in the solution chain (`n - 1`).
  - Increase interlocking candidate bias (`bias: 1.55 - 1.85`).
  - Calculate minimal moves strictly accounting for bonus taps.
- **Key Arrow Hardening**:
  - In `buildCandidate`: enforce that the key arrow must be placed at a deep solution index (`k >= Math.floor(n * 0.4)`), surrounded on all four sides by blocking arrows or ice/stones, ensuring players must solve multiple perimeter layers before freeing the key.

### 8. Chapter Background & Foreground Scenery
#### `www/index.html`, `www/css/style.css`, `www/js/main.js`
- Enrich `CHAPTER_SILHOUETTES` and `#chapter-scenery` in both background and foreground:
  - **Frost**: Animated falling snow canvas, snowman (ice man) silhouette, ice-encrusted pine trees, glistening icicles.
  - **Ocean**: Foreground swim fishes, bubbling seabed corals, floating jellyfish, gentle semi-transparent ocean wave crests.
  - **Canyon**: Giant desert saguaro cacti, natural rock arches, drifting tumbleweed, warm heat shimmer.
  - **Candy**: Candy canes, floating wrapped bonbons, swirled lollipops, pastel gumdrops.
  - **Jungle**: Hanging rainforest lianas, tropical monstera leaves, exotic toucan silhouette.
  - **Volcano**: Rising lava river, glowing ember specks, cracked volcanic rock face.
  - **Night**: Glowing crescent moon, silhouette owl perched on branch, floating fireflies.
  - **Neon**: Cyberpunk spires, digital data streams, neon glowing grid lines.
  - **Galaxy**: Deep space nebula swirls, orbiting moons, Saturn rings, twinkling constellation points.

### 9. Bomb Audio Chain Reactions
#### `www/js/board.js`
- In `detonateBomb(idx)`:
  - Play `Sound.boom?.()`.
  - Track destroyed neighbor arrows (`destroyedArrows++`) and destroyed rocks (`destroyedStones++`).
  - If `destroyedArrows > 0`, play arrow break/fly audio (`Sound.fly?.(3)` / `Sound.ice?.()`).
  - If `destroyedStones > 0`, trigger `Sound.rockBreak?.()`.

### 10. Google AdMob Production Integration
#### `android/app/build.gradle` & `www/js/ads.js`
- Update `android/app/build.gradle`:
  - Add Google Mobile Ads SDK dependency: `implementation 'com.google.android.gms:play-services-ads:23.6.0'`.
- Verify `android/app/src/main/AndroidManifest.xml`:
  - Already contains `<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="ca-app-pub-2045017572246251~8003856281" />`.
- Update `www/js/ads.js`:
  - Set production ad unit IDs:
    - App ID: `ca-app-pub-2045017572246251~8003856281`
    - Interstitial: `ca-app-pub-2045017572246251/9309199096`
  - Set default adMode to `'live'` directly as selected by the user.

---

## Verification Plan

### Automated Checks
1. Run `lint_applet` to confirm zero syntax or import errors.
2. Run `compile_applet` to confirm successful build.
3. Sync updated web assets to `android/app/src/main/assets/public/` using `run_command`.

### Manual / Browser Verification
1. **Chapter Change Transitions**: Navigate between chapters in the level select screen (`#chapter-prev`, `#chapter-next`) and test transition animations for Ocean (waves), Frost (ice/snow), Canyon (rock/dust), Candy (sweets), etc.
2. **Flame Tongue Downward Offset**: Fire a downward arrow (`dir: 2`) with the Flame trail equipped; verify the flame tongue stays above/behind the arrow rather than on top of it.
3. **Theme Selection Border**: In the Themes shop, tap "Candy Pop", "Neon Night", "Golden Luxe", "Classic", "Halloween", and "Deep Ocean" to verify the outline border matches each theme's accent color.
4. **Level 4 Tutorial**: Start Level 4 and verify a frozen arrow is present and highlighted by the coach.
5. **Level 8 Tutorial**: Start Level 8 and verify the bonus tap tutorial introduces the `+1`/`+2` arrow.
6. **Level 10 Boss**: Verify Level 10 renders on a 5×5 board with higher arrow count, tight moves, and deep boss core.
7. **Bomb Explosions**: Detonate a bomb arrow near arrows and stones; verify boom audio, arrow shatter sound, and rock break audio all trigger.
8. **AdMob Diagnostics**: Open Ad Diagnostics modal and verify live production IDs and SDK status.
