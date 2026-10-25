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

Mechanics by chapter:

| Chapter | New idea |
|---|---|
| 1 Meadow | Guided tutorial on levels 1-5 |
| 2 Ocean | Bigger boards, fewer spare moves |
| 3 Frost | Frozen arrows: first tap cracks the ice |
| 4 Canyon | Stones: permanent obstacles |
| 5 Candy | Keys and locks: fire the golden key to unlock |
| 6 Jungle | Linked arrows: numbered pairs fly together |
| 7 Lava | Spinners: rotate a quarter turn when blocked |
| 8 Night | Hidden arrows: revealed when a neighbour flies |
| 9 Neon | Everything together, 2 spare moves |
| 10 Galaxy | Everything together, 1 spare move |

Daily challenge: one board per calendar day whose difficulty follows the player's progress. It uses the curve of the level the player is on (board size, density, spare moves and only the mechanics they have already met), nudged slightly harder, and is identical for everyone in the same chapter that day. Streak counter and shareable result.

## Meta game (home screen)

- **Coins**: start with 200. Earned on every win (20 + 10 per star, +20 first clear, combo and win-streak bonuses, +100 for finishing a chapter, 100 + 15 per star for the daily). Spent on extra hints (30 each after the 3 free ones) and "5 more moves" when out of moves (50).
- **Daily login reward**: a 7-day calendar (50, 60, 70, 80, 100, 120, 200 coins) with a login streak shown in the top bar.
- **Daily card**: live countdown to the next puzzle, done state with stars, daily streak.
- **Themes**: a shop (palette button on the home bar, or Settings > Themes) with six looks. Classic and Deep Ocean are free; Halloween (250), Candy Pop (300), Neon Night (400) and Golden Luxe (500) are locked until bought with coins. Switching is instant, even mid-level. A theme restyles backgrounds, buttons, cards, the board slab, tile colours, chevron colour and the shapes drifting behind the home screen. Definitions live in `www/js/themes.js`.
- **Trophies**: stats grid (levels, stars, coins, login streak, best run, dailies, perfect clears, play time) and 24 achievements that pay coins when unlocked.
- Win screen shows the reward breakdown with a coin count-up; achievement toasts follow.

## Graphics

Everything is 2D canvas, drawn to look 3D: tiles are extruded blocks (lit top face, dark front face, soft drop shadow, gloss and bevel) rendered once per chapter palette into cached sprites, sitting in recessed slots on a raised slab. Tiles drop in on spawn, lift before they fly, and the UI buttons have a pressable 3D side.

App icon: `www/icon.svg` is the master. `www/icons/icon-512.png` and `icon-192.png` are exported from it (open `/tools/icon.html` while serving to re-export at any size). It shows the real game: a tile board with one arrow escaping.

## Animation and performance notes

- Home: arrow tiles drift up behind the logo, elements rise in on every visit, the Play button breathes, the daily PLAY tag pulses.
- Screens zoom or slide in; level buttons pop in with a stagger and the current level pulses.
- In play: a level-title banner, tiles drop in, a light sweep crosses the board every 7 s, the last remaining arrow pulses, combo and score popups, red flash and shake on mistakes.
- Win: star sparks, reward breakdown, coin count-up, coins fly to the balance, an achievement banner slides in from the top.
- The canvas loop parks itself when nothing is moving (zero CPU while the player thinks) and wakes on input. The slab, slots, tiles, spinner rings and link badges are cached sprites; device pixel ratio is capped at 2 and tile size at 88 px.
- Old WebViews: no syntax newer than Chrome 84 in the scripts, and `inset`/`aspect-ratio` have fallbacks. `prefers-reduced-motion` disables the ambient animations.
- Android back button: screens and overlays push a history entry, so Back returns to Home instead of closing the app (Capacitor's default back handling navigates history).

## Audio

All audio is synthesized with the Web Audio API, no files (same approach as the water-sort game). Sound effects are short oscillator and noise bursts for every action (fly, combo pitch rise, blocked, ice, lock, unlock, spin, reveal, win, lose, stars, UI taps). Background music is procedural: a filtered chord pad, a soft bass, an arpeggio and, in later chapters, a shaker, scheduled bar by bar through a music bus. Five moods (calm, cool, bright, dark, space) map to chapter pairs. Music plays during levels only, ducks under the win and lose jingles, and pauses when the app is in the background. Sound, Music and Vibration each have a switch in Settings (gear button on the home screen and in-game HUD), along with a two-tap Reset progress.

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

Debug helpers in the browser console: `__arrow.startLevel(n)`, `__arrow.startDaily()`, `__arrow.Save`.

## Store images

`assets/store/` holds the Play Store listing art: six phone screenshots (1080x1920) and the feature graphic (1024x500). They are generated from the real game renderer by `tools/store.html`: open `http://localhost:8090/tools/store.html` while the game is being served and press Save (or use the download links) to regenerate after any visual change. Nothing in `tools/` or `assets/` ships in the app; only `www/` does.

## Ads

AdMob through `@capacitor-community/admob`, wired in `www/js/ads.js`: a bottom banner (the layout reserves its height), an interstitial only on Next after a win with caps (every 3 wins, 2.5 min gap, not before level 6), and three opt-in rewarded videos (+5 moves, a free hint, double daily reward) that sit beside the coin options. No test ads: on the phone ads stay off until your real AdMob unit ids are pasted into `ads.js`. On localhost only, a labelled simulator stands in for the rewarded and interstitial placements (the banner is not simulated). See [docs/PUBLISHING.md](docs/PUBLISHING.md) for the AdMob and Play Console steps.

## Android

See [docs/BUILD_APK.md](docs/BUILD_APK.md) for the full step-by-step: moving the folder to a computer that can install Node.js and Android Studio, creating the Capacitor Android project, building the debug APK, installing it on a phone, icon and portrait setup, and the signed release bundle for Google Play.
