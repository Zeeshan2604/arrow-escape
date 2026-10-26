import { DX, DY, ARROW, STONE, tracePath, neighborsOf } from './levelgen.js';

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
    this.events = events;           // { onTap(result) }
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
    this.hurt = 0; this.glow = 0; this.shake = 0;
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
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 18;
    roundRect(ctx, 0, slab, this.cssW, surfH, 24); ctx.fillStyle = shade(this.palette.board, -0.55); ctx.fill();
    ctx.restore();
    roundRect(ctx, 0, slab, this.cssW, surfH, 24);
    const eg = ctx.createLinearGradient(0, surfH, 0, surfH + slab);
    eg.addColorStop(0, shade(this.palette.board, -0.35)); eg.addColorStop(1, shade(this.palette.board, -0.7));
    ctx.fillStyle = eg; ctx.fill();
    roundRect(ctx, 0, 0, this.cssW, surfH, 24);
    const sg = ctx.createLinearGradient(0, 0, this.cssW, surfH);
    sg.addColorStop(0, shade(this.palette.board, 0.12)); sg.addColorStop(1, shade(this.palette.board, -0.1));
    ctx.fillStyle = sg; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1.5; ctx.stroke();
    const sr = Math.max(6, cell * 0.18);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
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
      (this.hint && this.hint.t < 4) || this.pointer != null || this.shake > 0 || this.hurt > 0 || this.glow > 0 ||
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

  // ---------- input ----------
  onPointer(e) {
    if (this.locked || !this.level || this.spawnT < 0.35) return;
    const idx = this.cellAt(e.clientX, e.clientY);
    if (idx < 0) return;
    this.tap(idx);
  }

  tap(idx) {
    const c = this.grid[idx];
    if (!c || c.kind !== ARROW) return;
    const { w, h } = this.level;
    const x = idx % w, y = Math.floor(idx / w);
    this.hint = null;
    this.wake();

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
    this.spawnFlyingArrow(x, y, c);
    this.grid[idx] = null;
    this.impactBurst(x, y, { key: !!c.key, bonus: bonusTaps > 0 });
    if (c.key) this.unlockAll();
    this.revealAround(idx);
    this.updateLast();
    this.wake();
    // Synchronously redraw right away so canvas never lags behind departing arrow
    try { this.draw(0); } catch (e) { /* ignore */ }
    this.events.onTap({ type: 'fly', idx, x, y, remaining: this.remaining(), free, key: !!c.key, bonusTaps });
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
    el.className = `flying-arrow fly-dir-${cellData.dir}`;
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

    let badges = '';
    if (cellData.key) {
      badges += `<svg class="flying-key-badge" viewBox="0 0 24 24"><circle cx="7.5" cy="15.5" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10.7 12.3L21 2M16 7l3 3M13 10l3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
    }
    const bonusVal = cellData.bonus || cellData.link;
    if (bonusVal) {
      badges += `<div class="flying-bonus-badge">+${bonusVal}</div>`;
    }

    el.innerHTML = `
      <div class="arrow-gloss"></div>
      <div class="arrow-trail">
        <div class="trail-glow"></div>
        <i class="trail-line line-1"></i>
        <i class="trail-line line-2"></i>
        <i class="trail-line line-3"></i>
      </div>
      <svg class="flying-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 16 L12 8 L20 16" />
      </svg>
      ${badges}
    `;

    el.addEventListener('animationend', () => el.remove());
    setTimeout(() => { if (el.parentNode) el.remove(); }, 600);
    this.flightLayer.appendChild(el);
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

    // 2. Sparkling Diamond Shards (18-24 particles)
    const count = 18 + Math.floor(Math.random() * 7);
    const goldPalette = ['#ffd166', '#ffe08a', '#ffb703', '#ffffff'];
    const themePalette = [shade(c1, 0.35), c1, c2, '#ffffff', '#ffd166'];
    const palette = isKey ? goldPalette : themePalette;

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const speed = 90 + Math.random() * 190;
      const size = 3.5 + Math.random() * 4.5;
      const life = 0.45 + Math.random() * 0.3;
      const color = palette[Math.floor(Math.random() * palette.length)];

      this.particles.push({
        shape: 'diamond',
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
    if (this.glow > 0) this.glow = Math.max(0, this.glow - dt);
    if (this.hint) this.hint.t += dt;
    if (this.lastIdx >= 0) this.lastPulseT = (this.lastPulseT || 0) + dt;

    // shockwave expansion
    for (const sw of this.shockwaves) sw.t += dt;
    this.shockwaves = this.shockwaves.filter(sw => sw.t < sw.dur);

    for (const e of this.effects) e.t += dt;
    const life = { bounce: 0.32, flash: 0.4, crack: 0.3, spin: 0.25, wiggle: 0.3, unlock: 0.4, reveal: 0.4 };
    this.effects = this.effects.filter(e => e.t < (life[e.type] || 0.35));

    for (const p of this.particles) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.shape === 'diamond') {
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
      if (!c) continue;
      // drop-in spawn animation, staggered by diagonal
      const delay = (x + y) * 0.035;
      const st = Math.max(0, Math.min(1, (this.spawnT - delay) / 0.38));
      let sc = easeOutBack(st);
      let ox = 0, oy = -(1 - st) * cell * 0.9, angle = c.dir * Math.PI / 2, flashAmt = 0, popAmt = 0;
      for (const e of fx[idx] || []) {
        if (e.type === 'bounce') { const k = Math.sin(Math.min(1, e.t / 0.32) * Math.PI) * cell * 0.22; ox = DX[e.dir] * k; oy += DY[e.dir] * k; }
        if (e.type === 'flash') flashAmt = 1 - e.t / 0.4;
        if (e.type === 'spin') angle = (e.from + easeOutCubic(Math.min(1, e.t / 0.25))) * Math.PI / 2;
        if (e.type === 'wiggle') ox = Math.sin(e.t * 40) * cell * 0.06 * (1 - e.t / 0.3);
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

      if (p.shape === 'diamond') {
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

    // ----- red edge flash on mistakes -----
    if (this.hurt > 0) {
      const gr = ctx.createRadialGradient(this.cssW / 2, surfH / 2, Math.min(this.cssW, surfH) * 0.35, this.cssW / 2, surfH / 2, Math.max(this.cssW, surfH) * 0.7);
      gr.addColorStop(0, 'rgba(255,40,40,0)'); gr.addColorStop(1, `rgba(255,40,40,${this.hurt * 1.4})`);
      roundRect(ctx, 0, 0, this.cssW, this.cssH, 24);
      ctx.fillStyle = gr; ctx.fill();
    }
  }

  // Draws one tile (base sprite + live chevron + badges + overlays) centred on its slot.
  drawTile(ctx, c, angle, flashAmt, flying = false) {
    const g = this.geo();
    const d = this.depth;
    if (c.kind === STONE) { this.blit(ctx, this.tileSprite('stone'), g); return; }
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
    if (c.ice) this.blit(ctx, this.tileSprite('ice'), g);
    if (c.lock) this.blit(ctx, this.tileSprite('lock'), g);
  }

  // Spinner ring and bonus badges are static per tile, so they are cached too
  // (shadows and text are the costly parts).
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
