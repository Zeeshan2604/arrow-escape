# ArrowEscape Mechanics, Obstacles & UI Enhancements (Completed)

All 10 enhancement items requested for ArrowEscape have been implemented and verified.

---

### Summary of Completed Enhancements

1. **4-Sided Key Arrow Blockade**:
   - Golden Key arrows now only generate in strictly interior positions where all 4 cardinal neighbors (North, South, East, West) are occupied by tiles at level start. Players must clear surrounding arrows before unlocking and launching the key.

2. **Removed Theme Button from Level Screen**:
   - The theme palette button was removed from the `#screen-game` in-game HUD top bar.

3. **Relocated Theme Button on Home Screen**:
   - The theme button is now positioned directly adjacent to the settings gear button on the right edge of `.home-top`, while streak and coins remain cleanly grouped on the left.

4. **Theme-Adaptive Chapter Change Sparkles**:
   - The fullscreen chapter transition animation (`playChapterSparkleFX`) now samples the active game theme's CSS custom properties (`--star`, `--accent`, `--primary`, `--primary2`, `--accent2`, `#ffffff`) for all star shapes, rings, and ray bursts.

5. **Coins Counter Below Score Counter**:
   - In `#screen-game`, `.hud-left` stacks `#score-pill` and `#game-coins` vertically in a compact, readable column.

6. **Centered Stars in Game HUD**:
   - `.hud-row` uses a balanced 3-column grid (`1fr auto 1fr`) where `#hud-stars` is horizontally centered.

7. **Zero-Slack Tap Count Tuning**:
   - Tap count decreases from early tutorial levels down to the exact minimal taps required to solve the puzzle (`slack: 0` for level 5+).

8. **Faster & Richer Obstacle Progression**:
   - **Level 4**: Frozen Arrows (Ice)
   - **Level 6**: Stones (Indestructible obstacles)
   - **Level 8**: Bonus Tap Numbered Arrows
   - **Level 10**: Golden Key & Padlocks (4-sided surrounded key)
   - **Level 12**: Spinners (90° rotating arrows)
   - **Level 14**: Fog (Hidden arrows revealed on neighbor launch)
   - **Level 16+**: High-density multi-obstacle combinations

9. **Non-Intrusive Obstacle Tutorial Floating Card**:
   - When any obstacle appears for the first time, a floating glass card appears at the top of the board with the obstacle icon, title, short rule description, and a "Got It" dismiss button. Tapping the button or interacting with the board dismisses it smoothly, and `Save.get().seenObstacles` prevents repeated interruptions.

10. **Numbered Bonus Tap Arrows (1 & 2)**:
    - Numbered arrows with badge "1" or "2" are placed with blocking paths at puzzle start.
    - When cleared, they grant +1 or +2 extra moves directly into `game.moves`, animate a `+1 Tap` / `+2 Taps` floater, bump the moves counter, and play a celebratory chime.
