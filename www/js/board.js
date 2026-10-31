import { DX, DY, ARROW, STONE, PORTAL, VOID, tracePath, neighborsOf } from './levelgen.js';
import { Sound } from './audio.js';

// ---------- easing ----------
const easeOutBack = t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
const easeInCubic = t => t * t * t;
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);

const LINK_COLORS = ['#ffd166', '#5ad1ff', '#ff8fd0', '#a8ff6b', '#c3b5ff', '#ff9f1c', '#7bffea', '#ff6b6b'];

// ---------- colour helpers ----------
function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgba([r, g, b], a = 1) { return `rgba(${r},${g},${b},${a})`; }
function mix(a, b, t) { return a.map((v, i) => Math.round(v + (b[i] - v) * t)); }
// t < 0 darkens toward black, t > 0 lightens toward white
function shade(hex, t, a = 1) { const c = hexToRgb(hex); return rgba(t < 0 ? mix(c, [0, 0, 0], -t) : mix(c, [255, 255, 255], t), a); }

function roundRect(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Board {
  constructor(canvas, events) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.events = events;           // { onTap(result), onPowerupUsed(type) }
    this.level = null;
    this.palette = { colors: ['#5ee29a', '#2bb673'], board: '#16213f' };
    this.effects = [];
    this.particles = [];
    this.shockwaves = [];
    this.floaters = [];
    this.hint = null;
    this.pointer = null;
    this.pointerT = 0;
    this.shake = 0;
    this.hurt = 0;
    this.glow = 0;
    this.spawnT = 0;
    this.locked = false;
    this.running = false;
    this.last = 0;
    this.sprites = {};
    this.bg = null;                 // cached slab + slots
    this.sweepT = null;             // light sweep across the board (periodic)
    this.sweepTimer = null;
    this.lastIdx = -1;              // the final arrow gets a pulse
    this.t = 0;
    this.powerupMode = null;        // 'hammer' | 'swapper' | null
    this.compassHints = null;       // array of optimal arrow indices [idx1, idx2, idx3]
    this.compassT = 0;
    this.activeTrail = 'default';
    this.activeVfx = 'default';
    // Cap at 2x: 3x canvases on 8x8 boards cost a lot of fill-rate on mid-range phones for no visible gain.
    this.dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    this.flightLayer = document.getElementById('flight-layer');

    canvas.addEventListener('pointerdown', e => this.onPointer(e));
    canvas.addEventListener('contextmenu', e => e.preventDefault());   // no long-press menu on Android
    window.addEventListener('resize', () => this.resize());
  }

  load(level, palette) {
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
    this.running = false;
    this.active = true;
    this.level = level;
    this.palette = palette;
    if (this.flightLayer) this.flightLayer.innerHTML = '';
    this.grid = level.grid.map(c => (c ? { ...c } : null));
    this.effects = [];
    this.particles = [];
    this.shockwaves = [];
    this.floaters = [];
    this.hint = null;
    this.pointer = null;
    this.spawnT = 0;
    this.hurt = 0; this.glow = 0; this.shake = 0; this.blast = 0;
    this.locked = false;
    this.sprites = {};
    this.sweepT = null;
    this.lastIdx = -1;
    this.updateLast();
    clearInterval(this.sweepTimer);
    this.sweepTimer = setInterval(() => { if (this.active && !this.locked && this.sweepT == null) { this.sweepT = 0; this.wake(); } }, 7000);
    this.resize();
  }

  remaining() { return this.grid.filter(c => c && c.kind === ARROW).length; }

  // Swap colours mid-level (theme change): rebuild cached art and redraw.
  setPalette(palette) {
    this.palette = palette;
    if (!this.level) return;
    this.sprites = {};
    this.buildBackground();
    this.draw(0);
  }

  updateLast() {
    const left = [];
    for (let i = 0; i < this.grid.length && left.length < 2; i++) if (this.grid[i] && this.grid[i].kind === ARROW) left.push(i);
    const prevLast = this.lastIdx;
    this.lastIdx = left.length === 1 ? left[0] : -1;
    if (this.lastIdx >= 0 && prevLast !== this.lastIdx) {
      this.lastPulseT = 0;
      this.wake();
    }
  }

  isFree(idx) {
    const c = this.grid[idx];
    if (!c || c.kind !== ARROW || c.lock) return false;
    const { w, h } = this.level;
    return tracePath(this.grid, w, h, idx % w, Math.floor(idx / w), c.dir).clear;
  }

  freeArrows() {
    const out = [];
    for (let i = 0; i < this.grid.length; i++) if (this.isFree(i)) out.push(i);
    return out;
  }

  findBlockedPair() {
    const { w, h } = this.level;
    for (let i = 0; i < this.grid.length; i++) {
      const c = this.grid[i];
      if (!c || c.kind !== ARROW || c.lock || c.ice) continue;
      const r = tracePath(this.grid, w, h, i % w, Math.floor(i / w), c.dir);
      if (!r.clear && this.isFree(r.blocker) && !this.grid[r.blocker].ice) return { blocked: i, blocker: r.blocker };
    }
    return null;
  }

  showHint() {
    const free = this.freeArrows();
    if (!free.length) return false;
    const plain = free.filter(i => !this.grid[i].ice);
    this.hint = { idx: (plain.length ? plain : free)[0], t: 0 };
    this.wake();
    return true;
  }

  // ---------- layout ----------
  resize() {
    const wrap = this.canvas.parentElement;
    if (!wrap || !this.level) return;
    const { w, h } = this.level;
    const pad = 16, slab = 18;
    const availW = wrap.clientWidth - 28, availH = wrap.clientHeight - 24 - slab;
    const cell = Math.floor(Math.min((availW - pad * 2) / w, (availH - pad * 2) / h));
    this.cell = Math.max(24, Math.min(88, cell));   // cap keeps tablets sane
    this.pad = pad;
    this.slab = slab;
    this.depth = Math.max(4, Math.round(this.cell * 0.14));
    this.cssW = this.cell * w + pad * 2;
    this.cssH = this.cell * h + pad * 2 + slab;
    this.canvas.style.width = this.cssW + 'px';
    this.canvas.style.height = this.cssH + 'px';
    this.canvas.width = Math.round(this.cssW * this.dpr);
    this.canvas.height = Math.round(this.cssH * this.dpr);
    if (this.flightLayer) {
      this.flightLayer.style.width = this.cssW + 'px';
      this.flightLayer.style.height = this.cssH + 'px';
    }
    this.sprites = {};
    this.buildBackground();
    this.draw(0);
  }

  // The slab and its recessed slots never change during a level, so they are
  // rendered once here (shadows and gradients are expensive per frame).
  buildBackground() {
    const { w, h } = this.level;
    const cell = this.cell, pad = this.pad, slab = this.slab;
    const cv = document.createElement('canvas');
    cv.width = this.canvas.width; cv.height = this.canvas.height;
    const ctx = cv.getContext('2d');
    ctx.scale(this.dpr, this.dpr);
    const surfH = this.cssH - slab;
    // The panel floats on a soft shadow that stays inside the canvas (the
    // `slab` strip below the surface is reserved for it). No solid extruded
    // edge: that read as a hard line under the board.
    const grid = this.grid || this.level.grid;
    const isVoid = (x, y) => { const c = grid[y * w + x]; return !!(c && c.kind === VOID); };
    const shaped = grid.some(c => c && c.kind === VOID);
    // Panel path: the whole rounded rectangle, or (shaped boards) the union of
    // the cells that exist, each a rounded square, so the board takes the
    // shape of the level like a Candy-Crush style board.
    const panelPath = () => {
      ctx.beginPath();
      if (!shaped) { roundRect(ctx, 0, 0, this.cssW, surfH, 24); return; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (isVoid(x, y)) continue;
        const px = pad + x * cell - 6, py = pad + y * cell - 6;
        ctx.moveTo(px + 14, py);
        ctx.arcTo(px + cell + 12, py, px + cell + 12, py + cell + 12, 14);
        ctx.arcTo(px + cell + 12, py + cell + 12, px, py + cell + 12, 14);
        ctx.arcTo(px, py + cell + 12, px, py, 14);
        ctx.arcTo(px, py, px + cell + 12, py, 14);
        ctx.closePath();
      }
    };
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.42)'; ctx.shadowBlur = 11; ctx.shadowOffsetY = 5;
    panelPath(); ctx.fillStyle = shade(this.palette.board, -0.2); ctx.fill();
    ctx.restore();
    panelPath();
    const sg = ctx.createLinearGradient(0, 0, this.cssW, surfH);
    sg.addColorStop(0, shade(this.palette.board, 0.12)); sg.addColorStop(1, shade(this.palette.board, -0.1));
    ctx.fillStyle = sg; ctx.fill();
    // faint inner rim light, no outline
    ctx.save(); panelPath(); ctx.clip();
    const rim = ctx.createLinearGradient(0, 0, 0, surfH);
    rim.addColorStop(0, 'rgba(255,255,255,0.08)'); rim.addColorStop(0.25, 'rgba(255,255,255,0)'); rim.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = rim; ctx.fillRect(0, 0, this.cssW, surfH);
    ctx.restore();
    const sr = Math.max(6, cell * 0.18);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (isVoid(x, y)) continue;
      const sx = pad + x * cell + 4, sy = pad + y * cell + 4, ss = cell - 8;
      roundRect(ctx, sx, sy, ss, ss, sr);
      ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fill();
      ctx.save(); roundRect(ctx, sx, sy, ss, ss, sr); ctx.clip();
      const ig = ctx.createLinearGradient(0, sy, 0, sy + ss * 0.35);
      ig.addColorStop(0, 'rgba(0,0,0,0.35)'); ig.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ig; ctx.fillRect(sx, sy, ss, ss * 0.35);
      roundRect(ctx, sx, sy + 1.5, ss, ss, sr); ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }
    this.bg = cv;
  }

  // True while something on the board is still moving. When nothing is, the
  // frame loop parks itself so an idle board costs no CPU or battery.
  needsFrame() {
    return this.spawnT < 1.2 || this.effects.length > 0 || this.particles.length > 0 || this.shockwaves.length > 0 || this.floaters.length > 0 ||
      (this.hint && this.hint.t < 4) || this.pointer != null || this.shake > 0 || this.hurt > 0 || (this.blast || 0) > 0 || this.glow > 0 ||
      this.sweepT != null || (this.lastIdx >= 0 && (this.lastPulseT == null || this.lastPulseT < 2.5));
  }

  // Idempotent: (re)starts the frame loop. Called whenever something starts animating.
  start() {
    if (!this.level || !this.active) return;
    if (this.running) {
      if (performance.now() - this.last < 250) return;
    }
    this.running = true;
    this.last = performance.now();
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
    const loop = (now) => {
      if (!this.running) return;
      try {
        const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000));
        this.last = now;
        this.update(dt);
        this.draw(dt);
      } catch (err) {
        console.error('Board render loop error:', err);
      }
      if (!this.needsFrame()) {
        this.running = false;
        this.raf = null;
        return;
      }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() {
    this.running = false;
    this.active = false;
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
    clearInterval(this.sweepTimer);
    this.sweepTimer = null;
    if (this.flightLayer) this.flightLayer.innerHTML = '';
  }
  wake() { if (this.active) this.start(); }
  setPointer(idx) { this.pointer = idx; this.pointerT = 0; this.wake(); }

  cellCenter(idx) {
    const { w } = this.level;
    return [this.pad + (idx % w + 0.5) * this.cell, this.pad + (Math.floor(idx / w) + 0.5) * this.cell];
  }

  cellAt(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    const x = (clientX - r.left) * (this.cssW / r.width) - this.pad;
    const y = (clientY - r.top) * (this.cssH / r.height) - this.pad;
    const cx = Math.floor(x / this.cell), cy = Math.floor(y / this.cell);
    if (cx < 0 || cy < 0 || cx >= this.level.w || cy >= this.level.h) return -1;
    return cy * this.level.w + cx;
  }

  // ---------- power-ups & cosmetics ----------
  setCustomCosmetics(trail, vfx) {
    this.activeTrail = trail || 'default';
    this.activeVfx = vfx || 'default';
  }

  setPowerupMode(mode) {
    this.powerupMode = (this.powerupMode === mode) ? null : mode;
    this.hint = null;
    this.wake();
    try { this.draw(0); } catch (e) { /* ignore */ }
  }

  useHammer(idx) {
    const c = this.grid[idx];
    if (!c) return false;
    if (c.key) {
      this.effects.push({ type: 'wiggle', idx, t: 0 });
      this.shake = 0.15;
      Sound.locked && Sound.locked();
      return false;
    }
    const { w } = this.level;
    const x = idx % w, y = Math.floor(idx / w);
    this.shake = 0.35;
    this.burst(x, y, '#ffd166', 22, 1.6);
    this.shockwaves.push({
      x: this.pad + (x + 0.5) * this.cell,
      y: this.pad + (y + 0.5) * this.cell - this.depth / 2,
      r0: 4,
      rMax: this.cell * 1.5,
      t: 0,
      dur: 0.35,
      color: '#ffd166',
      glowColor: 'rgba(255,220,100,0.85)',
    });
    if (c.ice) {
      c.ice = 0;
      this.effects.push({ type: 'crack', idx, t: 0 });
    } else if (c.lock) {
      c.lock = 0;
      this.effects.push({ type: 'unlock', idx, t: 0 });
    } else if (c.kind === STONE) {
      this.grid[idx] = null;
      Sound.rockBreak && Sound.rockBreak();
    } else if (c.kind === ARROW) {
      // shatter in place: the tile breaks into shards, nothing flies
      this.grid[idx] = null;
      const [c1, c2] = this.palette.colors;
      this.burst(x, y, c1, 18, 1.5);
      this.burst(x, y, c2, 12, 1.1);
      this.burst(x, y, '#ffffff', 8, 0.9);
      this.effects.push({ type: 'quake', idx, t: 0, amp: 1 });
      Sound.shatter && Sound.shatter();
      this.revealAround(idx);
      this.updateLast();
      this.hammeredBonus = c.bonus || 0;
    }
    const mode = this.powerupMode;
    this.powerupMode = null;
    this.events.onPowerupUsed && this.events.onPowerupUsed(mode || 'hammer', idx);
    this.wake();
    try { this.draw(0); } catch (e) { /* ignore */ }
    return true;
  }

  useSwapper(idx) {
    const c = this.grid[idx];
    if (!c || c.kind !== ARROW) return false;
    const from = c.dir;
    c.dir = (c.dir + 1) % 4;
    this.effects.push({ type: 'spin', idx, t: 0, from });
    const { w } = this.level;
    this.burst(idx % w, Math.floor(idx / w), '#5ad1ff', 14, 1.2);
    const mode = this.powerupMode;
    this.powerupMode = null;
    this.events.onPowerupUsed && this.events.onPowerupUsed(mode || 'swapper', idx);
    this.wake();
    try { this.draw(0); } catch (e) { /* ignore */ }
    return true;
  }

  useGhost(idx) {
    const c = this.grid[idx];
    if (!c || c.kind !== ARROW) return false;
    const { w } = this.level;
    const x = idx % w, y = Math.floor(idx / w);

    this.shake = 0.2;
    this.burst(x, y, '#c3b5ff', 22, 1.5);
    this.burst(x, y, '#ffffff', 14, 1.2);
    this.shockwaves.push({
      x: this.pad + (x + 0.5) * this.cell,
      y: this.pad + (y + 0.5) * this.cell - this.depth / 2,
      r0: 4,
      rMax: this.cell * 1.5,
      t: 0,
      dur: 0.35,
      color: '#c3b5ff',
      glowColor: 'rgba(195,181,255,0.9)',
    });

    c.ice = 0;
    c.lock = 0;
    c.fog = 0;

    const bonusTaps = c.bonus || (c.link ? (c.link > 2 ? 1 : c.link) : 0);
    const isBomb = !!c.bomb;
    const isBossCore = !!c.bossCore;

    this.spawnFlyingArrow(x, y, c);
    this.grid[idx] = null;
    this.impactBurst(x, y, { key: !!c.key, bonus: bonusTaps > 0, bomb: isBomb, bossCore: isBossCore });

    if (isBomb) this.detonateBomb(idx);
    if (c.key) this.unlockAll();
    this.revealAround(idx);
    this.updateLast();

    const mode = this.powerupMode;
    this.powerupMode = null;
    this.events.onPowerupUsed && this.events.onPowerupUsed(mode || 'ghost', idx);
    this.events.onTap({
      type: 'fly',
      idx,
      x,
      y,
      remaining: this.remaining(),
      free: false,
      key: !!c.key,
      bonusTaps,
      bomb: isBomb,
      bossCore: isBossCore,
      warped: false,
    });
    this.wake();
    try { this.draw(0); } catch (e) { /* ignore */ }
    return true;
  }

  showCompass() {
    const free = this.freeArrows();
    if (!free.length) return false;
    this.compassHints = free.slice(0, 3);
    this.compassT = 0;
    this.wake();
    this.events.onPowerupUsed && this.events.onPowerupUsed('compass', null);
    try { this.draw(0); } catch (e) { /* ignore */ }
    return true;
  }

  // A bomb arrow blasts the 3x3 around it: stones break, ice melts, locks pop,
  // neighbouring arrows are cleared; everything two cells out shakes. Each
  // kind of tile hit plays its own sound (staggered so they read as one
  // explosion), and the taps of any bonus arrow destroyed are refunded.
  detonateBomb(idx) {
    const { w, h } = this.level;
    const cx = idx % w, cy = Math.floor(idx / w);
    this.shake = 0.55;
    this.blast = 0.6;
    Sound.boom && Sound.boom();
    const bx = this.pad + (cx + 0.5) * this.cell, by = this.pad + (cy + 0.5) * this.cell - this.depth / 2;
    this.shockwaves.push({ x: bx, y: by, r0: 8, rMax: this.cell * 2.3, t: 0, dur: 0.45, color: '#ff4d4d', glowColor: 'rgba(255,100,50,0.9)' });
    this.shockwaves.push({ x: bx, y: by, r0: 4, rMax: this.cell * 3.2, t: -0.1, dur: 0.6, color: '#ffd166', glowColor: 'rgba(255,209,102,0.7)' });
    this.burst(cx, cy, '#ff4400', 25, 1.8);
    this.burst(cx, cy, '#ffd166', 15, 1.4);
    this.burst(cx, cy, '#3a3a3a', 12, 1.1);

    const sounds = [];          // distinct sounds, played staggered
    const hit = (name) => { if (!sounds.includes(name)) sounds.push(name); };
    let bonus = 0;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const nIdx = ny * w + nx;
        const cell = this.grid[nIdx];
        if (!cell) continue;
        const inBlast = Math.abs(dx) <= 1 && Math.abs(dy) <= 1;
        if (!inBlast) {               // ring 2: just rattled
          if (cell.kind === ARROW) this.effects.push({ type: 'quake', idx: nIdx, t: 0, amp: 0.6 });
          continue;
        }
        if (cell.kind === STONE) {
          this.grid[nIdx] = null;
          this.burst(nx, ny, '#8d95b3', 18, 1.2);
          this.burst(nx, ny, '#5a5f78', 8, 0.9);
          this.effects.push({ type: 'crack', idx: nIdx, t: 0 });
          hit('rockBreak');
        } else if (cell.kind === ARROW) {
          // Every arrow reacts the way its own mechanic would:
          //   frozen  -> the ice shatters, the arrow stays
          //   hidden  -> revealed, the arrow stays
          //   locked  -> the padlock pops open, the arrow stays
          //   spinner -> whirls a full turn (back to where it was), stays
          //   key / boss core -> untouched apart from losing ice or a lock
          //   bomb    -> goes off too (chain)
          //   bonus   -> fired by the blast and its taps refunded
          //   plain   -> cleared
          let kept = false;
          if (cell.ice) { cell.ice = 0; kept = true; this.burst(nx, ny, '#cfeeff', 14); this.effects.push({ type: 'crack', idx: nIdx, t: 0 }); hit('melt'); }
          if (cell.fog) { cell.fog = 0; kept = true; this.burst(nx, ny, '#c3b5ff', 10); this.effects.push({ type: 'reveal', idx: nIdx, t: 0 }); hit('reveal'); }
          if (cell.lock) { cell.lock = 0; kept = true; this.burst(nx, ny, '#ffd166', 10); this.effects.push({ type: 'unlock', idx: nIdx, t: 0 }); hit('lockPop'); }
          if (cell.spin) { kept = true; this.effects.push({ type: 'spinFull', idx: nIdx, t: 0 }); hit('spin'); }
          if (cell.key || cell.bossCore) kept = true;
          if (kept) {
            this.effects.push({ type: 'quake', idx: nIdx, t: 0, amp: 1 });
            this.effects.push({ type: 'flash', idx: nIdx, t: 0 });
            continue;
          }
          if (cell.bonus) { bonus += cell.bonus; hit('coin'); }
          if (cell.bomb) hit('boom');          // chain reaction
          if (!cell.bonus && !cell.bomb) hit('shatter');
          this.grid[nIdx] = null;
          this.burst(nx, ny, '#ff7700', 16, 1.3);
          this.burst(nx, ny, '#ffd166', 10, 1.0);
          this.effects.push({ type: 'crack', idx: nIdx, t: 0 });
          if (cell.bomb) setTimeout(() => { if (this.level) this.detonateBomb(nIdx); }, 140);
        }
        // portals are untouched by the blast
      }
    }
    sounds.forEach((name, i) => setTimeout(() => Sound[name] && Sound[name](), 70 + i * 75));
    return { bonus };
  }

  // ---------- input ----------
  onPointer(e) {
    if (this.locked || !this.level || this.spawnT < 0.35) return;
    const idx = this.cellAt(e.clientX, e.clientY);
    if (idx < 0) return;
    if (this.grid[idx] && this.grid[idx].kind === VOID) return;

    if (this.powerupMode === 'hammer') {
      const ok = this.useHammer(idx);
      if (!ok) {
        const c = this.grid[idx];
        if (c && c.key) {
          this.events.onTap && this.events.onTap({ type: 'hammerKey', idx });
        }
      }
      return;
    }
    if (this.powerupMode === 'swapper') {
      this.useSwapper(idx);
      return;
    }
    if (this.powerupMode === 'ghost') {
      this.useGhost(idx);
      return;
    }

    this.tap(idx);
  }

  tap(idx) {
    const c = this.grid[idx];
    if (!c || c.kind !== ARROW) return;
    const { w, h } = this.level;
    const x = idx % w, y = Math.floor(idx / w);
    this.hint = null;
    this.compassHints = null;
    this.wake();

    if (c.fog) {
      this.effects.push({ type: 'wiggle', idx, t: 0 });
      Sound.locked && Sound.locked();
      this.events.onTap({ type: 'fog', idx });
      return;
    }
    if (c.lock) {
      this.effects.push({ type: 'wiggle', idx, t: 0 });
      this.events.onTap({ type: 'locked', idx });
      return;
    }
    if (c.ice) {
      c.ice = 0;
      this.effects.push({ type: 'crack', idx, t: 0 });
      this.burst(x, y, '#cfeeff', 14);
      this.events.onTap({ type: 'ice', idx });
      return;
    }

    const path = tracePath(this.grid, w, h, x, y, c.dir);
    if (path.clear) {
      this.fire(idx, false);
    } else if (c.spin) {
      const from = c.dir;
      c.dir = (c.dir + 1) % 4;
      this.effects.push({ type: 'spin', idx, t: 0, from });
      this.events.onTap({ type: 'spin', idx });
    } else {
      this.effects.push({ type: 'bounce', idx, dir: c.dir, t: 0 });
      this.effects.push({ type: 'flash', idx: path.blocker, t: 0 });
      this.shake = 0.25;
      this.hurt = 0.35;
      this.events.onTap({ type: 'blocked', idx, blocker: path.blocker });
    }
  }

  fire(idx, free) {
    const c = this.grid[idx];
    if (!c) return;
    const { w, h } = this.level;
    const x = idx % w, y = Math.floor(idx / w);
    const bonusTaps = c.bonus || (c.link ? (c.link > 2 ? 1 : c.link) : 0);
    const isBomb = !!c.bomb;
    const isBossCore = !!c.bossCore;

    // Check if path goes through a warp portal
    const path = tracePath(this.grid, w, h, x, y, c.dir);
    if (path.warped && path.portalA >= 0 && path.portalB >= 0) {
      this.spawnWarpedFlyingArrow(x, y, c, path.portalA, path.portalB);
    } else {
      this.spawnFlyingArrow(x, y, c);
    }

    this.grid[idx] = null;
    this.impactBurst(x, y, { key: !!c.key, bonus: bonusTaps > 0, bomb: isBomb, bossCore: isBossCore });

    const blast = isBomb ? this.detonateBomb(idx) : null;
    if (c.key) this.unlockAll();
    this.revealAround(idx);
    this.updateLast();
    this.wake();
    try { this.draw(0); } catch (e) { /* ignore */ }
    this.events.onTap({
      type: 'fly',
      idx,
      x,
      y,
      remaining: this.remaining(),
      free,
      key: !!c.key,
      bonusTaps: bonusTaps + (blast ? blast.bonus : 0),
      bomb: isBomb,
      bossCore: isBossCore,
      warped: !!path.warped,
    });
  }

  // Markup for the trail behind a flying tile. Local space (see style.css):
  // +y is behind the arrow; particles get a sideways drift (--dx), a distance
  // behind (--dy), a spin (--rot) and a stagger (--delay).
  getTrailDecor(trail) {
    const n = 6;
    const p = (cls, i, inner = '', dyBase = 26, spreadPx = 20) => {
      const s = (i / (n - 1) - 0.5) * 2;
      return `<span class="trail-p ${cls}" style="--dx:${Math.round(s * spreadPx)}px;--dy:${dyBase + (i % 3) * 16}px;--rot:${Math.round(s * 160)}deg;--delay:${(i * 0.04).toFixed(2)}s">${inner}</span>`;
    };
    const many = (cls, inner, dy, spread) => Array.from({ length: n }, (_, i) => p(cls, i, inner, dy, spread)).join('');
    const lines = (cls = '') => `<i class="trail-line ${cls} l1"></i><i class="trail-line ${cls} l2"></i><i class="trail-line ${cls} l3"></i>`;
    const spark = '<svg class="ic fx-ic"><use href="#i-sparkle"/></svg>';
    const heart = '<svg class="ic fx-ic"><use href="#i-heart"/></svg>';
    const star = '<svg class="ic fx-ic"><use href="#i-star"/></svg>';
    switch (trail) {
      case 'starlight': return `<div class="trail-glow"></div>${lines()}${many('trail-speck', '', 22, 30)}${many('trail-speck', '', 54, 36)}` +
        `${[0, 2, 3, 5].map(i => p('trail-spark', i, spark, 30, 24)).join('')}`;
      case 'flame': return `<div class="trail-glow"></div><i class="trail-tongue t1"></i><i class="trail-tongue t2"></i><i class="trail-tongue t3"></i>${many('trail-ember', '', 34, 20)}${many('trail-ember hot', '', 66, 30)}`;
      case 'sakura': return `<div class="trail-glow"></div>${lines('soft')}${many('trail-petal', heart, 28, 30)}`;
      case 'neon': return `<div class="trail-glow"></div>` +
        `<svg class="trail-bolt b1" viewBox="0 0 16 100" preserveAspectRatio="none"><path d="M8 0 L3 25 L12 35 L4 65 L13 72 L7 100"/></svg>` +
        `<svg class="trail-bolt b2" viewBox="0 0 16 100" preserveAspectRatio="none"><path d="M8 0 L13 22 L4 36 L12 60 L3 75 L8 100"/></svg>` +
        `<svg class="trail-bolt b3" viewBox="0 0 16 100" preserveAspectRatio="none"><path d="M8 0 L4 28 L14 42 L5 68 L11 80 L8 100"/></svg>` +
        `${many('trail-sq', '', 30, 24)}`;
      case 'cosmic': return `<div class="trail-glow"></div><i class="trail-plume"></i><i class="trail-core"></i><i class="trail-orbit"></i>` +
        `${many('trail-dust', '', 60, 34)}${[0, 1, 3, 5].map(i => p('trail-star', i, star, 64, 30)).join('')}`;
      default: return `<div class="trail-glow"></div>${lines()}` +
        `<span class="trail-p trail-puff" style="--dx:-8px;--dy:40px;--rot:0deg;--delay:.02s"></span><span class="trail-p trail-puff" style="--dx:9px;--dy:52px;--rot:0deg;--delay:.08s"></span>`;
    }
  }

  spawnFlyingArrow(x, y, cellData) {
    if (!this.flightLayer) return;
    const g = this.geo();
    const [c1, c2] = this.palette.colors;
    const top1 = cellData.key ? (this.palette.keyColors ? this.palette.keyColors[0] : '#fff1b8') : shade(c1, 0.25);
    const top2 = cellData.key ? (this.palette.keyColors ? this.palette.keyColors[1] : '#ffb703') : c2;
    const front = cellData.key ? (this.palette.keyColors ? this.palette.keyColors[2] : '#8a5a00') : shade(c2, -0.45);
    const chev = cellData.key ? '#5a3a00' : (this.palette.chevron || '#ffffff');
    const glow = this.palette.glow || 'transparent';

    const cx = this.pad + (x + 0.5) * this.cell;
    const cy = this.pad + (y + 0.5) * this.cell - this.depth / 2;
    const left = cx - g.s / 2;
    const top = cy - g.s / 2;

    const el = document.createElement('div');
    const trailClass = this.activeTrail && this.activeTrail !== 'default' ? `trail-${this.activeTrail}` : '';
    el.className = `flying-arrow fly-dir-${cellData.dir} ${trailClass}`.trim();
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
    el.style.setProperty('--tile-top1', top1);
    el.style.setProperty('--tile-top2', top2);
    el.style.setProperty('--tile-front', front);
    el.style.setProperty('--tile-chev', chev);
    el.style.setProperty('--tile-glow', glow);
    el.style.setProperty('--arrow-s', `${g.s}px`);
    el.style.setProperty('--arrow-d', `${g.d}px`);
    el.style.setProperty('--arrow-r', `${g.r}px`);
    el.style.setProperty('--trail-rot', `${cellData.dir * 90}deg`);

    let badges = '';
    if (cellData.key) {
      badges += `<svg class="flying-key-badge" viewBox="0 0 24 24"><circle cx="7.5" cy="15.5" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10.7 12.3L21 2M16 7l3 3M13 10l3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
    }
    if (cellData.bomb) {
      badges += `<div class="flying-bonus-badge flying-bomb-badge"><svg class="ic"><use href="#i-bomb"/></svg></div>`;
    }
    if (cellData.bossCore) {
      badges += `<div class="flying-bonus-badge flying-boss-badge"><svg class="ic"><use href="#i-crown"/></svg></div>`;
    }
    const bonusVal = cellData.bonus || cellData.link;
    if (bonusVal) {
      badges += `<div class="flying-bonus-badge">+${bonusVal}</div>`;
    }

    el.innerHTML = `
      <div class="arrow-gloss"></div>
      <div class="arrow-trail">
        ${this.getTrailDecor(this.activeTrail)}
      </div>
      <svg class="flying-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 16 L12 8 L20 16" />
      </svg>
      ${badges}
    `;

    el.addEventListener('animationend', () => el.remove());
    setTimeout(() => { if (el.parentNode) el.remove(); }, 900);
    this.flightLayer.appendChild(el);
  }

  spawnWarpedFlyingArrow(x, y, cellData, portalAIdx, portalBIdx) {
    if (!this.flightLayer) return;
    const { w, h } = this.level;
    const g = this.geo();
    const ax = portalAIdx % w, ay = Math.floor(portalAIdx / w);
    const bx = portalBIdx % w, by = Math.floor(portalBIdx / w);

    const [c1, c2] = this.palette.colors;
    const top1 = cellData.key ? (this.palette.keyColors ? this.palette.keyColors[0] : '#fff1b8') : shade(c1, 0.25);
    const top2 = cellData.key ? (this.palette.keyColors ? this.palette.keyColors[1] : '#ffb703') : c2;
    const front = cellData.key ? (this.palette.keyColors ? this.palette.keyColors[2] : '#8a5a00') : shade(c2, -0.45);
    const chev = cellData.key ? '#5a3a00' : (this.palette.chevron || '#ffffff');
    const glow = this.palette.glow || 'transparent';

    const cx1 = this.pad + (x + 0.5) * this.cell;
    const cy1 = this.pad + (y + 0.5) * this.cell - this.depth / 2;
    const pax = this.pad + (ax + 0.5) * this.cell;
    const pay = this.pad + (ay + 0.5) * this.cell - this.depth / 2;

    const dx1 = pax - cx1;
    const dy1 = pay - cy1;
    const dist1 = Math.hypot(dx1, dy1);
    const dur1 = Math.max(160, Math.round((dist1 / this.cell) * 80));

    // Stage 1: Arrow travels straight towards Portal A and collapses into it!
    // IMPORTANT: Use .warping-arrow (NOT .flying-arrow or .fly-dir-*) so CSS arrow-exit-* keyframes do not run!
    const el1 = document.createElement('div');
    const trailClass = this.activeTrail && this.activeTrail !== 'default' ? `trail-${this.activeTrail}` : '';
    el1.className = `warping-arrow chev-dir-${cellData.dir} ${trailClass}`.trim();
    el1.style.left = `${cx1 - g.s / 2}px`;
    el1.style.top = `${cy1 - g.s / 2}px`;
    el1.style.setProperty('--tile-top1', top1);
    el1.style.setProperty('--tile-top2', top2);
    el1.style.setProperty('--tile-front', front);
    el1.style.setProperty('--tile-chev', chev);
    el1.style.setProperty('--tile-glow', glow);
    el1.style.setProperty('--arrow-s', `${g.s}px`);
    el1.style.setProperty('--arrow-d', `${g.d}px`);
    el1.style.setProperty('--arrow-r', `${g.r}px`);
    el1.style.setProperty('--trail-rot', `${cellData.dir * 90}deg`);

    let badges = '';
    if (cellData.key) badges += `<svg class="flying-key-badge" viewBox="0 0 24 24"><circle cx="7.5" cy="15.5" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10.7 12.3L21 2M16 7l3 3M13 10l3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
    if (cellData.bomb) badges += `<div class="flying-bonus-badge flying-bomb-badge"><svg class="ic"><use href="#i-bomb"/></svg></div>`;
    if (cellData.bossCore) badges += `<div class="flying-bonus-badge flying-boss-badge"><svg class="ic"><use href="#i-crown"/></svg></div>`;
    const bonusVal = cellData.bonus || cellData.link;
    if (bonusVal) badges += `<div class="flying-bonus-badge">+${bonusVal}</div>`;

    el1.innerHTML = `
      <div class="arrow-gloss"></div>
      <div class="arrow-trail">
        ${this.getTrailDecor(this.activeTrail)}
      </div>
      <svg class="flying-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 16 L12 8 L20 16" />
      </svg>
      ${badges}
    `;

    // Into the gate: no rotation; one smooth ease from full size down to the
    // gate size (PORTAL_MIN) while fading out. The exit starts from that same size.
    const PORTAL_MIN = 0.28;
    const anim1 = el1.animate([
      { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
      { transform: `translate3d(${dx1 * 0.62}px, ${dy1 * 0.62}px, 0) scale(0.8)`, opacity: 1, offset: 0.62 },
      { transform: `translate3d(${dx1 * 0.88}px, ${dy1 * 0.88}px, 0) scale(0.5)`, opacity: 0.6, offset: 0.88 },
      { transform: `translate3d(${dx1}px, ${dy1}px, 0) scale(${PORTAL_MIN})`, opacity: 0 }
    ], { duration: Math.max(dur1, 380), easing: 'cubic-bezier(.4, .1, .6, .95)', fill: 'forwards' });

    this.flightLayer.appendChild(el1);

    anim1.onfinish = () => {
      el1.remove();
      // Implosion burst & shockwave at Portal A
      this.burst(ax, ay, '#5ad1ff', 22, 1.6);
      this.shockwaves.push({
        x: pax, y: pay, r0: 4, rMax: this.cell * 1.5, t: 0, dur: 0.32, color: '#5ad1ff', glowColor: 'rgba(90,209,255,0.9)'
      });
      this.shake = 0.16;
      Sound.portal && Sound.portal();

      // Stage 2, a beat later: the arrow pops out of Portal B, holds for an
      // instant so the eye catches it, then flies on in its original direction.
      const lvl = this.level;
      setTimeout(() => {
      if (this.level !== lvl || !this.flightLayer) return;
      const pbx = this.pad + (bx + 0.5) * this.cell;
      const pby = this.pad + (by + 0.5) * this.cell - this.depth / 2;
      Sound.portalOut && Sound.portalOut();
      this.burst(bx, by, '#ff8fd0', 24, 1.8);
      this.burst(bx, by, '#ffffff', 10, 1.2);
      this.shockwaves.push({
        x: pbx, y: pby, r0: 4, rMax: this.cell * 1.6, t: 0, dur: 0.32, color: '#ff8fd0', glowColor: 'rgba(255,143,208,0.9)'
      });
      this.shockwaves.push({
        x: pbx, y: pby, r0: 4, rMax: this.cell * 2.2, t: -0.12, dur: 0.4, color: '#ffffff', glowColor: 'rgba(255,255,255,0.7)'
      });
      this.wake();

      const el2 = document.createElement('div');
      el2.className = `warping-arrow-emerge chev-dir-${cellData.dir} ${trailClass}`.trim();
      el2.style.left = `${pbx - g.s / 2}px`;
      el2.style.top = `${pby - g.s / 2}px`;
      el2.style.setProperty('--tile-top1', top1);
      el2.style.setProperty('--tile-top2', top2);
      el2.style.setProperty('--tile-front', front);
      el2.style.setProperty('--tile-chev', chev);
      el2.style.setProperty('--tile-glow', glow);
      el2.style.setProperty('--arrow-s', `${g.s}px`);
      el2.style.setProperty('--arrow-d', `${g.d}px`);
      el2.style.setProperty('--arrow-r', `${g.r}px`);
      el2.style.setProperty('--trail-rot', `${cellData.dir * 90}deg`);

      el2.innerHTML = `
        <div class="arrow-gloss"></div>
        <div class="arrow-trail">
          ${this.getTrailDecor(this.activeTrail)}
        </div>
        <svg class="flying-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 16 L12 8 L20 16" />
        </svg>
        ${badges}
      `;

      this.flightLayer.appendChild(el2);

      const travelDist = Math.max(window.innerWidth, window.innerHeight, 900);
      const targetX = DX[cellData.dir] * travelDist;
      const targetY = DY[cellData.dir] * travelDist;

      // pop (0-200ms), settle and hold (to 340ms), then fly off (to 900ms) at the normal arrow pace
      const nudgeX = DX[cellData.dir] * this.cell * 0.35, nudgeY = DY[cellData.dir] * this.cell * 0.35;
      // Out of the gate: no rotation; starts at the size it went in (PORTAL_MIN),
      // grows and fades in with one smooth ease, holds a beat, then flies on.
      const anim2 = el2.animate([
        { transform: `translate3d(0, 0, 0) scale(${PORTAL_MIN})`, opacity: 0, easing: 'cubic-bezier(.3, .4, .3, 1)' },
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1, offset: 0.38, easing: 'linear' },
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1, offset: 0.5, easing: 'cubic-bezier(.4, 0, .9, .5)' },
        { transform: `translate3d(${nudgeX}px, ${nudgeY}px, 0) scale(1)`, opacity: 1, offset: 0.58, easing: 'linear' },
        { transform: `translate3d(${targetX}px, ${targetY}px, 0) scale(1)`, opacity: 1, offset: 0.96, easing: 'linear' },
        { transform: `translate3d(${targetX}px, ${targetY}px, 0) scale(1)`, opacity: 0, offset: 1.0 }
      ], { duration: 980, fill: 'forwards' });

      anim2.onfinish = () => el2.remove();
      setTimeout(() => { if (el2.parentNode) el2.remove(); }, 1100);
      }, 140);
    };
  }

  unlockAll() {
    let n = 0;
    for (let i = 0; i < this.grid.length; i++) {
      const c = this.grid[i];
      if (c && c.kind === ARROW && c.lock) {
        c.lock = 0; n++;
        this.effects.push({ type: 'unlock', idx: i, t: 0 });
        this.burst(i % this.level.w, Math.floor(i / this.level.w), '#ffd166', 8, 0.7);
      }
    }
    if (n) { this.glow = 0.5; this.events.onTap({ type: 'unlock', count: n }); }
  }

  revealAround(idx) {
    const { w, h } = this.level;
    let n = 0;
    for (const nb of neighborsOf(idx, w, h)) {
      const c = this.grid[nb];
      if (c && c.kind === ARROW && c.fog) {
        c.fog = 0; n++;
        this.effects.push({ type: 'reveal', idx: nb, t: 0 });
        this.burst(nb % w, Math.floor(nb / w), '#c3b5ff', 8, 0.6);
      }
    }
    if (n) this.events.onTap({ type: 'reveal', count: n });
  }

  float(idx, text, color = '#ffffff') {
    const [x, y] = this.cellCenter(idx);
    this.floaters.push({ x, y: y - this.depth, text, color, t: 0 });
  }

  impactBurst(cx, cy, opts = {}) {
    const px = this.pad + (cx + 0.5) * this.cell;
    const py = this.pad + (cy + 0.5) * this.cell - this.depth / 2;
    const isKey = !!opts.key;
    const [c1, c2] = this.palette.colors;
    const maxR = this.cell * 0.72;

    // 1. Radiant Shockwave Ring
    this.shockwaves.push({
      x: px,
      y: py,
      r0: 4,
      rMax: maxR,
      t: 0,
      dur: 0.32,
      color: isKey ? '#ffd166' : c1,
      glowColor: isKey ? 'rgba(255,224,138,0.75)' : (this.palette.glow || 'rgba(255,255,255,0.75)'),
    });

    // 2. Custom Impact Burst Particles
    const count = 22 + Math.floor(Math.random() * 8);
    let palette;
    let shape = 'diamond';

    if (opts.bomb) {
      palette = ['#ff3b30', '#ff9500', '#ffd60a', '#ffffff'];
      shape = 'flame';
    } else if (opts.bossCore || isKey) {
      palette = ['#ffd166', '#ffe08a', '#ffb703', '#ffffff'];
      shape = 'star';
    } else if (this.activeTrail === 'sakura') {
      palette = ['#ffb7d5', '#ffa3c8', '#ffe4ed', '#ff69b4', '#ffffff'];
      shape = 'petal';
    } else if (this.activeTrail === 'flame') {
      palette = ['#ff4500', '#ff9500', '#ffd700', '#ff2200', '#fff3b0'];
      shape = 'flame';
    } else if (this.activeTrail === 'neon') {
      palette = ['#2ef0c6', '#00ffff', '#ff2a85', '#a855f7', '#ffffff'];
      shape = 'electric';
    } else if (this.activeTrail === 'cosmic') {
      palette = ['#c3b5ff', '#a855f7', '#818cf8', '#ffd166', '#ffffff'];
      shape = 'star';
    } else if (this.activeTrail === 'starlight') {
      palette = ['#ffd166', '#ffe08a', '#ffb703', '#ffffff'];
      shape = 'star';
    } else if (this.activeVfx === 'crystal') {
      palette = ['#a5f3fc', '#38bdf8', '#e0f2fe', '#ffffff'];
      shape = 'diamond';
    } else if (this.activeVfx === 'firework') {
      palette = ['#f43f5e', '#8b5cf6', '#10b981', '#f59e0b', '#ffffff'];
      shape = 'flame';
    } else if (this.activeVfx === 'electric') {
      palette = ['#67e8f9', '#a855f7', '#3b82f6', '#ffffff'];
      shape = 'electric';
    } else {
      palette = [shade(c1, 0.35), c1, c2, '#ffffff', '#ffd166'];
      shape = 'diamond';
    }

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const speed = (this.activeVfx === 'firework' || shape === 'electric' ? 140 : 90) + Math.random() * 190;
      const size = 3.5 + Math.random() * 4.5;
      const life = 0.45 + Math.random() * 0.3;
      const color = palette[Math.floor(Math.random() * palette.length)];

      this.particles.push({
        shape,
        x: px,
        y: py,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size,
        life,
        t: 0,
        color,
        angle: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 12,
      });
    }

    this.wake();
  }

  burst(cx, cy, color, n, speed = 1) {
    const px = this.pad + (cx + 0.5) * this.cell, py = this.pad + (cy + 0.5) * this.cell - this.depth / 2;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = (60 + Math.random() * 160) * speed;
      this.particles.push({ x: px, y: py, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, t: 0, color, size: 3 + Math.random() * 4 });
    }
  }

  confetti() {
    const cols = ['#ffd166', '#ff6b6b', '#5ad1ff', '#5ee29a', '#c3b5ff', '#ff8fd0'];
    for (let i = 0; i < 90; i++) {
      this.particles.push({ x: Math.random() * this.cssW, y: -10, vx: (Math.random() - 0.5) * 120, vy: 80 + Math.random() * 220, life: 1.6 + Math.random(), t: 0, color: cols[i % cols.length], size: 4 + Math.random() * 5, rect: true, spin: Math.random() * 6 });
    }
    this.wake();
  }

  // ---------- simulation ----------
  update(dt) {
    this.spawnT = Math.min(1.2, this.spawnT + dt);
    this.pointerT += dt;
    this.t += dt;
    if (this.sweepT != null) { this.sweepT += dt; if (this.sweepT > 1.1) this.sweepT = null; }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);
    if (this.hurt > 0) this.hurt = Math.max(0, this.hurt - dt);
    if (this.blast > 0) this.blast = Math.max(0, this.blast - dt * 1.4);
    if (this.glow > 0) this.glow = Math.max(0, this.glow - dt);
    if (this.hint) this.hint.t += dt;
    if (this.lastIdx >= 0) this.lastPulseT = (this.lastPulseT || 0) + dt;

    // shockwave expansion
    for (const sw of this.shockwaves) sw.t += dt;
    this.shockwaves = this.shockwaves.filter(sw => sw.t < sw.dur);

    for (const e of this.effects) e.t += dt;
    const life = { bounce: 0.32, flash: 0.4, crack: 0.3, spin: 0.25, wiggle: 0.3, unlock: 0.4, reveal: 0.4, quake: 0.5, spinFull: 0.55 };
    this.effects = this.effects.filter(e => e.t < (life[e.type] || 0.35));

    for (const p of this.particles) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.shape === 'petal') {
        p.vx *= 0.94;
        p.vy = (p.vy + 45 * dt) * 0.95;
        p.angle += p.spin * dt;
      } else if (p.shape === 'flame') {
        p.vx *= 0.92;
        p.vy = (p.vy - 60 * dt) * 0.92;
        p.angle += p.spin * dt;
      } else if (p.shape === 'electric') {
        p.vx *= 0.88;
        p.vy = (p.vy + 20 * dt) * 0.88;
        p.angle += p.spin * 1.5 * dt;
      } else if (p.shape === 'star' || p.shape === 'diamond') {
        p.vx *= 0.93;
        p.vy = (p.vy + 70 * dt) * 0.93;
        p.angle += p.spin * dt;
      } else {
        p.vy += (p.rect ? 240 : 300) * dt;
        p.vx *= 0.98;
      }
    }
    this.particles = this.particles.filter(p => p.t < p.life);
    if (this.particles.length > 30) this.particles = this.particles.slice(-30);
    for (const f of this.floaters) { f.t += dt; f.y -= 40 * dt; }
    this.floaters = this.floaters.filter(f => f.t < 0.9);
  }


  // ---------- sprite cache ----------
  sprite(key, w, h, drawFn) {
    const k = `${key}|${w}|${h}`;
    let cv = this.sprites[k];
    if (cv) return cv;
    cv = document.createElement('canvas');
    cv.width = Math.ceil(w * this.dpr); cv.height = Math.ceil(h * this.dpr);
    const c = cv.getContext('2d');
    c.scale(this.dpr, this.dpr);
    c.translate(w / 2, h / 2);
    drawFn(c);
    this.sprites[k] = cv;
    return cv;
  }

  // Geometry shared by every tile sprite: top face centred at (0, -d/2).
  geo() {
    const cell = this.cell, d = this.depth;
    return { s: cell - 10, d, r: cell * 0.2, sw: cell * 1.7, sh: cell * 2.0 };
  }

  // Extruded block: shadow, body (front face), top face with gradient and gloss.
  drawBlock(c, { s, d, r }, top1, top2, front, opts = {}) {
    const y0 = -s / 2 - d / 2;
    // soft shadow on the board
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = this.cell * 0.22; c.shadowOffsetY = d * 0.9;
    roundRect(c, -s / 2, y0 + d, s, s, r); c.fillStyle = front; c.fill();
    c.restore();
    // front face (extrusion)
    roundRect(c, -s / 2, y0 + d, s, s, r);
    const fg = c.createLinearGradient(0, y0 + s, 0, y0 + s + d);
    fg.addColorStop(0, front); fg.addColorStop(1, shade('#000000', 0, 0.35));
    c.fillStyle = front; c.fill();
    roundRect(c, -s / 2, y0 + d, s, s, r); c.fillStyle = fg; c.fill();
    // top face
    roundRect(c, -s / 2, y0, s, s, r);
    const tg = c.createLinearGradient(-s / 2, y0, s / 2, y0 + s);
    tg.addColorStop(0, top1); tg.addColorStop(1, top2);
    c.fillStyle = tg; c.fill();
    if (!opts.noGloss) {
      // glossy highlight across the upper half
      c.save();
      roundRect(c, -s / 2, y0, s, s, r); c.clip();
      const gg = c.createLinearGradient(0, y0, 0, y0 + s * 0.55);
      gg.addColorStop(0, 'rgba(255,255,255,0.32)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gg; c.fillRect(-s / 2, y0, s, s * 0.55);
      c.restore();
    }
    // bevel edge
    roundRect(c, -s / 2 + 0.75, y0 + 0.75, s - 1.5, s - 1.5, r - 0.75);
    c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 1.5; c.stroke();
    roundRect(c, -s / 2, y0, s, s, r);
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; c.stroke();
  }

  tileSprite(kind) {
    const g = this.geo();
    const [c1, c2] = this.palette.colors;
    const key = `${kind}:${c1}${c2}:${this.palette.board}`;
    return this.sprite(key, g.sw, g.sh, (c) => {
      if (kind === 'arrow') this.drawBlock(c, g, shade(c1, 0.25), c2, shade(c2, -0.45));
      else if (kind === 'key') {
        const kc = this.palette.keyColors || ['#fff1b8', '#ffb703', '#8a5a00'];
        this.drawBlock(c, g, kc[0], kc[1], kc[2]);
        // key badge, top-right corner of the top face
        c.save();
        c.translate(g.s * 0.3, -g.s * 0.3 - g.d / 2);
        c.rotate(-Math.PI / 4);
        const k = g.s * 0.07;
        c.fillStyle = '#5a3a00';
        c.beginPath(); c.arc(-k * 1.6, 0, k * 1.3, 0, Math.PI * 2); c.fill();
        c.fillRect(-k * 0.6, -k * 0.45, k * 4, k * 0.9);
        c.fillRect(k * 1.4, 0, k * 0.8, k * 1.4);
        c.fillRect(k * 2.6, 0, k * 0.8, k * 1.4);
        c.fillStyle = '#ffe08a';
        c.beginPath(); c.arc(-k * 1.6, 0, k * 0.5, 0, Math.PI * 2); c.fill();
        c.restore();
      } else if (kind === 'fog') {
        this.drawBlock(c, g, '#3d4470', '#1d2140', '#0c0e22', { noGloss: true });
        // faint diagonal hatching + question mark
        c.save();
        roundRect(c, -g.s / 2, -g.s / 2 - g.d / 2, g.s, g.s, g.r); c.clip();
        c.strokeStyle = 'rgba(255,255,255,0.06)'; c.lineWidth = 3;
        for (let i = -g.s; i < g.s; i += 10) { c.beginPath(); c.moveTo(i, -g.s); c.lineTo(i + g.s, g.s); c.stroke(); }
        c.restore();
        c.font = `900 ${Math.round(g.s * 0.55)}px "Segoe UI", Roboto, sans-serif`;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillText('?', 0, -g.d / 2 + 4);
        c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillText('?', 0, -g.d / 2 + 1);
      } else if (kind === 'stone') {
        this.drawBlock(c, g, '#8d95b3', '#4a5170', '#262b40', { noGloss: true });
        // cracks and speckles
        c.save();
        c.translate(0, -g.d / 2);
        c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 2; c.lineCap = 'round';
        c.beginPath();
        c.moveTo(-g.s * 0.3, -g.s * 0.2); c.lineTo(-g.s * 0.05, 0); c.lineTo(-g.s * 0.15, g.s * 0.3);
        c.moveTo(g.s * 0.1, -g.s * 0.3); c.lineTo(g.s * 0.25, g.s * 0.05);
        c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 1;
        c.beginPath();
        c.moveTo(-g.s * 0.3 + 1.5, -g.s * 0.2 + 1.5); c.lineTo(-g.s * 0.05 + 1.5, 1.5); c.lineTo(-g.s * 0.15 + 1.5, g.s * 0.3 + 1.5);
        c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.12)';
        for (let i = 0; i < 9; i++) { const a = i * 2.39996; const rr = g.s * (0.12 + 0.3 * ((i * 37) % 10) / 10); c.beginPath(); c.arc(Math.cos(a) * rr, Math.sin(a) * rr, 1.6, 0, Math.PI * 2); c.fill(); }
        c.restore();
      } else if (kind === 'ice') {
        // translucent glass cube laid over an arrow tile
        const { s, d, r } = g; const y0 = -s / 2 - d / 2;
        roundRect(c, -s / 2 - 2, y0 - 2 + d, s + 4, s + 4, r); c.fillStyle = 'rgba(170,215,255,0.35)'; c.fill();
        roundRect(c, -s / 2 - 2, y0 - 2, s + 4, s + 4, r);
        const ig = c.createLinearGradient(-s / 2, y0, s / 2, y0 + s);
        ig.addColorStop(0, 'rgba(235,248,255,0.75)'); ig.addColorStop(0.5, 'rgba(180,225,255,0.45)'); ig.addColorStop(1, 'rgba(140,200,255,0.6)');
        c.fillStyle = ig; c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 2; c.stroke();
        // specular streak
        c.save(); roundRect(c, -s / 2 - 2, y0 - 2, s + 4, s + 4, r); c.clip();
        c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = s * 0.08; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-s * 0.42, y0 + s * 0.3); c.lineTo(-s * 0.15, y0 + s * 0.06); c.stroke();
        c.lineWidth = s * 0.04;
        c.beginPath(); c.moveTo(-s * 0.05, y0 + s * 0.05); c.lineTo(s * 0.05, y0 - s * 0.02); c.stroke();
        c.restore();
        // cracks
        c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(-s * 0.3, -d / 2 - s * 0.05); c.lineTo(-s * 0.02, -d / 2 + s * 0.1); c.lineTo(s * 0.15, -d / 2 - s * 0.25);
        c.moveTo(-s * 0.02, -d / 2 + s * 0.1); c.lineTo(s * 0.32, -d / 2 + s * 0.35);
        c.stroke();
      } else if (kind === 'lock') {
        const { s, d, r } = g; const y0 = -s / 2 - d / 2;
        roundRect(c, -s / 2, y0, s, s, r); c.fillStyle = 'rgba(15,15,35,0.6)'; c.fill();
        c.strokeStyle = '#ffd166'; c.lineWidth = 2.5; c.stroke();
        // gold padlock
        const k = s * 0.17;
        c.save();
        c.translate(0, -d / 2 + k * 0.3);
        c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 6; c.shadowOffsetY = 2;
        c.beginPath(); c.arc(0, -k * 0.65, k * 0.72, Math.PI, 0);
        c.strokeStyle = '#e0b040'; c.lineWidth = Math.max(2.5, k * 0.32); c.stroke();
        const lg = c.createLinearGradient(-k, 0, k, 0);
        lg.addColorStop(0, '#ffe08a'); lg.addColorStop(0.5, '#ffc53d'); lg.addColorStop(1, '#d99a1a');
        roundRect(c, -k, -k * 0.6, k * 2, k * 1.65, k * 0.3); c.fillStyle = lg; c.fill();
        c.shadowColor = 'transparent';
        c.beginPath(); c.arc(0, k * 0.15, k * 0.22, 0, Math.PI * 2); c.fillStyle = '#5a3a00'; c.fill();
        c.fillRect(-k * 0.09, k * 0.15, k * 0.18, k * 0.45);
        c.restore();
      }
    });
  }

  // ---------- drawing ----------
  draw() {
    const ctx = this.ctx;
    if (!this.level) return;
    const { w, h } = this.level;
    const cell = this.cell, pad = this.pad, d = this.depth, slab = this.slab;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.cssW, this.cssH);

    if (this.shake > 0) {
      const s = this.shake * 10;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }

    // ----- board slab + slots (pre-rendered) -----
    const surfH = this.cssH - slab;
    if (this.bg) ctx.drawImage(this.bg, 0, 0, this.cssW, this.cssH);
    if (this.glow > 0) {
      roundRect(ctx, 0, 0, this.cssW, surfH, 24);
      ctx.strokeStyle = `rgba(255,214,102,${this.glow})`; ctx.lineWidth = 4; ctx.stroke();
    }

    const fx = {};
    for (const e of this.effects) {
      if (e.type === 'fly') continue;
      if (!fx[e.idx]) fx[e.idx] = [];
      fx[e.idx].push(e);
    }
    const g = this.geo();

    // ----- tiles -----
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const c = this.grid[idx];
      if (!c || c.kind === VOID) continue;
      // drop-in spawn animation, staggered by diagonal
      const delay = (x + y) * 0.035;
      const st = Math.max(0, Math.min(1, (this.spawnT - delay) / 0.38));
      let sc = easeOutBack(st);
      let ox = 0, oy = -(1 - st) * cell * 0.9, angle = c.dir * Math.PI / 2, flashAmt = 0, popAmt = 0;
      for (const e of fx[idx] || []) {
        if (e.type === 'bounce') { const k = Math.sin(Math.min(1, e.t / 0.32) * Math.PI) * cell * 0.22; ox = DX[e.dir] * k; oy += DY[e.dir] * k; }
        if (e.type === 'flash') flashAmt = 1 - e.t / 0.4;
        if (e.type === 'spin') angle = (e.from + easeOutCubic(Math.min(1, e.t / 0.25))) * Math.PI / 2;
        if (e.type === 'spinFull') angle = (c.dir + easeOutCubic(Math.min(1, e.t / 0.55)) * 4) * Math.PI / 2;
        if (e.type === 'wiggle') ox = Math.sin(e.t * 40) * cell * 0.06 * (1 - e.t / 0.3);
        if (e.type === 'quake') { const k = (1 - Math.min(1, e.t / 0.5)) * (e.amp || 1); ox += Math.sin(e.t * 62) * cell * 0.07 * k; oy += Math.cos(e.t * 51) * cell * 0.045 * k; }
        if (e.type === 'unlock' || e.type === 'reveal' || e.type === 'crack') popAmt = Math.sin(Math.min(1, e.t / 0.4) * Math.PI) * 0.12;
      }
      sc *= 1 + popAmt;
      const cx = pad + (x + 0.5) * cell + ox, cy = pad + (y + 0.5) * cell + oy;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sc, sc);
      ctx.globalAlpha = Math.min(1, st * 1.5);
      this.drawTile(ctx, c, angle, flashAmt);
      ctx.restore();

      if (this.hint && this.hint.idx === idx) {
        const pulse = 0.5 + 0.5 * Math.sin(Math.min(this.hint.t, 4) * 7);
        this.ring(ctx, cx, cy - d / 2, g, '255,214,102', pulse);
      } else if (this.lastIdx === idx && this.spawnT >= 1.2) {
        const pulse = 0.5 + 0.5 * Math.sin(this.t * 5);
        this.ring(ctx, cx, cy - d / 2, g, '255,255,255', pulse * 0.8);
      }
    }
    ctx.globalAlpha = 1;

    // ----- periodic light sweep over the slab -----
    if (this.sweepT != null) {
      const p = this.sweepT / 1.1;
      const bx = -0.25 * this.cssW + p * 1.5 * this.cssW;
      ctx.save();
      roundRect(ctx, 0, 0, this.cssW, surfH, 24); ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      ctx.transform(1, 0, -0.35, 1, 0, 0);
      const lg = ctx.createLinearGradient(bx - 70, 0, bx + 70, 0);
      lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,0.11)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(bx - 80, -10, 160, surfH + 20);
      ctx.restore();
    }

    // ----- shockwave rings -----
    if (this.shockwaves.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const sw of this.shockwaves) {
        const prog = Math.min(1, Math.max(0, sw.t / Math.max(0.01, sw.dur)));
        const ease = easeOutCubic(prog);
        const r = Math.max(0.5, sw.r0 + (sw.rMax - sw.r0) * ease);
        const alpha = Math.max(0, Math.min(1, (1 - prog) * 0.85));
        const lw = Math.max(0.6, (1 - prog) * 3.6);

        ctx.beginPath();
        ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = sw.color || '#ffd166';
        ctx.globalAlpha = alpha;
        ctx.lineWidth = lw;
        ctx.stroke();

        // Inner subtle glow ring
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, Math.max(0.5, r - 2), 0, Math.PI * 2);
        ctx.strokeStyle = sw.glowColor || 'rgba(255,255,255,0.75)';
        ctx.globalAlpha = alpha * 0.6;
        ctx.lineWidth = lw * 0.7;
        ctx.stroke();
      }
      ctx.restore();
    }

    // ----- particles (sparkling diamond shards + dots/confetti) -----
    for (const p of this.particles) {
      const a = Math.max(0, Math.min(1, 1 - p.t / Math.max(0.001, p.life)));
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;

      if (p.shape === 'petal') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle || 0);
        const sz = Math.max(0.1, p.size * (0.6 + 0.5 * a));
        ctx.beginPath();
        ctx.moveTo(0, -sz);
        ctx.quadraticCurveTo(sz * 0.75, -sz * 0.2, sz * 0.2, sz * 0.85);
        ctx.quadraticCurveTo(-sz * 0.75, -sz * 0.2, 0, -sz);
        ctx.fill();
        ctx.restore();
      } else if (p.shape === 'flame') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle || 0);
        const sz = Math.max(0.1, p.size * (0.7 + 0.4 * a));
        ctx.beginPath();
        ctx.moveTo(0, -sz * 1.2);
        ctx.quadraticCurveTo(sz * 0.85, 0, 0, sz * 0.85);
        ctx.quadraticCurveTo(-sz * 0.85, 0, 0, -sz * 1.2);
        ctx.fill();
        if (sz > 3.4) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, sz * 0.1, sz * 0.24, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (p.shape === 'electric') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle || 0);
        const sz = Math.max(0.1, p.size * (0.6 + 0.5 * a));
        ctx.beginPath();
        ctx.moveTo(-sz * 0.7, -sz);
        ctx.lineTo(sz * 0.35, -sz * 0.2);
        ctx.lineTo(-sz * 0.35, sz * 0.3);
        ctx.lineTo(sz * 0.7, sz);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.8, sz * 0.4);
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      } else if (p.shape === 'star') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle || 0);
        const sz = Math.max(0.1, p.size * (0.6 + 0.5 * a));
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const r = (k % 2 === 0) ? sz : sz * 0.35;
          const ang = k * Math.PI / 4;
          if (k === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
          else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (p.shape === 'diamond') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle || 0);
        const sz = Math.max(0.1, p.size * (0.6 + 0.4 * a));
        ctx.beginPath();
        ctx.moveTo(0, -sz);
        ctx.lineTo(sz * 0.4, 0);
        ctx.lineTo(0, sz);
        ctx.lineTo(-sz * 0.4, 0);
        ctx.closePath();
        ctx.fill();
        // Bright core highlight on larger shards
        if (sz > 3.8) {
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = Math.max(0, a * 0.85);
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(0.1, sz * 0.22), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (p.rect) {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate((p.t || 0) * (p.spin || 0));
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore();
      } else {
        const rad = Math.max(0.1, p.size * a);
        ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // ----- floating score texts -----
    for (const f of this.floaters) {
      const k = Math.min(1, f.t / 0.9);
      const alpha = k < 0.7 ? 1 : Math.max(0, 1 - (k - 0.7) / 0.3);
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${Math.round(cell * 0.38)}px "Segoe UI", Roboto, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    // ----- tutorial hand -----
    if (this.pointer != null && this.grid[this.pointer]) {
      const [cx, cy0] = this.cellCenter(this.pointer);
      const cy = cy0 - d / 2;
      const bob = Math.sin(this.pointerT * 6) * cell * 0.08;
      const ring = (this.pointerT * 1.2) % 1;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath(); ctx.arc(0, 0, cell * (0.3 + ring * 0.35), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,255,255,${0.8 * (1 - ring)})`; ctx.lineWidth = 3; ctx.stroke();
      ctx.translate(cell * 0.3, cell * 0.36 + bob);
      ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
      const fw = cell * 0.16, fh = cell * 0.46;
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#2b2b45'; ctx.lineWidth = 2;
      roundRect(ctx, -fw / 2, -fh * 0.55, fw, fh, fw / 2); ctx.fill(); ctx.stroke();
      roundRect(ctx, -fw * 0.3, fh * 0.1, fw * 1.9, fh * 0.5, fw * 0.6); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // ----- compass holographic step highlights -----
    if (this.compassHints && this.compassHints.length > 0) {
      for (let i = 0; i < this.compassHints.length; i++) {
        const hIdx = this.compassHints[i];
        if (this.grid[hIdx]) {
          const [cx, cy] = this.cellCenter(hIdx);
          const pulse = 0.5 + 0.5 * Math.sin(this.t * 8 + i);
          this.ring(ctx, cx, cy - d / 2, g, '90,209,255', pulse);
          ctx.save();
          ctx.translate(cx, cy - d / 2);
          ctx.beginPath();
          ctx.arc(0, 0, cell * 0.22, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(10, 25, 50, 0.88)';
          ctx.fill();
          ctx.strokeStyle = '#5ad1ff';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.font = `900 ${Math.round(cell * 0.26)}px "Segoe UI", Roboto, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(String(i + 1), 0, 1);
          ctx.restore();
        }
      }
    }

    // ----- power-up targeting reticle border -----
    if (this.powerupMode) {
      roundRect(ctx, 0, 0, this.cssW, surfH, 24);
      ctx.strokeStyle = this.powerupMode === 'hammer' ? 'rgba(255, 180, 0, 0.85)' : (this.powerupMode === 'ghost' ? 'rgba(195, 181, 255, 0.9)' : 'rgba(90, 209, 255, 0.85)');
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 8]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // ----- red edge flash on mistakes -----
    if (this.hurt > 0) {
      const gr = ctx.createRadialGradient(this.cssW / 2, surfH / 2, Math.min(this.cssW, surfH) * 0.35, this.cssW / 2, surfH / 2, Math.max(this.cssW, surfH) * 0.7);
      gr.addColorStop(0, 'rgba(255,40,40,0)'); gr.addColorStop(1, `rgba(255,40,40,${this.hurt * 1.4})`);
      roundRect(ctx, 0, 0, this.cssW, this.cssH, 24);
      ctx.fillStyle = gr; ctx.fill();
    }
  }

  drawPortalTile(ctx, c, g) {
    const d = this.depth;
    const color = c.color || (c.portalId === 'B' ? '#ff8fd0' : '#5ad1ff');
    ctx.save();
    ctx.translate(0, -d / 2);
    const pulse = 0.5 + 0.5 * Math.sin(this.t * 5);
    ctx.beginPath();
    ctx.arc(0, 0, g.s * 0.44, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3 + pulse * 2;
    ctx.stroke();
    ctx.rotate(this.t * 2 * (c.portalId === 'B' ? -1 : 1));
    ctx.beginPath();
    ctx.arc(0, 0, g.s * 0.32, 0, Math.PI * 2);
    ctx.setLineDash([g.s * 0.15, g.s * 0.12]);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.save();
    ctx.translate(0, -d / 2);
    ctx.beginPath();
    ctx.arc(0, 0, g.s * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = '#111528';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = `900 ${Math.round(g.s * 0.26)}px "Segoe UI", Roboto, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(c.portalId || 'P', 0, 1);
    ctx.restore();
  }

  // Draws one tile (base sprite + live chevron + badges + overlays) centred on its slot.
  drawTile(ctx, c, angle, flashAmt, flying = false) {
    const g = this.geo();
    const d = this.depth;
    if (c.kind === STONE) { this.blit(ctx, this.tileSprite('stone'), g); return; }
    if (c.kind === PORTAL) { this.drawPortalTile(ctx, c, g); return; }
    const kind = c.fog ? 'fog' : c.key ? 'key' : 'arrow';
    this.blit(ctx, this.tileSprite(kind), g);

    if (flashAmt > 0) {
      roundRect(ctx, -g.s / 2, -g.s / 2 - d / 2, g.s, g.s, g.r);
      ctx.fillStyle = `rgba(255,60,60,${flashAmt * 0.75})`; ctx.fill();
    }

    if (!c.fog) {
      // embossed chevron on the top face
      ctx.save();
      ctx.translate(0, -d / 2);
      ctx.rotate(angle);
      const a = g.s * 0.26;
      ctx.lineWidth = Math.max(3, g.s * 0.17); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(-a, a * 0.45); ctx.lineTo(0, -a * 0.55); ctx.lineTo(a, a * 0.45);
      ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.stroke();
      ctx.translate(0, -2);
      const chev = c.key ? '#5a3a00' : (this.palette.chevron || '#ffffff');
      if (this.palette.glow && !c.key) {
        // neon-style halo: a wide translucent stroke under the glyph (no shadowBlur)
        ctx.lineWidth = Math.max(6, g.s * 0.3); ctx.strokeStyle = this.palette.glow; ctx.stroke();
        ctx.lineWidth = Math.max(3, g.s * 0.17);
      }
      ctx.strokeStyle = chev; ctx.stroke();
      if (!c.key) {
        // subtle highlight on the glyph
        ctx.translate(0, 1);
        ctx.lineWidth = Math.max(1.5, g.s * 0.06);
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.moveTo(-a, a * 0.45); ctx.lineTo(0, -a * 0.55); ctx.lineTo(a, a * 0.45); ctx.stroke();
      }
      ctx.restore();
    }

    if (c.spin) this.blit(ctx, this.overlaySprite('spin'), g);
    const bonusVal = c.bonus || c.link;
    if (bonusVal) this.blit(ctx, this.overlaySprite('bonus' + bonusVal), g);
    if (c.bomb) this.blit(ctx, this.overlaySprite('bomb'), g);
    if (c.bossCore) {
      const auraPulse = 0.5 + 0.5 * Math.sin(this.t * 6);
      this.ring(ctx, 0, 0, g, '255,215,0', auraPulse);
      this.blit(ctx, this.overlaySprite('bossCore'), g);
    }
    if (c.ice) this.blit(ctx, this.tileSprite('ice'), g);
    if (c.lock) this.blit(ctx, this.tileSprite('lock'), g);
  }

  // Spinner ring, bomb, bossCore, and bonus badges
  overlaySprite(kind) {
    const g = this.geo(), d = this.depth;
    return this.sprite('ov:' + kind, g.sw, g.sh, (c) => {
      c.translate(0, -d / 2);
      if (kind === 'spin') {
        c.beginPath(); c.arc(0, 0, Math.max(1, g.s * 0.42), 0, Math.PI * 2);
        c.setLineDash([g.s * 0.12, g.s * 0.09]);
        c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = Math.max(2, g.s * 0.06);
        c.shadowColor = 'rgba(0,0,0,0.4)'; c.shadowBlur = 3; c.shadowOffsetY = 1;
        c.stroke();
      } else if (kind === 'bomb') {
        const br = Math.max(8, g.s * 0.18);
        c.translate(-g.s * 0.32, -g.s * 0.32);
        c.beginPath(); c.arc(0, 0, br, 0, Math.PI * 2);
        c.fillStyle = '#ff4d4d'; c.fill();
        c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.stroke();
        // bomb: dark body, short fuse, small spark (drawn, no text glyph)
        const bb = br * 0.5;
        c.beginPath(); c.arc(-bb * 0.1, bb * 0.3, bb, 0, Math.PI * 2);
        c.fillStyle = '#1f2937'; c.fill();
        c.beginPath(); c.moveTo(bb * 0.5, -bb * 0.4); c.lineTo(bb * 1.1, -bb * 1.1);
        c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(1, br * 0.14); c.lineCap = 'round'; c.stroke();
        c.beginPath(); c.arc(bb * 1.25, -bb * 1.25, Math.max(1.2, br * 0.16), 0, Math.PI * 2);
        c.fillStyle = '#ffd166'; c.fill();
      } else if (kind === 'bossCore') {
        const br = Math.max(8, g.s * 0.18);
        c.translate(0, -g.s * 0.34);
        // crown: 5-point zigzag polygon filled gold (drawn, no text glyph)
        const cw = br * 1.4, chh = br * 1.0;
        c.beginPath();
        c.moveTo(-cw / 2, chh / 2); c.lineTo(-cw / 2, -chh * 0.3); c.lineTo(-cw * 0.25, -chh * 0.05);
        c.lineTo(0, -chh / 2); c.lineTo(cw * 0.25, -chh * 0.05); c.lineTo(cw / 2, -chh * 0.3);
        c.lineTo(cw / 2, chh / 2); c.closePath();
        c.fillStyle = '#ffd700'; c.fill();
        c.strokeStyle = '#b45309'; c.lineWidth = Math.max(1, br * 0.1); c.lineJoin = 'round'; c.stroke();
      } else {
        const id = parseInt(String(kind).replace(/\D/g, ''), 10) || 1;
        const br = Math.max(8, g.s * 0.18);
        c.translate(g.s * 0.32, -g.s * 0.32);
        c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 5; c.shadowOffsetY = 2;
        c.beginPath(); c.arc(0, 0, br, 0, Math.PI * 2);
        const bgGrad = c.createLinearGradient(-br, -br, br, br);
        if (id === 2) {
          bgGrad.addColorStop(0, '#5ee29a'); bgGrad.addColorStop(1, '#22a866');
        } else {
          bgGrad.addColorStop(0, '#ffe08a'); bgGrad.addColorStop(1, '#ff9f1c');
        }
        c.fillStyle = bgGrad; c.fill();
        c.shadowColor = 'transparent';
        c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1.5; c.stroke();
        c.font = `900 ${Math.round(br * 1.25)}px "Segoe UI", Roboto, sans-serif`;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = '#2b1b00';
        c.fillText(`+${id}`, 0, 1);
      }
    });
  }

  // Pulsing highlight ring without shadowBlur: a wide soft stroke under a crisp one.
  ring(ctx, cx, cy, g, rgb, pulse) {
    ctx.save();
    ctx.translate(cx, cy);
    roundRect(ctx, -g.s / 2 - 3, -g.s / 2 - 3, g.s + 6, g.s + 6, g.r + 2);
    ctx.strokeStyle = `rgba(${rgb},${0.12 + 0.18 * pulse})`; ctx.lineWidth = 10 + pulse * 6; ctx.stroke();
    ctx.strokeStyle = `rgba(${rgb},${0.5 + 0.5 * pulse})`; ctx.lineWidth = 3 + pulse * 2; ctx.stroke();
    ctx.restore();
  }

  blit(ctx, cv, g) { ctx.drawImage(cv, -g.sw / 2, -g.sh / 2, g.sw, g.sh); }
}
