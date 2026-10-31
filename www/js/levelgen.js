import { makeRng } from './rng.js';
import { CHAPTERS, LEVELS_PER_CHAPTER, chapterOf, indexInChapter } from './chapters.js';

// Directions: 0 up, 1 right, 2 down, 3 left
export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];

// Cell kinds
export const EMPTY = 0, ARROW = 1, STONE = 2, PORTAL = 3, VOID = 4;   // VOID: not part of the board (shaped levels); an arrow reaching it has escaped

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
        // Warp through portal A to its partner and continue in the same direction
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
      if (c.kind === VOID) return { clear: true, blocker: -1, len, warped, portalA, portalB };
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

// Boss levels: every 10th level. Named bosses for the milestones.
const BOSS_TITLES = {
  10: 'Core Sentinel', 20: 'Grand Core Sentinel', 30: 'Tide Warden', 40: 'Leviathan Matrix',
  50: 'Frost Colossus', 60: 'Glacial Overlord', 70: 'Canyon Behemoth', 80: 'Dune Monarch',
  90: 'Candy Fortress', 100: 'Sugar Sovereign', 110: 'Jungle Titan', 120: 'Canopy King',
  130: 'Magma Core', 140: 'Ember Lord', 150: 'Night Watcher', 160: 'Void Sentinel',
  170: 'Neon Nexus', 180: 'Circuit Overlord', 190: 'Star Devourer', 200: 'Primal Dreadnought',
};

// Hand-tuned opening (chapter 1): [grid size, arrows] per level 1..20.
const OPENING = [
  [3, 3], [3, 4], [3, 4], [3, 5], [4, 7], [4, 8], [4, 8], [4, 9], [4, 10], [5, 16],
  [5, 12], [5, 13], [5, 13], [5, 14], [5, 14], [5, 15], [5, 15], [5, 16], [6, 20], [6, 22],
];

// Chapter 1 teaches one mechanic at a time, from level 5 on. Each entry is the
// first level where the mechanic appears; after that it keeps showing up at a
// low rate so the player practises it.
export const FIRST_LEVEL = { bonus: 5, ice: 6, stone: 8, boss: 10, lock: 11, spin: 13, bomb: 15, fog: 17, portal: 19 };

// Spare moves: levels 1-4 are forgiving, from level 5 the budget is strict
// (exactly the taps a perfect run needs; bonus arrows refund extra taps).
export function slackFor(level) {
  if (level <= 2) return 3;
  if (level === 3) return 2;
  if (level === 4) return 1;
  return 0;
}

// Flavour levels: a few levels per chapter push one mechanic to the extreme
// and get a name and an icon (shown on the level map and the level banner).
// Only mechanics the player has already met are used; intro levels are skipped.
export const FLAVOURS = {
  iceAge:       { name: 'Ice Age',       icon: 'snow',   needs: 'ice',    apply: p => { p.ice = Math.max(p.ice, 0.55); } },
  bombParty:    { name: 'Bomb Party',    icon: 'bomb',   needs: 'bomb',   apply: p => { p.bomb = 0.6; p.maxBombs = 4; } },
  lockdown:     { name: 'Lockdown',      icon: 'key',    needs: 'lock',   apply: p => { p.lock = 0.55; } },
  blackout:     { name: 'Blackout',      icon: 'cloud',  needs: 'fog',    apply: p => { p.fog = 0.5; } },
  spinCycle:    { name: 'Spin Cycle',    icon: 'rotate', needs: 'spin',   apply: p => { p.spin = 0.5; } },
  stoneMaze:    { name: 'Stone Maze',    icon: 'rock',   needs: 'stone',  apply: p => { p.stones = (p.stones || 0) + 3; } },
  warpZone:     { name: 'Warp Zone',     icon: 'portal', needs: 'portal', apply: p => { p.portal = 1; p.fog = 0; } },
  tightSqueeze: { name: 'Tight Squeeze', icon: 'target', needs: 'bonus',  apply: p => { p.w = Math.max(4, p.w - 1); p.h = p.w; p.arrows = Math.max(8, Math.round(p.w * p.h * 0.8)); p.bonus = 0.6; } },
};
const FLAVOUR_SLOTS = [4, 7, 13, 16];            // positions within a chapter (0-based)
export function levelFlavour(level) {
  const idx = indexInChapter(level);
  if (!FLAVOUR_SLOTS.includes(idx) || level < 12) return null;
  if (Object.values(FIRST_LEVEL).includes(level)) return null;
  const keys = Object.keys(FLAVOURS).filter(k => level > FIRST_LEVEL[FLAVOURS[k].needs]);
  if (!keys.length) return null;
  const pick = keys[(Math.imul(level, 2654435761) >>> 0) % keys.length];
  return { id: pick, name: FLAVOURS[pick].name, icon: FLAVOURS[pick].icon };
}

// Board shapes: cells cut away from the rectangle (Candy-Crush style). Every
// cut region touches the border, so a cut cell is simply the edge of the
// board: an arrow flying into it has escaped. Shapes appear more often as the
// chapters progress and on every boss level.
export const SHAPES = {
  notched: (w, h) => { const k = w >= 7 ? 2 : 1, v = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (Math.min(x, w - 1 - x) + Math.min(y, h - 1 - y) < k) v.push(y * w + x); } return v; },
  diamond: (w, h) => { const r = Math.floor(Math.min(w, h) / 2), cx = (w - 1) / 2, cy = (h - 1) / 2, v = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (Math.abs(x - cx) + Math.abs(y - cy) > r + 0.5) v.push(y * w + x); } return v; },
  cross: (w, h) => { const a = Math.max(1, Math.floor(w / 3) - (w >= 8 ? 0 : 1)), v = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if ((x < a || x >= w - a) && (y < a || y >= h - a)) v.push(y * w + x); } return v; },
  zigzag: (w, h) => { const k = Math.max(1, Math.floor(w / 3)), v = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (x + y < k || x + y > (w - 1) + (h - 1) - k) v.push(y * w + x); } return v; },
};
const SHAPE_NAMES = { notched: 'Notched', diamond: 'Diamond', cross: 'Cross', zigzag: 'Zigzag' };
// Which shape a level gets (null = full rectangle)
export function levelShape(level) {
  const ci = chapterOf(level), idx = indexInChapter(level);
  const boss = idx === 9 || idx === 19;
  if (ci === 0) return boss ? (idx === 9 ? 'notched' : 'diamond') : null;         // chapter 1: shapes only on the bosses
  if (boss) return ['diamond', 'cross', 'zigzag', 'diamond', 'cross'][(ci + (idx === 19 ? 1 : 0)) % 5];
  const slots = ci < 3 ? { 5: 'notched', 15: 'zigzag' } : ci < 6 ? { 2: 'notched', 6: 'zigzag', 12: 'cross', 16: 'diamond' } : { 1: 'zigzag', 3: 'notched', 6: 'cross', 11: 'diamond', 14: 'zigzag', 17: 'cross' };
  return slots[idx] || null;
}

// Difficulty wave inside a chapter instead of one straight ramp: climb to the
// first boss (index 9), breathe for two levels, climb again to the chapter boss.
function curveT(idx) {
  if (idx <= 8) return (idx / 8) * 0.8;
  if (idx === 9) return 0.85;
  if (idx <= 11) return 0.3 + (idx - 10) * 0.1;
  if (idx <= 18) return 0.45 + ((idx - 12) / 6) * 0.55;
  return 1;
}

// Difficulty parameters for a given global level number (1-based).
export function paramsFor(level) {
  const p = baseParamsFor(level);
  const fl = levelFlavour(level);
  if (fl) { FLAVOURS[fl.id].apply(p); p.flavour = fl; }
  const shape = levelShape(level);
  if (shape && p.w >= 5) {
    p.shape = shape; p.shapeName = SHAPE_NAMES[shape];
    p.voids = SHAPES[shape](p.w, p.h);
    const avail = p.w * p.h - p.voids.length;
    p.arrows = Math.min(p.arrows, Math.round(avail * 0.8));
    p.stones = Math.min(p.stones || 0, Math.max(0, Math.floor(avail / 10)));
  }
  return p;
}
function baseParamsFor(level) {
  const ci = chapterOf(level);
  const ch = CHAPTERS[ci];
  const idx = indexInChapter(level);
  const isBoss = idx === 9 || idx === 19;
  const t = ci === 0 ? idx / (LEVELS_PER_CHAPTER - 1) : curveT(idx);
  const base = {
    chapter: ci,
    ice: 0, stones: 0, lock: 0, bomb: 0, spin: 0, fog: 0, portal: 0, bonus: 0,
    slack: slackFor(level), bias: ch.bias, tutorial: false,
    boss: isBoss,
    bossTitle: isBoss ? (BOSS_TITLES[level] || `Sector Guardian MK-${Math.floor(level / 10)}`) : null,
  };

  if (ci === 0) {
    const [w, arrows] = OPENING[idx];
    const F = FIRST_LEVEL;
    // On the level that introduces a mechanic it is guaranteed (high rate);
    // afterwards it appears at a practice rate.
    const rate = (key, introRate, practiceRate) => level < F[key] ? 0 : (level === F[key] ? introRate : practiceRate);
    return {
      ...base,
      w, h: w, arrows,
      tutorial: level <= 6,
      bonus: rate('bonus', 1.0, 0.35),
      ice: rate('ice', 0.3, 0.12),
      stones: level < F.stone ? 0 : (level === F.stone ? 1 : (level >= 16 ? 2 : 1)),
      lock: rate('lock', 0.3, 0.14),
      spin: rate('spin', 0.3, 0.12),
      bomb: rate('bomb', 0.4, 0.15),
      fog: rate('fog', 0.35, 0.14),
      portal: level >= F.portal ? 1 : 0,
      bias: lerp(0.3, 1.5, t),
    };
  }

  // Later chapters: the chapter's signature mechanic at full rate, everything
  // met so far mixed in at the chapter's rates (chapters.js), ramping over the
  // first half of the chapter.
  const ramp = Math.min(1, 0.5 + t);
  let size = Math.round(lerp(ch.size[0], ch.size[1], t));
  if (isBoss) size = Math.min(8, size + 1);
  const density = lerp(ch.density[0], ch.density[1], t) + (isBoss ? 0.04 : 0);
  return {
    ...base,
    w: size, h: size,
    arrows: Math.max(10, Math.round(size * size * density)),
    ice: (ch.ice || 0) * ramp,
    stones: ch.stone ? Math.round(lerp(Math.max(1, ch.stone - 1), ch.stone, t)) : 0,
    lock: (ch.lock || 0) * ramp,
    bomb: (ch.bomb || 0) * ramp,
    spin: (ch.spin || 0) * ramp,
    fog: (ch.fog || 0) * ramp,
    portal: ch.portal ? 1 : 0,
    bonus: ch.bonus !== undefined ? ch.bonus : 0.35,
  };
}

const plain = c => c && c.kind === ARROW && !c.ice && !c.key && !c.lock && !c.bonus && !c.link && !c.spin && !c.fog && !c.bomb && !c.bossCore;

// Build one candidate by placing arrows in REVERSE solve order.
// Each new arrow must have a clear path given the arrows already placed, so
// removing them in the opposite order is always a valid solution.
function buildCandidate(p, rng) {
  const { w, h } = p;
  const grid = new Array(w * h).fill(null);
  for (const i of (p.voids || [])) grid[i] = { kind: VOID };

  // Portals: a pair of warp gates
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
    // Weighted pick: longer paths make the final board interlocked; keep directions varied.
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

  // Boss core arrow: the final arrow to clear
  if (p.boss && n >= 4) {
    const coreCell = grid[forward[n - 1]];
    if (coreCell) coreCell.bossCore = 1;
  }

  // Ice: never on the first two arrows of the solution.
  if (p.ice > 0) {
    for (let k = 2; k < n; k++) if (rng.chance(p.ice)) { grid[forward[k]].ice = 1; iceCount++; }
    if (iceCount === 0 && n > 2) { grid[forward[n - 1]].ice = 1; iceCount++; }
  }

  // Key & locks: the key fires a good way into the solution, ideally boxed in,
  // so the player has to work for it; locks only on arrows after it.
  let keyPlaced = false;
  if (p.lock > 0 && n >= 8) {
    const minK = Math.max(3, Math.floor(n * 0.38));
    const boxed = [];
    for (let k = minK; k < n - 2; k++) {
      const idx = forward[k];
      const x = idx % w, y = Math.floor(idx / w);
      if (x >= 1 && x <= w - 2 && y >= 1 && y <= h - 2) {
        const up = (y - 1) * w + x, down = (y + 1) * w + x, left = y * w + (x - 1), right = y * w + (x + 1);
        if (grid[up] && grid[down] && grid[left] && grid[right] && !tracePath(grid, w, h, x, y, grid[idx].dir).clear) boxed.push({ k, idx });
      }
    }
    if (boxed.length === 0) {
      for (let k = Math.max(2, Math.floor(n * 0.25)); k < n - 2; k++) {
        const idx = forward[k];
        if (!tracePath(grid, w, h, idx % w, Math.floor(idx / w), grid[idx].dir).clear) boxed.push({ k, idx });
      }
    }
    if (boxed.length > 0) {
      const pick = boxed[rng.int(0, boxed.length - 1)];
      const keyCell = grid[forward[pick.k]];
      if (keyCell.ice) { keyCell.ice = 0; iceCount--; }
      keyCell.key = 1;
      keyPlaced = true;
      let lockCount = 0;
      for (let k = pick.k + 1; k < n; k++) {
        const c = grid[forward[k]];
        if (plain(c) && rng.chance(p.lock)) { c.lock = 1; lockCount++; }
      }
      if (lockCount === 0 && pick.k + 1 < n) { const c = grid[forward[pick.k + 1]]; if (plain(c)) c.lock = 1; }
    }
  }

  // Bomb arrows (blast the 3x3 around them when they fly)
  if (p.bomb > 0 && n >= 6) {
    const cands = [];
    for (let k = 1; k < n - 1; k++) if (plain(grid[forward[k]])) cands.push(forward[k]);
    const maxBombs = Math.min(p.maxBombs || 2, Math.max(1, Math.floor(n / 10)));
    let placed = 0;
    while (cands.length > 0 && placed < maxBombs && rng.chance(Math.min(1, p.bomb * 3))) {
      const idx = cands.splice(rng.int(0, cands.length - 1), 1)[0];
      grid[idx].bomb = 1;
      placed++;
    }
  }

  // Bonus arrows: numbered badge, +1 or +2 moves when they fly. Placed on arrows
  // that start blocked so the player has to earn them.
  if (p.bonus > 0 && n >= 5) {
    const blocked = [];
    for (let k = 1; k < n; k++) {
      const idx = forward[k], c = grid[idx];
      if (plain(c) && !tracePath(grid, w, h, idx % w, Math.floor(idx / w), c.dir).clear) blocked.push(idx);
    }
    if (blocked.length === 0 && p.tutorial) for (let k = 1; k < n; k++) if (plain(grid[forward[k]])) blocked.push(forward[k]);
    const maxBonus = Math.min(2, Math.max(1, Math.floor(n / 8)));
    let placed = 0;
    while (blocked.length > 0 && placed < maxBonus && (placed === 0 ? rng.chance(Math.min(1, p.bonus * 2.5)) : rng.chance(p.bonus))) {
      const idx = blocked.splice(rng.int(0, blocked.length - 1), 1)[0];
      grid[idx].bonus = rng.chance(0.6) ? 1 : 2;
      placed++;
    }
  }

  // Spinners: rotating never changes occupancy, so the solution stays valid.
  // At least one spinner whenever the mechanic is on.
  if (p.spin > 0) {
    let spinCount = 0;
    for (let k = 1; k < n; k++) {
      const c = grid[forward[k]];
      if (plain(c) && rng.chance(p.spin)) { c.spin = 1; spinCount++; }
    }
    if (spinCount === 0) for (let k = 1; k < n; k++) { const c = grid[forward[k]]; if (plain(c)) { c.spin = 1; break; } }
  }

  // Fog: hidden arrows must have a neighbour that fires earlier in the solution.
  if (p.fog > 0) {
    const canHide = (idx, k) => neighborsOf(idx, w, h).some(nb => grid[nb] && grid[nb].kind === ARROW && solIdx.get(nb) < k);
    let fogCount = 0;
    for (let k = 3; k < n; k++) {
      const idx = forward[k], c = grid[idx];
      if (!plain(c) || !rng.chance(p.fog)) continue;
      if (canHide(idx, k)) { c.fog = 1; fogCount++; }
    }
    // At least one hidden arrow whenever the mechanic is on.
    if (fogCount === 0) for (let k = 2; k < n; k++) { const idx = forward[k], c = grid[idx]; if (plain(c) && canHide(idx, k)) { c.fog = 1; break; } }
  }

  // Count arrows that are free at the start (fewer = harder).
  let free = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = grid[y * w + x];
    if (c && c.kind === ARROW && !c.lock && tracePath(grid, w, h, x, y, c.dir).clear) free++;
  }
  return { grid, w, h, arrows: n, iceCount, free, solution: forward, keyPlaced };
}

function bonusTotal(c) {
  let b = 0;
  for (const cell of c.grid) if (cell && cell.kind === ARROW && cell.bonus) b += cell.bonus;
  return b;
}
function budgetFor(c, p) {
  return Math.max(1, c.arrows + c.iceCount + Math.max(0, p.slack || 0) - bonusTotal(c));
}
// Replay the solution: every tap (ice crack or fire) needs a move in hand;
// a bonus arrow refunds its badge when it flies.
export function budgetOk(c, moves) {
  let m = moves;
  for (const idx of c.solution) {
    const cell = c.grid[idx];
    if (!cell) continue;
    if (cell.ice) { if (m < 1) return false; m--; }
    if (m < 1) return false;
    m--;
    if (cell.bonus) m += cell.bonus;
  }
  return true;
}
function lastBonusStep(c) {
  for (let k = c.solution.length - 1; k >= 0; k--) {
    const cell = c.grid[c.solution[k]];
    if (cell && cell.bonus) return k;
  }
  return -1;
}

function generate(p, seed, label) {
  const rng = makeRng(seed);
  const tries = p.lock > 0 ? 30 : 16;
  let best = null;
  let fallback = null;
  for (let i = 0; i < tries; i++) {
    const c = buildCandidate(p, rng);
    if (!fallback || c.arrows > fallback.arrows) fallback = c;
    if (c.arrows < p.arrows * 0.75) continue;      // too sparse, retry
    if (p.lock > 0 && !c.keyPlaced) continue;       // need a key when locks are on
    if (!best) { best = c; continue; }
    // Early levels: easiest (most free arrows). Otherwise: hardest.
    if (p.tutorial ? c.free > best.free : c.free < best.free) best = c;
  }
  if (!best) best = fallback || buildCandidate(p, rng);
  // Move budget: every arrow costs a tap, every ice costs one more, plus the
  // level's spare moves (0 from level 5 on: the budget is exactly a perfect
  // run). Bonus arrows are part of the budget: their refunds are subtracted up
  // front, so the player must fire them to finish. The generator checks that
  // the solution never runs dry before a bonus arrow is reached and strips the
  // badge from the latest bonus arrows until it holds.
  let moves = budgetFor(best, p);
  while (!budgetOk(best, moves)) {
    const k = lastBonusStep(best);
    if (k < 0) break;
    best.grid[best.solution[k]].bonus = 0;
    moves = budgetFor(best, p);
  }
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
    flavour: p.flavour || null,
    shape: p.shape ? { id: p.shape, name: p.shapeName } : null,
  };
}

// Levels are deterministic: the same level is the same board for everyone,
// every time (pass an explicit seed for a variant).
export function generateLevel(level, seed = null) {
  const p = paramsFor(level);
  const actualSeed = (seed !== null && seed !== undefined) ? (seed >>> 0) : ((0x9E3779B1 ^ (level * 2654435761)) >>> 0);
  return generate(p, actualSeed, { level, seed: actualSeed });
}

// Daily challenge: scales with the player's progress. It uses the difficulty
// curve of the chapter the player is on, nudged a little harder, with a strict
// move budget, and is identical for every player in the same chapter on the
// same day.
export function generateDaily(dateKey, playerLevel = 1) {
  const ci = chapterOf(Math.max(1, Math.min(200, playerLevel)));
  const base = paramsFor(ci * LEVELS_PER_CHAPTER + 11);
  const size = Math.max(5, base.w);
  const p = {
    ...base,
    w: size, h: size,
    arrows: Math.max(10, Math.round(size * size * Math.min(0.88, (base.arrows / (base.w * base.h)) + 0.04))),
    slack: playerLevel <= 4 ? 1 : 0,
    bias: base.bias + 0.3,
    tutorial: false,
    boss: false, bossTitle: null,
  };
  let seed = 0x1234567 + base.chapter * 7919;
  for (const ch of dateKey) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
  return generate(p, seed, { level: 0, daily: dateKey, tier: base.chapter });
}
