# Arrow Escape

Tap-away arrow puzzle. 10 chapters x 20 levels, generated deterministically and guaranteed solvable, plus a daily challenge.

## Run locally

No installs needed. From `C:\Zee\GDev\arrow-escape`:

```bash
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/serve.ps1 -Port 8090
```

Open http://localhost:8090 in a browser. Use the device toolbar (phone size) for the intended layout.

## Gameplay

- Tap an arrow with a clear path and it flies off the board. Blocked arrows bounce, cost a move and a star.
- Every tap costs a move. 0 mistakes = 3 stars, up to 2 = 2 stars, otherwise 1.
- Quick successive taps build a combo. Score per arrow = 10 x combo (capped at x10). Key arrows give +50.
- 3 hints per level. Restart any time.

**Tap budget.** Levels 1-4 give a few spare taps (3, 3, 2, 1). From level 5 on the budget is strict: exactly the taps a perfect run needs (one per arrow, two per frozen arrow) **minus the refunds of the bonus arrows on the board**. A level with 5 arrows and one +1 bonus arrow starts with 4 taps; firing the bonus arrow gives the fifth. The generator replays its own solution to make sure the player never runs dry before reaching a bonus arrow (it drops the badge from late bonus arrows otherwise). A blocked tap or an unneeded spin eats the budget, so the only spare taps come from the "5 more moves" offer and power-ups. The daily challenge is strict as well. Defined in `slackFor()`, `budgetFor()` and `budgetOk()` in `www/js/levelgen.js`.

**Mechanic rollout.** Chapter 1 teaches one mechanic at a time (`FIRST_LEVEL` in `levelgen.js`), and the level that introduces one is guaranteed to contain it:

| Level | New |
|---|---|
| 1-4 | Tutorial: tapping, blocked arrows, moves and stars, combos |
| 5 | Bonus arrows (+1/+2 taps), strict budget starts |
| 6 | Frozen arrows |
| 8 | Stones |
| 10 | Boss core (every 10th level) |
| 11 | Key and locks |
| 13 | Spinners |
| 15 | Bomb arrows |
| 17 | Hidden arrows |
| 19 | Warp portals |

Later chapters each push one signature mechanic hard and mix in the rest at lower rates (`www/js/chapters.js`): Ocean bigger boards and bonus arrows, Frost ice, Canyon stones, Candy keys, Jungle bombs, Lava spinners, Night hidden arrows, Neon portals on every board, Galaxy everything.

**Keeping it fresh.** Inside a chapter the difficulty is a wave rather than a straight ramp (`curveT()` in `levelgen.js`): it climbs to the first boss at level 10, eases off for two breather levels, then climbs again to the chapter boss. Four levels per chapter are **flavour levels** (`FLAVOURS`, `levelFlavour()`): Ice Age, Bomb Party, Lockdown, Blackout, Spin Cycle, Stone Maze, Warp Zone and Tight Squeeze push one mechanic the player already knows to the extreme. They carry a gold badge on the level map and their name on the level banner, and pay 10 extra coins on the first clear. Every fifth level that is not a boss opens a **milestone chest** on its first clear: 60 coins and one power-up charge (Hammer, Rotate, Ghost in turn). Boss levels keep their own rewards.

**First-time guides.** The first time a tile type (or the boss core) appears, and the first time a power-up is unlocked or tapped, a small yellow banner in the coach style slides in at the top of the board (icon, name, one line) with a "Got it" button. The board stays playable; for a new tile type the tutorial coach waits for "Got it", while a power-up banner is purely informational: the power-up works at once and the banner closes itself after a few seconds. Each banner shows only once (seen flags are stored in the save as `seenObstacles`). Texts live in `GUIDES` in `www/js/main.js`.

Daily challenge: one board per calendar day whose difficulty follows the player's progress. It uses the curve of the chapter the player is on (board size, density and mechanics), nudged slightly harder with a strict budget, and is identical for everyone in the same chapter that day. Streak counter and shareable result.

## Meta game (home screen)

- **Coins**: start with 200. Earned on every win (20 + 10 per star, +20 first clear, combo and win-streak bonuses, +100 for finishing a chapter, 100 + 15 per star for the daily). Spent on extra hints (30 each after the 3 free ones) and "5 more moves" when out of moves (50).
- **Daily login reward**: a 7-day calendar (50, 60, 70, 80, 100, 120, 200 coins) with a login streak shown in the top bar.
- **Daily card**: live countdown to the next puzzle, done state with stars, daily streak.
- **Themes**: a shop (palette button on the home bar, or Settings > Themes) with six looks. Classic and Deep Ocean are free; Halloween (250), Candy Pop (300), Neon Night (400) and Golden Luxe (500) are locked until bought with coins. Switching is instant, even mid-level. A theme restyles backgrounds, buttons, cards, the board slab, tile colours, chevron colour and the shapes drifting behind the home screen. Definitions live in `www/js/themes.js`.
- **Trophies**: stats grid (levels, stars, coins, login streak, best run, dailies, perfect clears, play time) and 24 achievements that pay coins when unlocked.
- Win screen shows the reward breakdown with a coin count-up; achievement toasts follow.

## Graphics

Everything is 2D canvas, drawn to look 3D: tiles are extruded blocks (lit top face, dark front face, soft drop shadow, gloss and bevel) rendered once per chapter palette into cached sprites, sitting in recessed slots on a raised slab. Tiles drop in on spawn, lift before they fly (the flight is paced so the trail is visible), and the UI buttons have a pressable 3D side.

App icon: `www/icon.svg` is the master. `www/icons/icon-512.png` and `icon-192.png` are exported from it (open `/tools/icon.html` while serving to re-export at any size). It shows the real game: a tile board with one arrow escaping.

## Animation and performance notes

- Home: arrow tiles drift up behind the logo, elements rise in on every visit, the Play button breathes, the daily PLAY tag pulses.
- Screens zoom or slide in; level buttons pop in with a stagger and the current level pulses.
- In play: a level-title banner, tiles drop in, a light sweep crosses the board every 7 s, the last remaining arrow pulses, combo and score popups, red flash and shake on mistakes.
- Win: star sparks, reward breakdown, coin count-up, coins fly to the balance, an achievement banner slides in from the top.
- The canvas loop parks itself when nothing is moving (zero CPU while the player thinks) and wakes on input. The slab, slots, tiles, spinner rings and link badges are cached sprites; device pixel ratio is capped at 2 and tile size at 88 px.
- Old WebViews: the scripts use optional chaining, so the floor is Android System WebView based on Chrome 80 (early 2020; auto-updated through Play on Android 7+), and `inset`/`aspect-ratio` have CSS fallbacks. `prefers-reduced-motion` disables the ambient animations.
- Android back button: screens and overlays push a history entry, so Back returns to Home instead of closing the app (Capacitor's default back handling navigates history).

## Audio

All audio is synthesized with the Web Audio API, no files (same approach as the water-sort game). Sound effects are short oscillator and noise bursts for every action (fly, combo pitch rise, blocked, ice, lock, unlock, spin, reveal, bomb, melt, lock pop, portal in and out, win, lose, stars, UI taps). Background music is procedural with one short song per chapter (`SONGS` in `www/js/audio.js`), played by a small synth band: a detuned pad, a bass line, a lead that plays a four-bar phrase and light percussion, all through a soft delay and a compressor. Each song picks a key, scale, chord progression, instruments and patterns for its world: Meadow a sunny marimba, Ocean slow lydian bells with a long echo, Frost sparse glassy bells, Canyon a dusty plucked guitar over a slow stomp, Candy bouncy chiptune, Jungle syncopated marimba over hand percussion, Lava a low pulsing saw with a heavy stomp, Night a music-box lullaby, Neon square-wave synthwave with a four-on-the-floor kick, Galaxy wide lydian pads with a singing lead. Music plays during levels only, ducks under the win and lose jingles, and pauses when the app is in the background. Sound, Music, Vibration and Background effects each have a switch in Settings (Background effects off, or automatically on phones with few cores or little memory, hides the particle layers and the costliest scenery animations while keeping the silhouettes) (gear button on the home screen and in-game HUD), along with a two-tap Reset progress. The shop is reached from the home bar only.

## Project layout

```
arrow-escape/
  www/                 the game: this folder alone ships inside the Android app
    index.html         screens, overlays, icon sprite
    css/style.css      styling and animations
    js/                game code (see below)
    icon.svg, icons/   app icon master and PNG exports; manifest.json
  docs/                BUILD_APK.md (build on a PC), PUBLISHING.md (Play Store + AdMob),
                       GO_LIVE.md (every code change once you have the AdMob ids)
  scripts/serve.ps1    local dev server (no installs needed)
  tools/               developer pages: icon export, store image generator
  assets/store/        Play Store screenshots and feature graphic
  package.json         Capacitor + AdMob plugin for the Android build
  capacitor.config.json
```

Game code in `www/js`:

- `www/index.html` - screens (home, level select, game), overlays, coach banner
- `www/css/style.css` - UI styling and animations
- `www/js/main.js` - app flow, moves, stars, combo, score, tutorial coach, daily, save
- `www/js/board.js` - canvas board, input, mechanics, animations, particles
- `www/js/levelgen.js` - reverse-solve level generator (seeded) and daily generator
- `www/js/chapters.js` - chapter themes, intro cards and difficulty curve
- `www/js/audio.js` - synthesized sound effects
- `www/js/storage.js` - localStorage save (stars, scores, intros, daily, coins, themes)
- `www/js/themes.js` - theme definitions; `www/js/ads.js` - AdMob wiring
- `www/js/scenery-assets.js`, `meadow-scenery.js`, `ocean-scenery.js`, `chapter-scenery.js` - layered animated chapter scenery (see above)

Debug helpers in the browser console: `__arrow.startLevel(n)`, `__arrow.startDaily()`, `__arrow.Save`, `__arrow.dev.unlockAll()`.

**Tester mode** (for checking the build on a phone): open Settings and tap the "Settings" title 7 times within 3 seconds. The save gets 10,000 coins, every theme and arrow trail, all three power-ups with 25 charges each, and all 200 levels open (stars stay as earned). It is a hidden gesture, not a visible option; remove the `devUnlockAll` call in `www/js/main.js` before a public release if you do not want it in the shipped game.

## Store images

`assets/store/` holds the Play Store listing art: six phone screenshots (1080x1920) and the feature graphic (1024x500). They are generated from the real game renderer by `tools/store.html`: open `http://localhost:8090/tools/store.html` while the game is being served and press Save (or use the download links) to regenerate after any visual change. Nothing in `tools/` or `assets/` ships in the app; only `www/` does.

## Ads

AdMob through `@capacitor-community/admob`, wired in `www/js/ads.js`: a bottom banner (the layout reserves its height), an interstitial only on Next after a win with caps (every 3 wins, 2.5 min gap, not before level 6), and three opt-in rewarded videos (+5 moves, a free hint, double daily reward) that sit beside the coin options. No test ads anywhere: the live AdMob unit ids are in `ads.js` and the AdMob App ID goes in the Android manifest. In a plain browser the rewarded buttons simply grant their reward so flows can be developed without ads. See [docs/PUBLISHING.md](docs/PUBLISHING.md) for the AdMob and Play Console steps.

**Flight trails.** Every flying tile carries one trail container anchored at its centre and rotated with the flight direction, so the trail always streams out of the tile's back edge. The default trail is three tile-coloured speed lines with a glow; the cosmetics add their own particles born at the back edge: Starlight gold speed lines with a shower of tiny gold specks and sparkles, Flame three big flickering tongues of smokeless fire with two waves of embers, Sakura tumbling petals, Neon three lightning bolts with sparks, Cosmic a wide violet nebula plume with a bright core, a spinning orbit ring, blue stars and dim blue dust (no lines, no gold, so it reads nothing like Starlight). All of it is CSS in `www/css/style.css` (section FLIGHT TRAILS) with the markup built in `getTrailDecor()` in `www/js/board.js`.

**Board shapes.** Boards are not always rectangles: `SHAPES` in `www/js/levelgen.js` cuts cells away (Notched corners, Diamond, Cross, Zigzag). A cut cell is simply the edge of the board, so an arrow flying into it has escaped, and the panel is drawn as the union of the remaining cells. Chapter 1 shapes only its two bosses; from chapter 2 a few levels per chapter are shaped, more as the chapters go on, and every boss level is shaped. The shape name shows in the level HUD.

**Hammer.** The Hammer shatters an arrow where it stands (shards, no flight); on a frozen or locked arrow it only breaks the ice or the lock, and it never touches the key. A hammered bonus arrow still refunds its taps, and hammering the last arrow wins the level.

## Android

See [docs/BUILD_APK.md](docs/BUILD_APK.md) for the full step-by-step: moving the folder to a computer that can install Node.js and Android Studio, creating the Capacitor Android project, building the debug APK, installing it on a phone, icon and portrait setup, and the signed release bundle for Google Play.

## Features added in the Google AI Studio round (November 2026)

The AI Studio pass added a layer of content on top of the original game; it was promoted from the Android build copy into `www/` and then fixed (see below).

- **Power-ups**: Hammer (shatter a tile), Rotate (turn an arrow) and Ghost (phase through a blocker), shown in a dock above the action buttons. Charges come from the Star Vault, boss rewards and the coin shop.
- **Star Vault**: milestone rewards for total stars (unlocks each power-up with charges and coins).
- **Boss levels** every 10th level: a bigger board with a crowned core arrow that must be cleared last, a boss banner and a victory card with power-up rewards.
- **New tile types**: bonus arrows (numbered badge, refund +1/+2 moves), bomb arrows (3x3 blast in which every tile reacts its own way: plain arrows are cleared, frozen arrows only lose their ice, hidden arrows are revealed, locked arrows lose their padlock, spinners whirl a full turn, stones break, bombs chain, bonus arrows are fired with their taps refunded, and keys, boss cores and portals are untouched; everything two cells out rattles, each hit tile plays its own sound, with a flash, a double shockwave and a heavy haptic thump), warp portals (an arrow collapses into one gate with a burst and shockwave, then, a beat later, pops out of its twin with a second burst and shockwave, holds at the gate for an instant and flies on the same way at normal arrow speed; distinct in and out sounds). Mechanic rollout by chapter: Meadow arrows + bonus, Ocean bigger boards, Frost ice, Canyon stones, Candy keys, Jungle bombs, Lava spinners, Night hidden arrows, Neon portals, Galaxy everything.
- **First-time guides**: the AI's inline obstacle banner became the once-only coach-style guide banner described above, and it now also covers the boss core and the three power-ups.
- **Chapter transitions**: a full-screen scenic stage (three layered silhouettes, floating particles, a chapter card with the chapter badge, icon and one-line hook) covers the screen while the next chapter loads. Each chapter has its own motion in `www/css/style.css` (`motion-*`): Meadow hills rise, Ocean rolls in with a swell, Frost creeps down, Canyon sweeps across like a dust storm, Candy bounces up, Jungle closes like a canopy from both sides, Volcano erupts with a shake and flash, Night falls slowly with twinkling stars, Neon powers on like a CRT screen (expands from a thin line, collapses to a line on exit), Galaxy opens like an iris from the centre and closes back to a point. Particles follow the theme (bubbles rise, snow and leaves fall, dust blows, embers shoot up, stars twinkle). Tap anywhere to skip. To keep it smooth on phones, the scenery under the stage pauses while the transition runs and is not rendered at all while the stage covers the screen (that is when the next level and its scenery are built), the chapter card uses a thin ring instead of a large blurred glow, and lite mode (Settings > Background effects off) drops the particles and the per-layer motion. Every exit carries the stage fully off-screen (or to zero opacity) before the overlay hides, particles and crest sway keep running through the exit, and only transform, opacity and clip-path animate with no backdrop blur, so it stays smooth on low-end phones.
- **Layered scenery** behind the board and level map, one module per chapter style, all mounted into the same three layers (far, mid, foreground): `www/js/meadow-scenery.js` (chapter 1: sun glow, drifting clouds, floating pollen lights, butterflies, birds, dandelion seeds, swaying grass and wildflowers), `www/js/ocean-scenery.js` (chapter 2: light rays, kelp, a fish school, jellyfish, five fish, bubbles, a reef strip with coral, shells, a starfish, an anchor and a crab) and `www/js/chapter-scenery.js` for the rest: Frost (aurora ribbons, ice peaks, falling snowflakes, dripping icicles, snow-capped pines, glinting snow), Canyon (desert sun and heat haze, layered mesas, a circling hawk, rolling tumbleweed, dust, a blooming saguaro, rocks, dry grass), Candy (striped hills, cotton-candy clouds, falling sweets and lollipops, gum bubbles, frosting drips, lollipop trees, candy canes, breathing gumdrops), Jungle (light shafts, canopy, fireflies, falling leaves, a bird, hanging vines with swaying leaves, monstera leaves, ferns), Lava (a volcano with a pulsing crater and ash, rising embers and smoke, basalt columns with glowing cracks, magma drips, a bubbling lava pool), Night (twinkling stars, a glowing crescent moon, a shooting star, bats, fog, pines, a swinging lantern, glowing mushrooms), Neon (a scrolling perspective grid, a skyline with blinking windows, data streaks, drones, pulsing neon chevrons, circuit traces with travelling pulses, holographic pillars) and Galaxy (starfield, drifting nebulae, a turning spiral galaxy, a ringed planet, comets, tumbling asteroids, a satellite, a planet horizon, a beacon). The AI Studio inline foreground items are archived in `archive/aistudio/foregrounds-v1.js`. All sprites live in `www/js/scenery-assets.js` as small SVG data URIs drawn in the game palette (navy, blue, cyan and gold for Ocean; mint, green and gold for Meadow) with one soft gloss highlight each, no outlines or cartoon faces. The creatures are animated inside the SVG with SMIL (`animateTransform`, which also runs inside `<img>`): fish wag their tails and flutter their fins, the ray flaps, the crab works its claws and legs, butterflies and birds beat their wings, and every swimmer or flyer also bobs on its track. Kelp fronds, grass tufts and flowers are inline SVG with leaves, blades and petals that move one by one on top of the whole-plant CSS sway. All of it goes static under the system "reduce motion" setting. The AI Studio originals are archived under `archive/aistudio/ocean-assets-v1/`.
- **Cosmetics shop**: arrow trails and effects bought with coins, alongside themes.
- **Offline banner** and reconnection handling for ads.

Fixes applied after the import: the move budget made deliberate (forgiving on levels 1-4, strict from level 5; the AI copy was strict everywhere including the tutorial), mechanics moved to their chapters, levels made deterministic again, every emoji replaced by sprite icons, the encrypted save vault replaced by plain JSON (same API, 200 starting coins), Google test ad ids and the ad test-mode panel removed, fish lanes kept clear of the HUD, bottom layout tightened, AI Studio scaffolding archived under `archive/aistudio/`, previous `www/` kept under `archive/www_before_aistudio/`.
