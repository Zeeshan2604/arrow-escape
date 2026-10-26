import { makeRng } from './rng.js';
import { CHAPTERS, LEVELS_PER_CHAPTER, chapterOf, indexInChapter } from './chapters.js';

// Directions: 0 up, 1 right, 2 down, 3 left
export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];

// Cell kinds
export const EMPTY = 0, ARROW = 1, STONE = 2;

// Walk from (x,y) in direction d. Returns { clear, blocker, len } where
// blocker is the index of the first occupied cell, len is cells travelled.
export function tracePath(grid, w, h, x, y, d) {
  let cx = x + DX[d], cy = y + DY[d], len = 0;
  while (cx >= 0 && cy >= 0 && cx < w && cy < h) {
    const c = grid[cy * w + cx];
    if (c && c.kind !== EMPTY) return { clear: false, blocker: cy * w + cx, len };
    len++;
    cx += DX[d]; cy += DY[d];
  }
  return { clear: true, blocker: -1, len };
}

export function neighborsOf(idx, w, h) {
  const x = idx % w, y = Math.floor(idx / w), out = [];
  for (let d = 0; d < 4; d++) {
    const nx = x + DX[d], ny = y + DY[d];
    if (nx >= 0 && ny >= 0 && nx < w && ny < h) out.push(ny * w + nx);
  }
  return out;
}

function lerp(a, b, t) { return a + (b - a) * t; }

// Difficulty parameters for a given global level number (1-based).
export function paramsFor(level) {
  const ci = chapterOf(level);
  const ch = CHAPTERS[ci];

  // Tier 1: First 4 rounds (1-4) on a 3x3 grid.
  // Levels 1-3 are easy (learning basic mechanics, tutorial-assisted).
  // Level 4 is medium difficult (6 arrows out of 9 cells, Ice obstacle introduced!).
  if (level >= 1 && level <= 4) {
    if (level === 1) {
      return {
        chapter: 0,
        w: 3, h: 3,
        arrows: 3,
        ice: 0, stones: 0, lock: 0, link: 0, spin: 0, fog: 0, bonus: 0,
        slack: 3,
        bias: 0.2,
        tutorial: true, // picks candidate with max free arrows
      };
    } else if (level === 2) {
      return {
        chapter: 0,
        w: 3, h: 3,
        arrows: 4,
        ice: 0, stones: 0, lock: 0, link: 0, spin: 0, fog: 0, bonus: 0,
        slack: 2,
        bias: 0.35,
        tutorial: true, // picks candidate with straightforward paths
      };
    } else if (level === 3) {
      return {
        chapter: 0,
        w: 3, h: 3,
        arrows: 4,
        ice: 0, stones: 0, lock: 0, link: 0, spin: 0, fog: 0, bonus: 0,
        slack: 1,
        bias: 0.45,
        tutorial: true,
      };
    } else {
      // Level 4: Medium difficult on 3x3 with Ice mechanic!
      return {
        chapter: 0,
        w: 3, h: 3,
        arrows: 6,      // 6 arrows on 3x3
        ice: 0.35,      // First frozen arrow obstacle!
        stones: 0, lock: 0, link: 0, spin: 0, fog: 0, bonus: 0,
        slack: 1,
        bias: 1.0,      // deeper interlocking paths
        tutorial: false,
      };
    }
  }

  // Tier 2: Levels 5-9 on a 4x4 grid. Rapid difficulty ramp & obstacle introduction.
  // Tap count is minimal taps required to solve (slack = 0).
  if (level >= 5 && level <= 9) {
    const t = (level - 5) / 4; // 0..1 across levels 5, 6, 7, 8, 9
    const arrows = Math.round(lerp(7, 10, t)); // 7, 8, 9, 10, 10 arrows on 4x4
    const bias = lerp(0.8, 1.2, t);
    const stones = level >= 6 ? (level >= 9 ? 2 : 1) : 0; // Stones appear on Level 6!
    const bonus = level >= 8 ? 0.35 : 0; // Numbered bonus tap arrows on Level 8!
    const ice = level >= 6 ? 0.25 : 0.2;
    return {
      chapter: 0,
      w: 4, h: 4,
      arrows,
      ice,
      stones,
      lock: 0, link: 0, spin: 0, fog: 0, bonus,
      slack: 0, // exact minimal taps required!
      bias,
      tutorial: false,
    };
  }

  // Tier 3: Levels 10-17 on a 5x5 grid.
  // Keys/Locks on lvl 10 (key arrow blocked from all 4 sides), Spinners on lvl 12, Fog on lvl 14.
  if (level >= 10 && level <= 17) {
    const t = (level - 10) / 7; // 0..1 across levels 10 to 17
    const arrows = Math.round(lerp(12, 17, t)); // 12 to 17 arrows on 5x5
    const bias = lerp(0.9, 1.35, t);
    const stones = level >= 13 ? 2 : 1;
    const lock = (level >= 10 && level !== 12 && level !== 14) ? 0.25 : (level >= 15 ? 0.22 : 0);
    const spin = level >= 12 ? 0.22 : 0;  // Spinners from Level 12!
    const fog = level >= 14 ? 0.22 : 0;   // Fog from Level 14!
    return {
      chapter: 0,
      w: 5, h: 5,
      arrows,
      ice: 0.22,
      stones,
      lock,
      link: 0,
      spin,
      fog,
      bonus: 0.35,
      slack: 0, // exact minimal taps required!
      bias,
      tutorial: false,
    };
  }

  // Tier 4: Levels 18-25 on a 6x6 grid. Complex multi-obstacle combinations.
  if (level >= 18 && level <= 25) {
    const t = (level - 18) / 7; // 0..1 across levels 18 to 25
    const arrows = Math.round(lerp(18, 24, t)); // 18 to 24 arrows on 6x6
    const bias = lerp(1.15, 1.55, t);
    return {
      chapter: ci,
      w: 6, h: 6,
      arrows,
      ice: 0.25,
      stones: 2,
      lock: 0.22,
      link: 0,
      spin: 0.22,
      fog: 0.2,
      bonus: 0.35,
      slack: 0, // exact minimal taps required!
      bias,
      tutorial: false,
    };
  }

  // Tier 5: Levels 26+ scale through chapters with full mechanics and 6x6, 7x7, 8x8 boards
  const t = indexInChapter(level) / (LEVELS_PER_CHAPTER - 1);
  const size = Math.round(lerp(ch.size[0], ch.size[1], t));
  const density = lerp(ch.density[0], ch.density[1], t);
  const ramp = Math.min(1, 0.5 + t);
  return {
    chapter: ci,
    w: size,
    h: size,
    arrows: Math.max(16, Math.round(size * size * density)),
    ice: (ch.ice || 0) * ramp,
    stones: ch.stone ? Math.round(lerp(Math.max(1, ch.stone - 2), ch.stone, t)) : 0,
    lock: (ch.lock || 0) * ramp,
    link: 0,
    spin: (ch.spin || 0) * ramp,
    fog: (ch.fog || 0) * ramp,
    bonus: 0.35,
    slack: 0, // exact minimal taps required!
    bias: ch.bias,
    tutorial: false,
  };
}

const plain = c => c && c.kind === ARROW && !c.ice && !c.key && !c.lock && !c.bonus && !c.link && !c.spin && !c.fog;

// Build one candidate by placing arrows in REVERSE solve order.
// Each new arrow must have a clear path given the arrows already placed, so
// removing them in the opposite order is always a valid solution.
function buildCandidate(p, rng) {
  const { w, h } = p;
  const grid = new Array(w * h).fill(null);

  // Stones first: permanent obstacles.
  let placedStones = 0, tries = 0;
  while (placedStones < p.stones && tries++ < 100) {
    const x = rng.int(1, w - 2), y = rng.int(1, h - 2); // keep stones off the rim
    const i = y * w + x;
    if (!grid[i]) { grid[i] = { kind: STONE }; placedStones++; }
  }

  const order = []; // reverse order of placement -> forward solution
  for (let n = 0; n < p.arrows; n++) {
    const candidates = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (grid[y * w + x]) continue;
        for (let d = 0; d < 4; d++) {
          const r = tracePath(grid, w, h, x, y, d);
          if (r.clear) candidates.push({ x, y, d, len: r.len });
        }
      }
    }
    if (!candidates.length) break;
    // Weighted pick: longer paths are more likely to get blocked by later
    // placements, which makes the final board more interlocked.
    let total = 0;
    const weights = candidates.map(c => { const wgt = Math.pow(c.len + 1, p.bias); total += wgt; return wgt; });
    let r = rng.next() * total, pick = candidates[0];
    for (let i = 0; i < candidates.length; i++) { r -= weights[i]; if (r <= 0) { pick = candidates[i]; break; } }
    grid[pick.y * w + pick.x] = { kind: ARROW, dir: pick.d, ice: 0, key: 0, lock: 0, link: 0, spin: 0, fog: 0, bonus: 0 };
    order.push(pick.y * w + pick.x);
  }

  // forward = the guaranteed solution order (index 0 fires first).
  const forward = order.slice().reverse();
  const n = forward.length;
  const solIdx = new Map(forward.map((idx, k) => [idx, k]));
  let iceCount = 0;

  // Ice: never on the first two arrows of the solution.
  if (p.ice > 0) {
    for (let k = 2; k < n; k++) if (rng.chance(p.ice)) { grid[forward[k]].ice = 1; iceCount++; }
    if (iceCount === 0 && n > 2) { grid[forward[n - 1]].ice = 1; iceCount++; }
  }

  // Key & locks: the key arrow MUST be blocked/surrounded from all four sides (N, S, E, W)
  // at the start so user has to first move the other arrows to unlock/move the key arrow!
  let keyPlaced = false;
  if (p.lock > 0 && n >= 8) {
    // Collect all candidates in forward solution that are strictly interior (1 <= x <= w-2, 1 <= y <= h-2)
    // and have all 4 cardinal neighbors (up, down, left, right) occupied in grid at level start!
    const fourSidedCandidates = [];
    for (let k = 1; k < n - 2; k++) {
      const idx = forward[k];
      const x = idx % w, y = Math.floor(idx / w);
      if (x >= 1 && x <= w - 2 && y >= 1 && y <= h - 2) {
        const up = (y - 1) * w + x;
        const down = (y + 1) * w + x;
        const left = y * w + (x - 1);
        const right = y * w + (x + 1);
        if (grid[up] && grid[down] && grid[left] && grid[right]) {
          fourSidedCandidates.push({ k, idx });
        }
      }
    }

    if (fourSidedCandidates.length > 0) {
      const pick = fourSidedCandidates[rng.int(0, fourSidedCandidates.length - 1)];
      const keyK = pick.k;
      const keyCell = grid[forward[keyK]];
      if (keyCell.ice) { keyCell.ice = 0; iceCount--; }
      keyCell.key = 1;
      keyPlaced = true;
      let lockCount = 0;
      for (let k = keyK + 1; k < n; k++) {
        const c = grid[forward[k]];
        if (plain(c) && rng.chance(p.lock)) {
          c.lock = 1;
          lockCount++;
        }
      }
      if (lockCount === 0 && keyK + 1 < n) {
        const c = grid[forward[keyK + 1]];
        if (plain(c)) c.lock = 1;
      }
    }
  }

  // Bonus tap numbered arrows (badge 1 gives +1 tap, badge 2 gives +2 taps).
  // These arrows MUST be blocked by other arrows at level start so the user has to clear blockers first!
  if ((p.bonus > 0 || p.link > 0) && n >= 6) {
    const blockedCandidates = [];
    for (let k = 1; k < n; k++) {
      const idx = forward[k];
      const c = grid[idx];
      if (plain(c)) {
        const x = idx % w, y = Math.floor(idx / w);
        const r = tracePath(grid, w, h, x, y, c.dir);
        if (!r.clear) {
          blockedCandidates.push(idx);
        }
      }
    }

    const maxBonus = Math.min(2, Math.max(1, Math.floor(n / 8)));
    let placed = 0;
    while (blockedCandidates.length > 0 && placed < maxBonus) {
      const pickIdx = rng.int(0, blockedCandidates.length - 1);
      const idx = blockedCandidates.splice(pickIdx, 1)[0];
      const c = grid[idx];
      const val = rng.chance(0.6) ? 1 : 2; // badge 1 (+1 tap) or badge 2 (+2 taps)
      c.bonus = val;
      c.link = val; // for badge rendering
      placed++;
    }
  }

  // Spinners: rotating never changes occupancy, so the solution stays valid.
  if (p.spin > 0) {
    for (let k = 1; k < n; k++) {
      const c = grid[forward[k]];
      if (plain(c) && rng.chance(p.spin)) c.spin = 1;
    }
  }

  // Fog: hidden arrows must have a neighbour that fires earlier in the solution.
  if (p.fog > 0) {
    for (let k = 3; k < n; k++) {
      const idx = forward[k], c = grid[idx];
      if (!plain(c) || !rng.chance(p.fog)) continue;
      const ok = neighborsOf(idx, w, h).some(nb => grid[nb] && grid[nb].kind === ARROW && solIdx.get(nb) < k);
      if (ok) c.fog = 1;
    }
  }

  // Count arrows that are free at the start (fewer = harder).
  let free = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = grid[y * w + x];
    if (c && c.kind === ARROW && !c.lock && tracePath(grid, w, h, x, y, c.dir).clear) free++;
  }
  return { grid, w, h, arrows: n, iceCount, free, solution: forward, keyPlaced };
}

function generate(p, seed, label) {
  const rng = makeRng(seed);
  const tries = p.lock > 0 ? 30 : 16;
  let best = null;
  let fallback = null;
  for (let i = 0; i < tries; i++) {
    const c = buildCandidate(p, rng);
    if (!fallback || c.arrows > fallback.arrows) fallback = c;
    if (c.arrows < p.arrows * 0.75) continue; // too sparse, retry
    if (p.lock > 0 && !c.keyPlaced) continue; // prefer candidates with key blocked on all 4 sides
    if (!best) { best = c; continue; }
    // Early levels: easiest (most free arrows). Otherwise: hardest.
    if (p.tutorial ? c.free > best.free : c.free < best.free) best = c;
  }
  if (!best) best = fallback || buildCandidate(p, rng);
  const moves = Math.max(best.arrows, best.arrows + best.iceCount + (p.slack || 0));
  return { ...label, chapter: p.chapter, w: best.w, h: best.h, grid: best.grid, moves, arrows: best.arrows, iceCount: best.iceCount, solution: best.solution };
}

export function generateLevel(level, seed = null) {
  const p = paramsFor(level);
  // Fresh dynamic seed for every play, retry, and replay unless an explicit seed is provided
  const actualSeed = (seed !== null && seed !== undefined)
    ? (seed >>> 0)
    : (((Math.random() * 0xFFFFFFFF) ^ (Date.now() & 0xFFFFFFFF) ^ (level * 2654435761)) >>> 0);
  return generate(p, actualSeed, { level, seed: actualSeed });
}

// Daily challenge: scales with the player's progress. It uses the difficulty
// curve of the level the player is on (so only mechanics they have met appear),
// nudged a little harder, and is identical for every player in the same
// chapter on the same day.
export function generateDaily(dateKey, playerLevel = 1) {
  // Use the midpoint of the player's chapter so everyone in that chapter gets the same board.
  const ci = chapterOf(Math.max(1, Math.min(200, playerLevel)));
  const base = paramsFor(ci * LEVELS_PER_CHAPTER + 11);
  const size = Math.max(5, base.w);
  const p = {
    ...base,
    w: size, h: size,
    arrows: Math.max(10, Math.round(size * size * Math.min(0.88, (base.arrows / (base.w * base.h)) + 0.04))),
    slack: Math.max(1, base.slack - 1),
    bias: base.bias + 0.3,
    tutorial: false,
  };
  let seed = 0x1234567 + base.chapter * 7919;
  for (const ch of dateKey) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
  return generate(p, seed, { level: 0, daily: dateKey, tier: base.chapter });
}
