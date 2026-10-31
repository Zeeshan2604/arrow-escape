import { makeRng } from './rng.js';
import { CHAPTERS, LEVELS_PER_CHAPTER, chapterOf, indexInChapter } from './chapters.js';

// Directions: 0 up, 1 right, 2 down, 3 left
export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];

// Cell kinds
export const EMPTY = 0, ARROW = 1, STONE = 2, PORTAL = 3;

// Walk from (x,y) in direction d. Returns { clear, blocker, len, warped, portalA, portalB } where
// blocker is the index of the first occupied cell, len is cells travelled.
export function tracePath(grid, w, h, x, y, d) {
  let cx = x + DX[d], cy = y + DY[d], len = 0;
  let warped = false, portalA = -1, portalB = -1;
  while (cx >= 0 && cy >= 0 && cx < w && cy < h) {
    const idx = cy * w + cx;
    const c = grid[idx];
    if (c) {
      if (c.kind === PORTAL && !warped && c.partner >= 0) {
        // Warp through portal A to partner position portal B and continue in same direction
        warped = true;
        portalA = idx;
        portalB = c.partner;
        const px = c.partner % w;
        const py = Math.floor(c.partner / w);
        cx = px + DX[d];
        cy = py + DY[d];
        len++;
        continue;
      }
      if (c.kind !== EMPTY) return { clear: false, blocker: idx, len, warped, portalA, portalB };
    }
    len++;
    cx += DX[d]; cy += DY[d];
  }
  return { clear: true, blocker: -1, len, warped, portalA, portalB };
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

// Boss titles per 10-level milestone
const BOSS_TITLES = {
  10: 'Core Sentinel',
  20: 'Grand Core Sentinel',
  30: 'Abyssal Titan',
  40: 'Leviathan Matrix',
  50: 'Frost Colossus',
  60: 'Glacial Overlord',
  70: 'Canyon Behemoth',
  80: 'Gilded Monarch',
  90: 'Candy Fortress',
  100: 'Primal Dreadnought',
};

// Difficulty parameters for a given global level number (1-based).
export function paramsFor(level) {
  const ci = chapterOf(level);
  const ch = CHAPTERS[ci];
  const isBoss = (level % 10 === 0);
  const bossTitle = BOSS_TITLES[level] || `Sector Guardian MK-${Math.floor(level / 10)}`;

  // CHAPTER 1 (Meadow, Levels 1-20): Pure Arrows + Locks in climax
  // Tier 1: Levels 1-4 on 3x3 grid
  if (level >= 1 && level <= 4) {
    if (level === 1) {
      return {
        chapter: 0,
        w: 3, h: 3,
        arrows: 3,
        ice: 0, stones: 0, lock: 0, link: 0, spin: 0, fog: 0, bonus: 0, bomb: 0, portal: 0,
        slack: 3,
        bias: 0.2,
        tutorial: true,
      };
    } else if (level === 2) {
      return {
        chapter: 0,
        w: 3, h: 3,
        arrows: 4,
        ice: 0, stones: 0, lock: 0, link: 0, spin: 0, fog: 0, bonus: 0, bomb: 0, portal: 0,
        slack: 2,
        bias: 0.35,
        tutorial: true,
      };
    } else if (level === 3) {
      return {
        chapter: 0,
        w: 3, h: 3,
        arrows: 4,
        ice: 0, stones: 0, lock: 0, link: 0, spin: 0, fog: 0, bonus: 0, bomb: 0, portal: 0,
        slack: 1,
        bias: 0.45,
        tutorial: true,
      };
    } else {
      return {
        chapter: 0,
        w: 3, h: 3,
        arrows: 5,
        ice: 1, stones: 0, lock: 0, link: 0, spin: 0, fog: 0, bonus: 0, bomb: 0, portal: 0,
        slack: 1,
        bias: 0.7,
        tutorial: true,
      };
    }
  }

  // Boss Level 10: Upscale grid to 5x5, dense interlocking cluster
  if (level === 10) {
    return {
      chapter: 0,
      w: 5, h: 5,
      arrows: 16,
      ice: 0,
      stones: 0,
      lock: 0,
      link: 0,
      spin: 0,
      fog: 0,
      bonus: 0.35,
      bomb: 0,
      portal: 0,
      boss: true,
      bossTitle: bossTitle,
      slack: 0,
      bias: 1.65,
      tutorial: false,
    };
  }

  // Tier 2: Levels 5-15 on 4x4 grid (Minimal moves slack: 0)
  if (level >= 5 && level <= 15) {
    const t = (level - 5) / 10;
    const arrows = Math.round(lerp(7, 12, t));
    const bias = lerp(0.85, 1.35, t);
    const bonus = level === 8 ? 1.0 : (level >= 8 ? 0.35 : 0);

    return {
      chapter: 0,
      w: 4, h: 4,
      arrows,
      ice: 0,
      stones: 0,
      lock: 0,
      link: 0,
      spin: 0,
      fog: 0,
      bonus,
      bomb: 0,
      portal: 0,
      boss: isBoss,
      bossTitle: isBoss ? bossTitle : null,
      slack: 0,
      bias,
      tutorial: level === 8,
    };
  }

  // Tier 3: Levels 16-20 on 5x5 grid (Level 20 Boss upscale to 6x6)
  if (level >= 16 && level <= 20) {
    if (level === 20) {
      return {
        chapter: 0,
        w: 6, h: 6,
        arrows: 22,
        ice: 0,
        stones: 0,
        lock: 0.26,
        link: 0,
        spin: 0,
        fog: 0,
        bonus: 0.35,
        bomb: 0,
        portal: 0,
        boss: true,
        bossTitle: bossTitle,
        slack: 0,
        bias: 1.7,
        tutorial: false,
      };
    }
    const t = (level - 16) / 4;
    const arrows = Math.round(lerp(13, 17, t));
    const bias = lerp(1.1, 1.45, t);
    const lock = level >= 17 ? 0.22 : 0;

    return {
      chapter: 0,
      w: 5, h: 5,
      arrows,
      ice: 0,
      stones: 0,
      lock,
      link: 0,
      spin: 0,
      fog: 0,
      bonus: 0.35,
      bomb: 0,
      portal: 0,
      boss: false,
      bossTitle: null,
      slack: 0,
      bias,
      tutorial: false,
    };
  }

  // CHAPTER 2 (Ocean, Levels 21-40):
  // Signature Mechanic: FROZEN ICE TILES (❄️), Level 30 & 40 Bosses upscale
  if (level >= 21 && level <= 40) {
    if (level === 30) {
      return {
        chapter: 1,
        w: 6, h: 6,
        arrows: 26,
        ice: 0.28,
        stones: 0,
        lock: 0.22,
        link: 0,
        spin: 0.20,
        fog: 0,
        bonus: 0.35,
        bomb: 0,
        portal: 0,
        boss: true,
        bossTitle: bossTitle,
        slack: 0,
        bias: 1.72,
        tutorial: false,
      };
    }
    if (level === 40) {
      return {
        chapter: 1,
        w: 7, h: 7,
        arrows: 32,
        ice: 0.28,
        stones: 0,
        lock: 0.24,
        link: 0,
        spin: 0.20,
        fog: 0,
        bonus: 0.35,
        bomb: 0,
        portal: 0,
        boss: true,
        bossTitle: bossTitle,
        slack: 0,
        bias: 1.78,
        tutorial: false,
      };
    }
    const t = (level - 21) / 19;
    const size = level <= 28 ? 5 : 6;
    const arrows = Math.round(lerp(14, 23, t));
    const bias = lerp(1.15, 1.55, t);
    const ice = level >= 22 ? 0.24 : 0;

    return {
      chapter: 1,
      w: size, h: size,
      arrows,
      ice,
      stones: 0,
      lock: 0.18,
      link: 0,
      spin: 0.20,
      fog: 0,
      bonus: 0.35,
      bomb: 0,
      portal: 0,
      boss: false,
      bossTitle: null,
      slack: 0,
      bias,
      tutorial: false,
    };
  }

  // CHAPTER 3 (Frost, Levels 41-60):
  // Signature Mechanic: INDESTRUCTIBLE STONES (🪨)
  if (level >= 41 && level <= 60) {
    const t = (level - 41) / 19;
    const size = level <= 50 ? 6 : 7;
    const arrows = Math.round(lerp(20, 30, t));
    const bias = lerp(1.2, 1.6, t);

    return {
      chapter: 2,
      w: size, h: size,
      arrows,
      ice: 0.22,
      stones: level >= 42 ? (level >= 52 ? 3 : 2) : 0,
      lock: 0.18,
      link: 0,
      spin: 0.20,
      fog: 0,
      bonus: 0.35,
      bomb: 0,
      portal: 0,
      boss: isBoss,
      bossTitle: isBoss ? bossTitle : null,
      slack: 0,
      bias,
      tutorial: false,
    };
  }

  // CHAPTER 4 (Canyon, Levels 61-80):
  // Signature Mechanic: BOMB ARROWS (💣 3x3 blast)
  if (level >= 61 && level <= 80) {
    const t = (level - 61) / 19;
    const arrows = Math.round(lerp(26, 36, t));
    const bias = lerp(1.25, 1.7, t);
    const bomb = level >= 62 ? 0.28 : 0;

    return {
      chapter: 3,
      w: 7, h: 7,
      arrows,
      ice: 0.2,
      stones: 2,
      lock: 0.18,
      link: 0,
      spin: 0.20,
      fog: 0,
      bonus: 0.35,
      bomb,
      portal: 0,
      boss: isBoss,
      bossTitle: isBoss ? bossTitle : null,
      slack: 0,
      bias,
      tutorial: false,
    };
  }

  // CHAPTER 5+ (Candy & Beyond, Levels 81+):
  // Signature Mechanic: WARP PORTALS (🌀) and Grand Master combinations
  const idx = indexInChapter(level);
  const t = idx / (LEVELS_PER_CHAPTER - 1);
  const startSize = ch.size[0];
  const endSize = ch.size[1];
  const size = Math.round(lerp(startSize, endSize, t));
  const density = lerp(ch.density[0], ch.density[1], t);
  const ramp = Math.min(1, 0.5 + t);

  return {
    chapter: ci,
    w: size,
    h: size,
    arrows: Math.max(16, Math.round(size * size * density)),
    ice: 0.18 * ramp,
    stones: ch.stone ? Math.round(lerp(Math.max(1, ch.stone - 2), ch.stone, t)) : 2,
    lock: 0.18 * ramp,
    link: (ch.link || 0) * ramp,
    spin: (ch.spin || 0) * ramp,
    fog: (ch.fog || 0) * ramp,
    bonus: 0.35,
    bomb: 0.25,
    portal: (level >= 82 && (idx % 2 === 1)) ? 1 : 0,
    boss: isBoss,
    bossTitle: isBoss ? bossTitle : null,
    slack: 0, // exact minimal taps required!
    bias: ch.bias,
    tutorial: false,
  };
}

const plain = c => c && c.kind === ARROW && !c.ice && !c.key && !c.lock && !c.bonus && !c.link && !c.spin && !c.fog && !c.bomb && !c.bossCore;

// Build one candidate by placing arrows in REVERSE solve order.
// Each new arrow must have a clear path given the arrows already placed, so
// removing them in the opposite order is always a valid solution.
function buildCandidate(p, rng) {
  const { w, h } = p;
  const grid = new Array(w * h).fill(null);

  // Portals: pair of warp gates (Cyan & Magenta)
  if (p.portal > 0 && w >= 5 && h >= 5) {
    let pTries = 0;
    while (pTries++ < 40) {
      const ax = rng.int(1, w - 2), ay = rng.int(1, h - 2);
      const bx = rng.int(0, w - 1), by = rng.int(0, h - 1);
      const aIdx = ay * w + ax, bIdx = by * w + bx;
      const dist = Math.abs(ax - bx) + Math.abs(ay - by);
      if (aIdx !== bIdx && dist >= 3 && !grid[aIdx] && !grid[bIdx]) {
        grid[aIdx] = { kind: PORTAL, partner: bIdx, portalId: 'A', color: '#5ad1ff' };
        grid[bIdx] = { kind: PORTAL, partner: aIdx, portalId: 'B', color: '#ff8fd0' };
        break;
      }
    }
  }

  // Stones first: permanent obstacles.
  let placedStones = 0, tries = 0;
  while (placedStones < p.stones && tries++ < 100) {
    const x = rng.int(1, w - 2), y = rng.int(1, h - 2); // keep stones off the rim
    const i = y * w + x;
    if (!grid[i]) { grid[i] = { kind: STONE }; placedStones++; }
  }

  const order = []; // reverse order of placement -> forward solution
  const dirCounts = [0, 0, 0, 0];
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
    // Weighted pick: longer paths make final board interlocked, while balancing direction variety across Up, Right, Down, Left
    let total = 0;
    const weights = candidates.map(c => {
      const dirFactor = 1 / (1 + dirCounts[c.d] * 1.5);
      const wgt = Math.pow(c.len + 1, p.bias) * dirFactor;
      total += wgt;
      return wgt;
    });
    let r = rng.next() * total, pick = candidates[0];
    for (let i = 0; i < candidates.length; i++) { r -= weights[i]; if (r <= 0) { pick = candidates[i]; break; } }
    grid[pick.y * w + pick.x] = { kind: ARROW, dir: pick.d, ice: 0, key: 0, lock: 0, link: 0, spin: 0, fog: 0, bonus: 0, bomb: 0, bossCore: 0 };
    dirCounts[pick.d]++;
    order.push(pick.y * w + pick.x);
  }

  // forward = the guaranteed solution order (index 0 fires first).
  const forward = order.slice().reverse();
  const n = forward.length;
  const solIdx = new Map(forward.map((idx, k) => [idx, k]));
  let iceCount = 0;

  // Boss core arrow: the final central arrow to clear
  if (p.boss && n >= 4) {
    const coreIdx = forward[n - 1];
    const coreCell = grid[coreIdx];
    if (coreCell) {
      coreCell.bossCore = 1;
    }
  }

  // Ice: never on the first two arrows of the solution.
  if (p.ice > 0) {
    if (p.tutorial && n >= 3) {
      grid[forward[Math.min(2, n - 1)]].ice = 1;
      iceCount++;
    } else {
      for (let k = 2; k < n; k++) if (rng.chance(p.ice)) { grid[forward[k]].ice = 1; iceCount++; }
      if (iceCount === 0 && n > 2) { grid[forward[n - 1]].ice = 1; iceCount++; }
    }
  }

  // Key & locks: the key arrow MUST be deep in the puzzle (k >= 38% of n) and surrounded/blocked
  // so player must solve many interlocking arrows before reaching the key arrow!
  let keyPlaced = false;
  if (p.lock > 0 && n >= 8) {
    const minK = Math.max(3, Math.floor(n * 0.38));
    const fourSidedCandidates = [];
    for (let k = minK; k < n - 2; k++) {
      const idx = forward[k];
      const x = idx % w, y = Math.floor(idx / w);
      if (x >= 1 && x <= w - 2 && y >= 1 && y <= h - 2) {
        const up = (y - 1) * w + x;
        const down = (y + 1) * w + x;
        const left = y * w + (x - 1);
        const right = y * w + (x + 1);
        if (grid[up] && grid[down] && grid[left] && grid[right]) {
          const r = tracePath(grid, w, h, x, y, grid[idx].dir);
          if (!r.clear) {
            fourSidedCandidates.push({ k, idx });
          }
        }
      }
    }

    if (fourSidedCandidates.length === 0) {
      for (let k = Math.max(2, Math.floor(n * 0.25)); k < n - 2; k++) {
        const idx = forward[k];
        const x = idx % w, y = Math.floor(idx / w);
        const r = tracePath(grid, w, h, x, y, grid[idx].dir);
        if (!r.clear) fourSidedCandidates.push({ k, idx });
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

  // Bomb arrows (detonates 3x3 blast when cleared)
  if (p.bomb > 0 && n >= 6) {
    const bombCandidates = [];
    for (let k = 1; k < n - 1; k++) {
      const idx = forward[k];
      const c = grid[idx];
      if (plain(c)) bombCandidates.push(idx);
    }
    const maxBombs = Math.min(2, Math.max(1, Math.floor(n / 10)));
    let bombPlaced = 0;
    while (bombCandidates.length > 0 && bombPlaced < maxBombs) {
      const pickIdx = rng.int(0, bombCandidates.length - 1);
      const idx = bombCandidates.splice(pickIdx, 1)[0];
      grid[idx].bomb = 1;
      bombPlaced++;
    }
  }

  // Bonus tap numbered arrows (badge 1 gives +1 tap, badge 2 gives +2 taps).
  // These arrows MUST be blocked by other arrows at level start so the user has to clear blockers first!
  if ((p.bonus > 0 || p.link > 0) && n >= 5) {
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
    if (blockedCandidates.length === 0 && p.tutorial) {
      for (let k = 1; k < n; k++) {
        if (plain(grid[forward[k]])) blockedCandidates.push(forward[k]);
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
  const totalBonus = best.grid.reduce((sum, c) => sum + (c && c.bonus ? c.bonus : 0), 0);
  const baseTaps = best.arrows + best.iceCount;
  const moves = p.tutorial
    ? Math.max(best.arrows, baseTaps + (p.slack || 0))
    : Math.max(best.arrows, baseTaps + (p.slack || 0) - totalBonus);
  return {
    ...label,
    chapter: p.chapter,
    w: best.w,
    h: best.h,
    grid: best.grid,
    moves,
    arrows: best.arrows,
    iceCount: best.iceCount,
    solution: best.solution,
    boss: !!p.boss,
    bossTitle: p.bossTitle || null,
  };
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
