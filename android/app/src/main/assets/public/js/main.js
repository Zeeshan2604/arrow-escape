import { CHAPTERS, LEVELS_PER_CHAPTER, TOTAL_LEVELS, chapterOf, indexInChapter } from './chapters.js';
import { generateLevel, generateDaily, tracePath } from './levelgen.js';
import { Board } from './board.js';
import { Sound, Music } from './audio.js';
import { Save } from './storage.js';
import { THEMES, themeById } from './themes.js';
import { Ads } from './ads.js';
import { Network } from './network.js';

const $ = (id) => document.getElementById(id);
const HINTS_FREE = 3;          // free hints per level
const HINT_COST = 30;          // coins for each extra hint
const MOVES_COST = 50;         // coins for +5 moves when out of moves
const MOVES_BOOST = 5;
const LOGIN_REWARDS = [50, 60, 70, 80, 100, 120, 200];
const MAX_COMBO_MULT = 10;

// Inline SVG icon from the sprite in index.html
const ic = (name, cls = '') => `<svg class="ic ${cls}"><use href="#i-${name}"/></svg>`;
const starRow = (n, total = 3) => Array.from({ length: total }, (_, i) => ic('star', i < n ? 'on' : 'off')).join('');

// Native Capacitor Haptics plugin getter with robust error-safe fallback
function getNativeHaptics() {
  if (typeof window !== 'undefined' && window.Capacitor) {
    if (window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics) {
      return window.Capacitor.Plugins.Haptics;
    }
    if (typeof window.Capacitor.registerPlugin === 'function') {
      try {
        return window.Capacitor.registerPlugin('Haptics');
      } catch (e) { /* ignore */ }
    }
  }
  return null;
}

// User gesture tracking for browsers requiring activation
let gestured = false;
const markGestured = () => { gestured = true; };
document.addEventListener('pointerdown', markGestured, { once: true, capture: true });
document.addEventListener('touchstart', markGestured, { once: true, capture: true });

export const Haptics = {
  isAvailable() {
    return !!getNativeHaptics() || (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function');
  },
  triggerWeb(pattern) {
    if (!gestured || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    try {
      navigator.vibrate(pattern);
    } catch (e) { /* ignore */ }
  },
  // Crisp tactile feedback for arrow moves (light click, combo crescendo, key pulse)
  clear({ combo = 1, isKey = false, isFree = false } = {}) {
    if (Save.get().haptics === false) return;
    const native = getNativeHaptics();
    if (native) {
      try {
        if (isKey) {
          native.impact({ style: 'HEAVY' });
        } else if (isFree) {
          native.impact({ style: 'LIGHT' });
        } else if (combo >= 5) {
          native.impact({ style: 'HEAVY' });
        } else if (combo >= 3) {
          native.impact({ style: 'MEDIUM' });
        } else {
          native.impact({ style: 'LIGHT' });
        }
      } catch (e) { /* fallback */ }
    }
    // Web fallback
    if (isKey) this.triggerWeb([15, 40, 25]);
    else if (isFree) this.triggerWeb(12);
    else if (combo >= 5) this.triggerWeb([12, 30, 15]);
    else if (combo >= 3) this.triggerWeb(14);
    else this.triggerWeb(10);
  },
  comboMilestone() {
    if (Save.get().haptics === false) return;
    const native = getNativeHaptics();
    if (native) {
      try { native.impact({ style: 'MEDIUM' }); } catch (e) { /* ignore */ }
    }
    this.triggerWeb([15, 25, 25]);
  },
  blocked() {
    if (Save.get().haptics === false) return;
    const native = getNativeHaptics();
    if (native) {
      try { native.notification({ type: 'WARNING' }); } catch (e) { /* ignore */ }
    }
    this.triggerWeb([25, 30, 25]);
  },
  win() {
    if (Save.get().haptics === false) return;
    const native = getNativeHaptics();
    if (native) {
      try { native.notification({ type: 'SUCCESS' }); } catch (e) { /* ignore */ }
    }
    this.triggerWeb([25, 50, 25, 50, 60]);
  },
  preview() {
    if (Save.get().haptics === false) return;
    const native = getNativeHaptics();
    if (native) {
      try { native.impact({ style: 'MEDIUM' }); } catch (e) { /* ignore */ }
    }
    this.triggerWeb(15);
  }
};
const vibrate = (pattern) => Haptics.triggerWeb(pattern);
// Music mood per chapter pair: calm, cool, bright, dark, space.
const moodFor = (chapter) => Math.min(4, Math.floor(chapter / 2));

const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const prettyDate = (key) => new Date(key + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const fmtTime = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ---------- screens ----------
let homeTimer = null;
let popping = false;
function show(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 'screen-' + name));
  clearInterval(homeTimer);
  if (name === 'home') { renderHome(); homeTimer = setInterval(renderHome, 1000); }
  if (name === 'levels') renderLevels();
  if (name !== 'game') {
    board.stop(); hideCoach(); Music.stop();
    $('leave-confirm').classList.add('hidden');
    if (game.lost) { game.lost = false; Save.get().winStreak = 0; Save.commit(); }
  }
  // One history entry while away from home, so the Android back button returns
  // to the home screen instead of closing the app.
  const inHistory = history.state && history.state.screen;
  if (name === 'home') { if (!popping && inHistory) history.back(); }
  else if (inHistory) history.replaceState({ screen: name }, '');
  else history.pushState({ screen: name }, '');
  if (name === 'home') checkLogin();
}
window.addEventListener('popstate', () => {
  if (!$('leave-confirm').classList.contains('hidden')) {
    closeLeaveConfirm();
    history.pushState({ screen: 'game' }, '');
    return;
  }
  if (hasProgressOnCurrentLevel()) {
    history.pushState({ screen: 'game' }, '');
    openLeaveConfirm();
    return;
  }
  popping = true;
  try {
    $('settings').classList.add('hidden');
    $('ad-diag').classList.add('hidden');
    $('trophies').classList.add('hidden');
    $('themes').classList.add('hidden');
    $('confirm').classList.add('hidden');
    $('leave-confirm').classList.add('hidden');
    $('choice').classList.add('hidden');
    show('home');
  } finally { popping = false; }
});
// Overlays opened from Home get a history entry too, so Back closes them instead of the app.
function openOverlay(id) {
  $(id).classList.remove('hidden');
  if (!(history.state && history.state.screen)) history.pushState({ screen: 'home', overlay: id }, '');
}
function closeOverlay(id) {
  $(id).classList.add('hidden');
  if (history.state && history.state.overlay === id) { popping = true; history.back(); setTimeout(() => { popping = false; }, 50); }
}

// ---------- themes ----------
let theme = themeById(Save.theme());
function paletteFor(ch) {
  return {
    colors: theme.tile || ch.colors,
    board: theme.board || ch.board,
    chevron: theme.chev,
    glow: theme.id === 'neon' ? 'rgba(46,240,198,0.35)' : null,
    // gold tiles would hide a gold key, so that theme gets an emerald key tile
    keyColors: theme.id === 'gold' ? ['#b9ffd9', '#2bb673', '#146b3f'] : null,
  };
}
function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function shadeHex(hex, t) {
  if (!hex || !hex.startsWith('#')) return hex;
  const [r, g, b] = hexToRgb(hex);
  const target = t < 0 ? 0 : 255;
  const factor = Math.abs(t);
  const nr = Math.round(r + (target - r) * factor);
  const ng = Math.round(g + (target - g) * factor);
  const nb = Math.round(b + (target - b) * factor);
  return `#${((1 << 24) + (nr << 16) + (ng << 8) + nb).toString(16).slice(1)}`;
}

const CHAPTER_SILHOUETTES = [
  // 0: Meadow
  {
    back: 'M0,210 C240,150 480,250 720,190 C960,130 1200,230 1440,180 L1440,320 L0,320 Z',
    front: 'M0,240 C200,190 440,270 680,220 C920,170 1160,250 1440,210 L1440,320 L0,320 Z',
    particleColor: 'rgba(94,226,154,0.5)',
  },
  // 1: Ocean
  {
    back: 'M0,190 C320,120 520,270 840,170 C1120,80 1300,250 1440,200 L1440,320 L0,320 Z',
    front: 'M0,230 C280,160 560,290 880,200 C1160,120 1340,270 1440,240 L1440,320 L0,320 Z',
    particleColor: 'rgba(90,209,255,0.5)',
  },
  // 2: Frost
  {
    back: 'M0,230 L180,130 L340,210 L560,100 L740,200 L980,90 L1180,220 L1340,120 L1440,210 L1440,320 L0,320 Z',
    front: 'M0,250 L140,170 L300,240 L500,140 L700,230 L920,130 L1120,250 L1300,160 L1440,230 L1440,320 L0,320 Z',
    particleColor: 'rgba(185,230,255,0.5)',
  },
  // 3: Canyon
  {
    back: 'M0,200 L220,200 L280,140 L520,140 L580,220 L820,220 L880,120 L1120,120 L1180,200 L1440,200 L1440,320 L0,320 Z',
    front: 'M0,230 L180,230 L240,180 L460,180 L520,250 L760,250 L820,160 L1040,160 L1100,230 L1440,230 L1440,320 L0,320 Z',
    particleColor: 'rgba(255,179,107,0.5)',
  },
  // 4: Candy
  {
    back: 'M0,220 C200,150 380,150 580,220 C780,290 960,140 1180,200 C1320,240 1380,190 1440,210 L1440,320 L0,320 Z',
    front: 'M0,250 C180,190 340,190 520,250 C700,310 880,180 1080,230 C1240,270 1340,220 1440,240 L1440,320 L0,320 Z',
    particleColor: 'rgba(255,143,208,0.5)',
  },
  // 5: Jungle
  {
    back: 'M0,210 C280,160 420,260 700,180 C980,100 1140,240 1440,170 L1440,320 L0,320 Z',
    front: 'M0,240 C240,190 460,290 740,220 C980,140 1200,270 1440,210 L1440,320 L0,320 Z',
    particleColor: 'rgba(168,255,107,0.5)',
  },
  // 6: Lava
  {
    back: 'M0,250 L240,140 L420,230 L680,110 L860,240 L1100,130 L1300,230 L1440,170 L1440,320 L0,320 Z',
    front: 'M0,270 L200,180 L380,260 L620,150 L800,270 L1040,170 L1240,260 L1440,210 L1440,320 L0,320 Z',
    particleColor: 'rgba(255,107,107,0.5)',
  },
  // 7: Night
  {
    back: 'M0,220 C300,170 500,240 800,180 C1100,120 1300,230 1440,190 L1440,320 L0,320 Z',
    front: 'M0,250 C260,200 480,270 760,210 C1040,150 1260,260 1440,220 L1440,320 L0,320 Z',
    particleColor: 'rgba(195,181,255,0.5)',
  },
  // 8: Neon
  {
    back: 'M0,230 L360,190 L720,230 L1080,190 L1440,230 L1440,320 L0,320 Z',
    front: 'M0,260 L360,220 L720,260 L1080,220 L1440,260 L1440,320 L0,320 Z',
    particleColor: 'rgba(123,255,234,0.5)',
  },
  // 9: Galaxy
  {
    back: 'M0,250 C400,150 800,150 1440,250 L1440,320 L0,320 Z',
    front: 'M0,270 C360,180 840,180 1440,270 L1440,320 L0,320 Z',
    particleColor: 'rgba(255,209,102,0.5)',
  }
];

export function applyChapterAtmosphere(el, chapterIndex, currentTheme) {
  if (!el) return;
  const ch = CHAPTERS[chapterIndex] || CHAPTERS[0];
  const t = currentTheme || theme;

  let bg = ch.baseBg || ch.bg;
  let bg2 = ch.depthBg || ch.bg;
  let glow1 = ch.glow1 || 'rgba(79,124,255,.20)';
  let glow2 = ch.glow2 || 'rgba(255,107,107,.16)';

  if (t.id === 'neon') {
    bg = '#000000';
    bg2 = ch.depthBg ? shadeHex(ch.depthBg, -0.45) : '#080d1e';
    glow1 = ch.glow1 || 'rgba(123,255,234,0.30)';
    glow2 = 'rgba(255,43,214,0.22)';
  } else if (t.id === 'gold') {
    bg = '#120608';
    bg2 = ch.depthBg ? shadeHex(ch.depthBg, -0.3) : '#2a0f14';
    glow1 = ch.glow1 || 'rgba(255,209,102,0.28)';
    glow2 = 'rgba(201,148,26,0.24)';
  } else if (t.id === 'ocean') {
    bg = '#04101f';
    bg2 = ch.depthBg ? shadeHex(ch.depthBg, -0.2) : '#0b2a4a';
    glow1 = ch.glow1 || 'rgba(90,209,255,0.26)';
    glow2 = 'rgba(30,144,255,0.22)';
  } else if (t.id === 'candy') {
    bg = '#1d0724';
    bg2 = ch.depthBg ? shadeHex(ch.depthBg, -0.15) : '#3b1f52';
    glow1 = ch.glow1 || 'rgba(255,143,208,0.26)';
    glow2 = 'rgba(255,90,165,0.22)';
  } else if (t.id === 'halloween') {
    bg = '#0d0612';
    bg2 = ch.depthBg ? shadeHex(ch.depthBg, -0.3) : '#2a0f3a';
    glow1 = ch.glow1 || 'rgba(255,122,0,0.26)';
    glow2 = 'rgba(138,60,255,0.22)';
  }

  el.style.setProperty('--bg', bg);
  el.style.setProperty('--bg2', bg2);
  el.style.setProperty('--ch-glow1', glow1);
  el.style.setProperty('--ch-glow2', glow2);

  // Update SVG vector silhouettes for this chapter
  const sil = CHAPTER_SILHOUETTES[chapterIndex] || CHAPTER_SILHOUETTES[0];
  const pathBack = $('scenery-path-back');
  const pathFront = $('scenery-path-front');
  if (pathBack && pathFront) {
    pathBack.setAttribute('d', sil.back);
    pathFront.setAttribute('d', sil.front);
  }
  const scenery = $('chapter-scenery');
  if (scenery) scenery.style.color = glow1;

  // Render 8 lightweight ambient floating particles matching chapter
  const partEl = $('chapter-particles');
  if (partEl && partEl.dataset.chapter !== String(chapterIndex)) {
    partEl.dataset.chapter = String(chapterIndex);
    partEl.innerHTML = Array.from({ length: 8 }, (_, i) => {
      const left = 5 + (i * 12) + (Math.floor((i * 17) % 7));
      const size = 3 + (i % 3) * 2;
      const dur = 7 + (i % 4) * 2;
      const delay = -(i * 1.2);
      return `<div class="ambient-particle" style="left:${left}%;width:${size}px;height:${size}px;background:${sil.particleColor};box-shadow:0 0 8px ${sil.particleColor};--dur:${dur}s;--delay:${delay}s;"></div>`;
    }).join('');
  }
}

// Cinematic Chapter Transition Animation
let chapterTransitionTimer = null;
export function showChapterTransition(chapterIndex, onDone) {
  const ch = CHAPTERS[chapterIndex] || CHAPTERS[0];
  const overlay = $('chapter-transition');
  if (!overlay) { if (onDone) onDone(); return; }

  $('ct-eyebrow').textContent = `CHAPTER ${chapterIndex + 1}`;
  $('ct-title').textContent = ch.name;
  $('ct-desc').textContent = ch.intro || 'Clear all arrows to advance!';
  $('ct-badge').textContent = `20 Levels · ${ch.mech ? ch.mech.title : 'Meadow'}`;
  
  const iconId = ch.mech ? ch.mech.icon : 'play';
  $('ct-icon').innerHTML = `<svg class="ic"><use href="#i-${iconId}"/></svg>`;

  Sound.milestone();
  Haptics.clear({ combo: 5 });

  overlay.classList.remove('hidden', 'fade-out');
  clearTimeout(chapterTransitionTimer);

  const dismiss = () => {
    clearTimeout(chapterTransitionTimer);
    overlay.classList.add('fade-out');
    setTimeout(() => {
      overlay.classList.add('hidden');
      overlay.classList.remove('fade-out');
      if (onDone) onDone();
    }, 380);
  };

  overlay.onclick = dismiss;
  chapterTransitionTimer = setTimeout(dismiss, 1900);
}

// Fullscreen Dynamic Sparkles & Visual FX (In-Game Milestone Chapter Transition)
let sparkleFxTimer = null;
export function playChapterSparkleFX(toChapter, onDone) {
  const ch = CHAPTERS[toChapter] || CHAPTERS[0];
  const overlay = $('chapter-sparkle-fx');
  if (!overlay) { if (onDone) onDone(); return; }

  // Sound & Haptic celebration
  Sound.milestone();
  Haptics.win();

  // Morph atmosphere and terrain to destination chapter immediately
  applyChapterAtmosphere($('screen-game'), toChapter, theme);

  const starContainer = $('cs-stars');
  if (starContainer) {
    const tVars = (theme && theme.vars) ? theme.vars : {};
    const tPalette = (theme && theme.palette && theme.palette.colors) ? theme.palette.colors : [];
    const colors = [
      tVars['--star'] || '#ffd166',
      tVars['--accent'] || '#ffb703',
      tPalette[0] || tVars['--primary'] || '#4f7cff',
      tPalette[1] || tVars['--primary2'] || '#7c5cff',
      tVars['--accent2'] || '#ff6b6b',
      '#ffffff',
    ].filter(Boolean);
    const shapes = [
      'M12 0 L15 9 L24 12 L15 15 L12 24 L9 15 L0 12 L9 9 Z',
      'M12 2 L22 12 L12 22 L2 12 Z',
      'M12 0 L14 8 L22 6 L16 12 L22 18 L14 16 L12 24 L10 16 L2 18 L8 12 L2 6 L10 8 Z',
    ];

    let html = '';
    const numStars = 40;
    for (let i = 0; i < numStars; i++) {
      const angle = (i / numStars) * (Math.PI * 2) + (Math.random() * 0.4 - 0.2);
      const dist = 130 + Math.random() * 260;
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist;
      const dur = (0.85 + Math.random() * 0.5).toFixed(2);
      const size = 12 + Math.floor(Math.random() * 18);
      const col = colors[i % colors.length];
      const shape = shapes[i % shapes.length];
      const rot = Math.round((Math.random() * 720 - 360));

      html += `<div class="cs-star" style="--tx:${tx.toFixed(1)}px;--ty:${ty.toFixed(1)}px;--dur:${dur}s;">
        <svg class="cs-star-shape" viewBox="0 0 24 24" style="--size:${size}px;--col:${col};--dur:${dur}s;--rot:${rot}deg;">
          <path d="${shape}" fill="currentColor" />
        </svg>
      </div>`;
    }
    starContainer.innerHTML = html;
  }

  overlay.classList.remove('hidden');
  clearTimeout(sparkleFxTimer);

  // Mark chapter intro as seen so no blocking intro dialog pops up
  Save.markIntro(toChapter);

  // Transition to next level smoothly during sparkle burst
  let doneCalled = false;
  const finish = () => {
    if (!doneCalled) {
      doneCalled = true;
      if (onDone) onDone();
    }
  };

  setTimeout(finish, 600);

  sparkleFxTimer = setTimeout(() => {
    overlay.classList.add('hidden');
    if (starContainer) starContainer.innerHTML = '';
  }, 1450);
}

function applyTheme(id) {
  theme = themeById(id);
  const root = document.documentElement.style;
  for (const k of Object.keys(theme.vars)) root.setProperty(k, theme.vars[k]);
  root.setProperty('--blob1', theme.blobs[0]);
  root.setProperty('--blob2', theme.blobs[1]);
  document.body.dataset.theme = theme.id;
  document.querySelectorAll('.drift use').forEach(u => u.setAttribute('href', '#i-' + theme.drift));
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme.vars['--bg']);
  if (game.data) {
    const ch = CHAPTERS[game.data.chapter];
    board.setPalette(paletteFor(ch));
    applyChapterAtmosphere($('screen-game'), game.data.chapter, theme);
  }
  applyChapterAtmosphere($('screen-levels'), viewChapter, theme);
}
let armedTheme = null;
function renderThemes() {
  const s = Save.get();
  $('themes-coins').textContent = s.coins;
  $('theme-grid').innerHTML = THEMES.map(t => {
    const owned = !!s.themes[t.id], active = s.theme === t.id;
    let tag;
    if (active) tag = `<span class="theme-price active">${ic('check')} In use</span>`;
    else if (owned) tag = `<span class="theme-price owned">${t.price ? 'Use' : 'Free · Use'}</span>`;
    else if (armedTheme === t.id) tag = `<span class="theme-price confirm">Tap to buy ${ic('coin')}${t.price}</span>`;
    else if (s.coins < t.price) tag = `<span class="theme-price poor">${ic('lock')} ${ic('coin')}${t.price}</span>`;
    else tag = `<span class="theme-price">${ic('unlock')} Buy ${ic('coin')}${t.price}</span>`;
    return `<button class="theme-card${active ? ' active' : ''}${owned ? '' : ' locked'}" data-theme="${t.id}" style="--tp-1:${t.preview[0]};--tp-2:${t.preview[1]};--tp-bg:${t.preview[2]};--tp-chev:${t.chev};--tp-accent:${t.vars['--accent']}">
      <div class="tp"><i></i><i></i><i></i>${ic(t.icon, 'tp-ico')}${owned ? '' : `<span class="tp-lock">${ic('lock')}</span>`}</div>
      <span class="theme-name">${t.name}</span><span class="theme-desc">${t.desc}</span>${tag}</button>`;
  }).join('');
  $('theme-grid').querySelectorAll('.theme-card').forEach(b => b.addEventListener('click', () => pickTheme(b.dataset.theme)));
  setTimeout(hints.themes, 0);
}
function pickTheme(id) {
  const t = themeById(id);
  if (Save.theme() === id) { Sound.tap(); return; }
  if (Save.ownsTheme(id)) {
    Sound.buy(); Save.setTheme(id); applyTheme(id); armedTheme = null; renderThemes();
    toast(`${ic('palette')}${t.name} theme applied`);
    return;
  }
  if (Save.coins() < t.price) { Sound.locked(); bumpCoins(true); toast(`${ic('coin')}Need ${t.price} coins for ${t.name}. Win levels to earn more!`); return; }
  if (armedTheme !== id) { Sound.tap(); armedTheme = id; renderThemes(); return; }
  // second tap: buy and apply
  Save.buyTheme(id, t.price);
  armedTheme = null;
  Sound.unlockAll(); vibrate([20, 30, 20]);
  bumpCoins();
  Save.setTheme(id); applyTheme(id);
  renderThemes();
  toast(`${ic('palette')}${t.name} unlocked and applied!`, true);
  announce(checkAchievements(null));
}
function openThemes() {
  Sound.unlock(); Sound.tap();
  armedTheme = null;
  $('settings').classList.add('hidden');
  renderThemes();
  openOverlay('themes');
}
document.querySelectorAll('[data-themes]').forEach(b => b.addEventListener('click', openThemes));
$('themes-close').addEventListener('click', () => { Sound.tap(); closeOverlay('themes'); });

// ---------- scroll edge hints ----------
// Shows a fade at the top/bottom of a scroll area only while more content
// exists in that direction. Returns a refresh function for after re-rendering.
function scrollHints(wrapId) {
  const wrap = $(wrapId), el = wrap.querySelector('.scroll');
  const update = () => {
    wrap.classList.toggle('can-up', el.scrollTop > 4);
    wrap.classList.toggle('can-down', el.scrollTop + el.clientHeight < el.scrollHeight - 4);
  };
  el.addEventListener('scroll', update, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(update).observe(el);
  update();
  return update;
}
const hints = { levels: scrollHints('levels-wrap'), ach: scrollHints('ach-wrap'), themes: scrollHints('themes-wrap') };

// ---------- small DOM effects ----------
// Coins that fly from one element to another (Web Animations API, composited transforms only).
function flyCoins(fromEl, toEl, n = 8) {
  const layer = $('fx-layer');
  if (!fromEl || !toEl || !layer || !fromEl.animate) return;
  const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const sx = a.left + a.width / 2, sy = a.top + a.height / 2, tx = b.left + b.width / 2, ty = b.top + b.height / 2;
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div');
    el.className = 'fx-coin';
    el.innerHTML = ic('coin');
    el.style.left = sx + 'px'; el.style.top = sy + 'px';
    layer.appendChild(el);
    const ox = (Math.random() - 0.5) * 90, oy = (Math.random() - 0.5) * 60;
    const anim = el.animate([
      { transform: 'translate(0,0) scale(.4)', opacity: 0 },
      { transform: `translate(${ox}px,${oy}px) scale(1.1)`, opacity: 1, offset: 0.25 },
      { transform: `translate(${tx - sx}px,${ty - sy}px) scale(.6)`, opacity: 1 },
    ], { duration: 650 + Math.random() * 250, delay: i * 45, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'forwards' });
    anim.onfinish = () => { el.remove(); if (i === n - 1) bumpCoins(); Sound.coin(i); };
  }
}
// Little sparks bursting out of an element (used when stars light up).
function sparks(el, n = 7) {
  const layer = $('fx-layer');
  if (!el || !layer || !el.animate) return;
  const r = el.getBoundingClientRect();
  if (!r.width) return;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('div');
    s.className = 'fx-spark';
    s.style.left = cx + 'px'; s.style.top = cy + 'px';
    layer.appendChild(s);
    const ang = (i / n) * Math.PI * 2 + Math.random() * 0.5, dist = 26 + Math.random() * 26;
    const anim = s.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${Math.cos(ang) * dist}px,${Math.sin(ang) * dist}px) scale(0)`, opacity: 0 },
    ], { duration: 500 + Math.random() * 200, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' });
    anim.onfinish = () => s.remove();
  }
}
document.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', () => { Sound.tap(); show(b.dataset.nav); }));

// ---------- coins ----------
function renderCoins() {
  $('home-coin-num').textContent = Save.coins();
  $('game-coin-num').textContent = Save.coins();
}
function bumpCoins(bad = false) {
  renderCoins();
  for (const id of ['home-coins', 'game-coins']) {
    const el = $(id);
    el.classList.remove('bump', 'bad'); void el.offsetWidth; el.classList.add(bad ? 'bad' : 'bump');
  }
}
function spend(amount, what) {
  if (!Save.spendCoins(amount)) {
    toast(`${ic('coin')}Need ${amount} coins for ${what}. Win levels to earn more!`);
    bumpCoins(true);
    Sound.locked();
    return false;
  }
  Sound.buy();
  bumpCoins();
  return true;
}

// ---------- home ----------
function renderHome() {
  const s = Save.get();
  const lvl = Math.min(Save.unlocked(), TOTAL_LEVELS);
  $('home-level-label').textContent = `Level ${lvl} · ${CHAPTERS[chapterOf(lvl)].name}`;
  $('home-streak-num').textContent = s.loginStreak;
  renderCoins();
  // chapter progress strip: levels cleared in the chapter the player is on
  const ci = chapterOf(lvl);
  applyChapterAtmosphere($('screen-home'), ci, theme);
  let chDone = 0;
  for (let k = ci * LEVELS_PER_CHAPTER + 1; k <= (ci + 1) * LEVELS_PER_CHAPTER; k++) if (Save.starsFor(k)) chDone++;
  $('home-chapter').textContent = `Chapter ${ci + 1} · ${CHAPTERS[ci].name}`;
  $('home-chapter-count').textContent = `${chDone} / ${LEVELS_PER_CHAPTER}`;
  $('home-chapter-bar').style.width = `${Math.round(chDone / LEVELS_PER_CHAPTER * 100)}%`;
  $('home-stars').textContent = Save.totalStars();

  const key = todayKey();
  const res = Save.dailyResult(key);
  const ds = Save.dailyStreak(key);
  const now = new Date(), mid = new Date(now); mid.setHours(24, 0, 0, 0);
  const left = mid - now, h = Math.floor(left / 3600000), m = Math.floor(left % 3600000 / 60000), sec = Math.floor(left % 60000 / 1000);
  const cd = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  $('daily-sub').innerHTML = (res ? `Done ${starRow(res.stars)} · next in ${cd}` : `${CHAPTERS[ci].name} difficulty · ${cd}`) + (ds ? ` · ${ic('flame')}${ds}-day` : '');
  $('daily-status').innerHTML = res ? ic('check') : 'PLAY';
  $('btn-daily').classList.toggle('done', !!res);
}
$('btn-play').addEventListener('click', () => { Sound.unlock(); Sound.tap(); startLevel(Math.min(Save.unlocked(), TOTAL_LEVELS)); });
$('btn-daily').addEventListener('click', () => { Sound.unlock(); Sound.tap(); startDaily(); });
$('btn-levels').addEventListener('click', () => { Sound.unlock(); Sound.tap(); viewChapter = chapterOf(Math.min(Save.unlocked(), TOTAL_LEVELS)); renderLevels(); show('levels'); });
$('btn-trophies').addEventListener('click', () => { Sound.unlock(); openTrophies(); });
$('home-streak').addEventListener('click', () => { const s = Save.get(); Sound.tap(); toast(`${ic('flame')}Login streak: ${s.loginStreak} day${s.loginStreak === 1 ? '' : 's'} · best ${s.bestLoginStreak}`, true); });
$('home-coins').addEventListener('click', () => { Sound.tap(); toast(`${ic('coin')}Coins buy extra hints (${HINT_COST}) and extra moves (${MOVES_COST})`, true); });

// ---------- daily login reward ----------
// Runs at boot, whenever Home is shown and whenever the app comes back to the
// foreground, so a phone that keeps the app resident for days still gets a
// reward (and a correct streak) every day. The card only appears on Home.
let pendingReward = false;
function checkLogin() {
  if (Save.touchLogin(todayKey())) pendingReward = true;
  const onHome = document.querySelector('.screen.active').id === 'screen-home';
  if (pendingReward && onHome && $('reward').classList.contains('hidden')) {
    pendingReward = false;
    setTimeout(showReward, 450);
  }
}
function showReward() {
  const s = Save.get();
  const dayIx = (Math.max(1, s.loginStreak) - 1) % 7;
  const amt = LOGIN_REWARDS[dayIx];
  $('reward-sub').innerHTML = s.loginStreak > 1 ? `${ic('flame')}${s.loginStreak}-day streak! Keep it going tomorrow.` : 'Come back every day for bigger rewards.';
  $('reward-days').innerHTML = LOGIN_REWARDS.map((r, i) => `<div class="rd${i < dayIx ? ' past' : i === dayIx ? ' today' : ''}" style="animation-delay:${80 + i * 60}ms"><span>Day ${i + 1}</span>${ic('coin')}<b>${r}</b></div>`).join('');
  $('reward-amt').textContent = amt;
  $('reward-amt2').textContent = amt * 2;
  $('reward-claim').classList.add('btn-shine');
  const claim = (amount) => {
    Sound.unlockAll(); vibrate([20, 30, 20]);
    Save.claimLogin(todayKey(), amount);
    flyCoins($('reward-claim'), $('home-coins'), amount > amt ? 16 : 10);
    $('reward').classList.add('hidden');
    renderHome();
    announce(checkAchievements(null));
  };
  $('reward-claim').onclick = () => { Sound.unlock(); claim(amt); };
  // Optional rewarded ad: the player chooses to double the reward.
  const dbl = $('reward-double');
  dbl.classList.toggle('hidden', !Ads.rewardedAvailable());
  dbl.onclick = async () => {
    Sound.unlock(); Sound.tap();
    dbl.disabled = true;
    const ok = await Ads.rewarded();
    dbl.disabled = false;
    if (ok) claim(amt * 2); else toast('Ad not completed. You can still claim the normal reward.');
  };
  $('reward').classList.remove('hidden');
}

// ---------- achievements ----------
const ACH = [
  { id: 'first',   name: 'First Flight',    desc: 'Complete your first level',          reward: 25,  test: () => Save.get().stats.levels >= 1 },
  { id: 'lv10',    name: 'Warming Up',      desc: 'Complete 10 levels',                 reward: 50,  test: () => Save.get().stats.levels >= 10 },
  { id: 'lv25',    name: 'Sharp Shooter',   desc: 'Complete 25 levels',                 reward: 100, test: () => Save.get().stats.levels >= 25 },
  { id: 'lv50',    name: 'Arrow Master',    desc: 'Complete 50 levels',                 reward: 200, test: () => Save.get().stats.levels >= 50 },
  { id: 'lv100',   name: 'Century',         desc: 'Complete 100 levels',                reward: 400, test: () => Save.get().stats.levels >= 100 },
  { id: 'lv200',   name: 'Legend',          desc: 'Complete all 200 levels',            reward: 1000, test: () => Save.get().stats.levels >= 200 },
  { id: 'perf5',   name: 'Perfectionist',   desc: 'Earn 3 stars on 5 levels',           reward: 75,  test: () => Save.countStars(3) >= 5 },
  { id: 'perf25',  name: 'Flawless',        desc: 'Earn 3 stars on 25 levels',          reward: 200, test: () => Save.countStars(3) >= 25 },
  { id: 'perf100', name: 'Untouchable',     desc: 'Earn 3 stars on 100 levels',         reward: 500, test: () => Save.countStars(3) >= 100 },
  { id: 'combo8',  name: 'Rapid Fire',      desc: 'Reach a x8 combo',                   reward: 60,  test: () => Save.get().stats.maxCombo >= 8 },
  { id: 'combo15', name: 'Machine Gun',     desc: 'Reach a x15 combo',                  reward: 150, test: () => Save.get().stats.maxCombo >= 15 },
  { id: 'nohint',  name: 'No Help Needed',  desc: 'Win level 10 or later without hints', reward: 50, test: c => c && !c.daily && c.level >= 10 && c.hints === 0 },
  { id: 'speed',   name: 'Speed Run',       desc: 'Win a level in under 30 seconds',    reward: 50,  test: c => c && c.elapsed < 30000 },
  { id: 'streak3', name: 'Hat-trick',       desc: 'Win 3 levels in a row',              reward: 40,  test: () => Save.get().bestWinStreak >= 3 },
  { id: 'streak10', name: 'Unstoppable',    desc: 'Win 10 levels in a row',             reward: 150, test: () => Save.get().bestWinStreak >= 10 },
  { id: 'daily1',  name: 'Daily Dose',      desc: 'Complete a daily challenge',         reward: 50,  test: () => Save.get().stats.dailies >= 1 },
  { id: 'daily7',  name: 'Regular',         desc: 'Complete 7 daily challenges',        reward: 150, test: () => Save.get().stats.dailies >= 7 },
  { id: 'login3',  name: 'Welcome Back',    desc: '3-day login streak',                 reward: 50,  test: () => Save.get().bestLoginStreak >= 3 },
  { id: 'login7',  name: 'Dedicated',       desc: '7-day login streak',                 reward: 150, test: () => Save.get().bestLoginStreak >= 7 },
  { id: 'ch3',     name: 'Ice Breaker',     desc: 'Reach the Frost chapter',            reward: 60,  test: () => Save.unlocked() >= 41 },
  { id: 'ch5',     name: 'Key Holder',      desc: 'Reach the Candy chapter',            reward: 80,  test: () => Save.unlocked() >= 81 },
  { id: 'ch8',     name: 'Night Owl',       desc: 'Reach the Night chapter',            reward: 120, test: () => Save.unlocked() >= 141 },
  { id: 'ch10',    name: 'Star Pilot',      desc: 'Reach the Galaxy chapter',           reward: 200, test: () => Save.unlocked() >= 181 },
  { id: 'rich',    name: 'Coin Collector',  desc: 'Hold 1,000 coins at once',           reward: 100, test: () => Save.coins() >= 1000 },
];
function checkAchievements(c) {
  const s = Save.get();
  const unlocked = [];
  for (const a of ACH) {
    if (s.ach[a.id]) continue;
    let ok = false;
    try { ok = a.test(c); } catch (e) { /* ignore */ }
    if (ok) { s.ach[a.id] = Date.now(); s.coins += a.reward; unlocked.push(a); }
  }
  if (unlocked.length) { Save.commit(); bumpCoins(); }
  return unlocked;
}
// Achievement banner slides in from the top, one at a time.
function announce(list, delay = 600) {
  list.forEach((a, i) => setTimeout(() => {
    Sound.trophy(); vibrate([15, 30, 15]);
    $('ach-banner-name').textContent = a.name;
    $('ach-banner-rw').textContent = a.reward;
    const b = $('ach-banner');
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
  }, delay + i * 3000));
}

// ---------- trophies ----------
function openTrophies() {
  Sound.tap();
  const s = Save.get();
  const stats = [
    ['Levels', s.stats.levels], ['Stars', Save.totalStars()], ['Coins', s.coins], ['Login streak', s.loginStreak + 'd'],
    ['Best run', s.bestWinStreak], ['Dailies', s.stats.dailies], ['Perfect', s.stats.perfect], ['Play time', Math.round(s.stats.playMs / 60000) + 'm'],
  ];
  $('stat-grid').innerHTML = stats.map(x => `<div class="stat"><b>${x[1]}</b><span>${x[0]}</span></div>`).join('');
  const got = ACH.filter(a => s.ach[a.id]).length;
  $('ach-count').textContent = `${got}/${ACH.length}`;
  $('ach-list').innerHTML = ACH.map(a => `<div class="ach${s.ach[a.id] ? ' on' : ''}"><div class="ach-ico">${ic(s.ach[a.id] ? 'trophy' : 'lock')}</div><div class="ach-txt"><b>${a.name}</b><span>${a.desc}</span></div><div class="ach-rw">${ic('coin')}${a.reward}</div></div>`).join('');
  $('ach-list').scrollTop = 0;
  openOverlay('trophies');
  setTimeout(hints.ach, 0);
}
$('trophies-close').addEventListener('click', () => { Sound.tap(); closeOverlay('trophies'); });

// ---------- settings ----------
function renderSettings() {
  $('set-sound').classList.toggle('on', Sound.isEnabled());
  $('set-music').classList.toggle('on', Music.isEnabled());
  $('set-haptics').classList.toggle('on', Save.get().haptics !== false);
}
function openSettings() {
  Sound.unlock(); Sound.tap();
  renderSettings();
  const reset = $('set-reset');
  reset.textContent = 'Reset progress'; reset.dataset.arm = '';
  openOverlay('settings');
}
document.querySelectorAll('[data-settings]').forEach(b => b.addEventListener('click', openSettings));
$('set-close').addEventListener('click', () => { Sound.tap(); closeOverlay('settings'); });
$('set-sound').addEventListener('click', () => { Sound.setEnabled(!Sound.isEnabled()); Save.setSound(Sound.isEnabled()); Sound.tap(); renderSettings(); });
$('set-music').addEventListener('click', () => {
  Music.setEnabled(!Music.isEnabled());
  Save.setMusic(Music.isEnabled());
  Sound.tap();
  renderSettings();
  if (Music.isEnabled() && document.querySelector('.screen.active').id === 'screen-game') Music.start(moodFor(game.data ? game.data.chapter : 0));
});
$('set-haptics').addEventListener('click', () => {
  const willBeOn = Save.get().haptics === false;
  Save.setHaptics(willBeOn);
  Sound.tap();
  renderSettings();
  if (willBeOn) Haptics.preview();
});
$('set-reset').addEventListener('click', () => {
  const b = $('set-reset');
  if (!b.dataset.arm) { b.dataset.arm = '1'; b.textContent = 'Tap again to erase everything'; return; }
  Save.reset();
  Sound.setEnabled(true); Music.setEnabled(true);
  applyTheme('classic');
  $('settings').classList.add('hidden');
  show('home');
});

// ---------- ad diagnostics ----------
function renderAdDiag() {
  const diag = Ads.getDiagnostics();
  const isOnline = Network.isOnline();

  $('diag-platform').textContent = diag.isNative ? 'Android (Native)' : 'Web Browser';
  $('diag-sdk').textContent = diag.initialized ? 'Ready' : (diag.initError || (diag.isNative ? 'Pending' : 'Web Mock'));
  $('diag-sdk').style.color = diag.initialized ? '#5ee29a' : (diag.initError ? '#ff8a8a' : 'inherit');
  
  $('diag-network').textContent = isOnline ? 'Online (Connected)' : 'Offline';
  $('diag-network').style.color = isOnline ? '#5ee29a' : '#ffd166';

  const modeLabels = { auto: 'Auto', test: 'Test Ads', live: 'Live Ads' };
  $('diag-mode').textContent = `${modeLabels[diag.adMode] || 'Auto'}${diag.isTestMode ? ' [Test]' : ' [Live]'}`;
  $('diag-mode').style.color = diag.isTestMode ? '#ffd166' : '#5ee29a';

  ['auto', 'test', 'live'].forEach(m => {
    const btn = $(`diag-mode-${m}`);
    if (btn) btn.classList.toggle('active', diag.adMode === m);
  });

  const descs = {
    auto: 'Auto mode uses Google Sample Ads on emulators & registered test devices to protect your account against invalid traffic.',
    test: 'Forces official Google Sample Ads on all devices (Guaranteed 100% ad fill rate for testing).',
    live: 'Requests live production AdMob ad units. Requires approved AdMob account & verified inventory.',
  };
  $('diag-mode-desc').textContent = descs[diag.adMode] || descs.auto;

  const bStatus = $('diag-banner-status');
  const bErr = $('diag-banner-error');
  if (diag.bannerVisible) {
    bStatus.textContent = 'Visible on screen';
    bStatus.className = 'dur-status ok';
  } else if (diag.bannerState === 'loading') {
    bStatus.textContent = 'Loading...';
    bStatus.className = 'dur-status';
  } else if (diag.bannerState === 'failed') {
    bStatus.textContent = 'Failed to load';
    bStatus.className = 'dur-status err';
  } else {
    bStatus.textContent = diag.nativeReady ? 'Ready to show' : 'Idle';
    bStatus.className = 'dur-status';
  }
  if (diag.bannerError) {
    bErr.textContent = `Banner error: ${diag.bannerError}`;
    bErr.classList.remove('hidden');
  } else {
    bErr.classList.add('hidden');
  }

  const iStatus = $('diag-interstitial-status');
  const iErr = $('diag-interstitial-error');
  if (diag.interstitialLoaded) {
    iStatus.textContent = 'Preloaded & Ready';
    iStatus.className = 'dur-status ok';
  } else if (diag.interstitialState === 'loading') {
    iStatus.textContent = 'Preloading...';
    iStatus.className = 'dur-status';
  } else if (diag.interstitialState === 'failed') {
    iStatus.textContent = 'Preload failed';
    iStatus.className = 'dur-status err';
  } else {
    iStatus.textContent = 'Not preloaded';
    iStatus.className = 'dur-status';
  }
  if (diag.interstitialError) {
    iErr.textContent = `Interstitial error: ${diag.interstitialError}`;
    iErr.classList.remove('hidden');
  } else {
    iErr.classList.add('hidden');
  }

  const rStatus = $('diag-rewarded-status');
  const rErr = $('diag-rewarded-error');
  if (diag.rewardedLoaded) {
    rStatus.textContent = 'Preloaded & Ready';
    rStatus.className = 'dur-status ok';
  } else if (diag.rewardedState === 'loading') {
    rStatus.textContent = 'Preloading...';
    rStatus.className = 'dur-status';
  } else if (diag.rewardedState === 'failed') {
    rStatus.textContent = 'Preload failed';
    rStatus.className = 'dur-status err';
  } else {
    rStatus.textContent = 'Not preloaded';
    rStatus.className = 'dur-status';
  }
  if (diag.rewardedError) {
    rErr.textContent = `Rewarded error: ${diag.rewardedError}`;
    rErr.classList.remove('hidden');
  } else {
    rErr.classList.add('hidden');
  }

  const devList = $('diag-device-list');
  if (!diag.testDevices.length) {
    devList.innerHTML = `<div style="font-size:11px;color:var(--muted);padding:4px 0;">No test devices registered yet.</div>`;
  } else {
    devList.innerHTML = diag.testDevices.map(id => `
      <div class="diag-dev-chip">
        <span>${id}</span>
        <button class="diag-dev-del" data-del="${id}" aria-label="Remove device">✕</button>
      </div>
    `).join('');
    devList.querySelectorAll('.diag-dev-del').forEach(btn => {
      btn.addEventListener('click', () => {
        Ads.removeTestDevice(btn.dataset.del);
        renderAdDiag();
        toast('Test device removed');
      });
    });
  }
}

function openAdDiag() {
  Sound.unlock(); Sound.tap();
  renderAdDiag();
  openOverlay('ad-diag');
}

$('set-ads').addEventListener('click', openAdDiag);
$('ad-diag-close').addEventListener('click', () => { Sound.tap(); closeOverlay('ad-diag'); });

document.querySelectorAll('.diag-mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    Sound.tap();
    Ads.setAdMode(btn.dataset.mode);
    renderAdDiag();
    toast(`Ad mode: ${btn.textContent.trim()}`);
  });
});

$('diag-device-add').addEventListener('click', () => {
  Sound.tap();
  const input = $('diag-device-input');
  const val = (input.value || '').trim();
  if (!val) { toast('Please enter a test device ID'); return; }
  Ads.addTestDevice(val);
  input.value = '';
  renderAdDiag();
  toast('Test device registered! Reinitializing...');
});

$('diag-test-banner').addEventListener('click', async () => {
  Sound.tap();
  toast('Requesting banner...');
  await Ads.showBanner();
  renderAdDiag();
});

$('diag-test-interstitial').addEventListener('click', async () => {
  Sound.tap();
  toast('Triggering interstitial...');
  await Ads.interstitial();
  renderAdDiag();
});

$('diag-test-rewarded').addEventListener('click', async () => {
  Sound.tap();
  toast('Triggering rewarded ad...');
  const ok = await Ads.rewarded();
  renderAdDiag();
  toast(ok ? 'Rewarded ad completed!' : 'Rewarded ad dismissed');
});

$('diag-refresh-btn').addEventListener('click', async () => {
  Sound.tap();
  toast('Reinitializing AdMob SDK...');
  await Ads.init();
  renderAdDiag();
  toast('Ad diagnostics refreshed');
});
// Pause music when the app goes to the background.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { Music.stop(); return; }
  if (Music.isEnabled() && document.querySelector('.screen.active').id === 'screen-game' && !game.over) Music.start(moodFor(game.data ? game.data.chapter : 0));
  checkLogin();
});

// ---------- level select ----------
let viewChapter = 0;
function renderLevels() {
  const ch = CHAPTERS[viewChapter];
  applyChapterAtmosphere($('screen-levels'), viewChapter, theme);
  $('chapter-name').textContent = `Chapter ${viewChapter + 1} · ${ch.name}`;
  $('chapter-sub').textContent = ch.intro;
  $('chapter-dots').innerHTML = CHAPTERS.map((_, i) => `<i class="${i === viewChapter ? 'on' : ''}"></i>`).join('');
  $('chapter-prev').disabled = viewChapter === 0;
  $('chapter-next').disabled = viewChapter === CHAPTERS.length - 1;
  const grid = $('level-grid');
  grid.innerHTML = '';
  const unlocked = Save.unlocked();
  for (let i = 0; i < LEVELS_PER_CHAPTER; i++) {
    const lvl = viewChapter * LEVELS_PER_CHAPTER + i + 1;
    const stars = Save.starsFor(lvl);
    const el = document.createElement('button');
    el.className = 'lvl' + (stars ? ' done' : '') + (lvl === unlocked ? ' current' : '') + (lvl > unlocked ? ' locked' : '');
    el.innerHTML = `<span>${lvl > unlocked ? ic('lock', 'lock') : lvl}</span><span class="s">${starRow(stars)}</span>`;
    if (lvl <= unlocked) el.addEventListener('click', () => { Sound.tap(); startLevel(lvl); });
    el.style.animationDelay = `${i * 22}ms`;
    grid.appendChild(el);
  }
  // bring the current level into view, then refresh the edge fades
  grid.scrollTop = 0;
  const cur = grid.querySelector('.lvl.current');
  if (cur && cur.offsetTop + cur.offsetHeight > grid.clientHeight) grid.scrollTop = cur.offsetTop - grid.clientHeight / 2 + cur.offsetHeight / 2;
  setTimeout(hints.levels, 0);
}
$('chapter-prev').addEventListener('click', () => {
  if (viewChapter > 0) {
    viewChapter--;
    Sound.tap();
    renderLevels();
    showChapterTransition(viewChapter);
  }
});
$('chapter-next').addEventListener('click', () => {
  if (viewChapter < CHAPTERS.length - 1) {
    viewChapter++;
    Sound.tap();
    renderLevels();
    showChapterTransition(viewChapter);
  }
});

// ---------- game ----------
// game.id increments on every level start; timers capture it so a win/lose
// scheduled for one board can never fire on the next one (restart races).
const game = { id: 0, level: 1, daily: null, data: null, moves: 0, mistakes: 0, hints: 0, combo: 0, maxCombo: 0, lastTapAt: 0, score: 0, over: false, lost: false, startedAt: 0 };
let comboTimer = null, toastTimer = null;

const board = new Board($('board'), {
  onTap(r) {
    if (game.over) return;
    hideObstacleBanner();
    const now = performance.now();
    if (r.type === 'fly') {
      if (r.bonusTaps > 0) {
        game.moves += r.bonusTaps;
        board.float(r.idx, `+${r.bonusTaps} TAP${r.bonusTaps > 1 ? 'S' : ''}`, '#5ee29a');
        toast(`${ic('tap')}+${r.bonusTaps} Tap${r.bonusTaps > 1 ? 's' : ''} added!`);
        Sound.milestone();
        Haptics.clear({ combo: 3 });
      }
      if (!r.free) { game.combo = (now - game.lastTapAt < 1300) ? game.combo + 1 : 1; game.lastTapAt = now; game.maxCombo = Math.max(game.maxCombo, game.combo); }
      const pts = 10 * Math.min(MAX_COMBO_MULT, Math.max(1, game.combo)) + (r.key ? 50 : 0);
      game.score += pts;
      board.float(r.idx, r.key ? `KEY +${pts}` : `+${pts}`, r.free ? '#a8ff6b' : (game.combo >= 3 ? '#ffd166' : '#ffffff'));
      Sound.fly(game.combo);
      if (r.free) Sound.link();
      Haptics.clear({ combo: game.combo, isKey: !!r.key, isFree: !!r.free });
      if (game.combo >= 2 && !r.free) showCombo(game.combo);
      if (!r.free) spendMove();
      renderScore();
      if (r.remaining === 0 && !game.over) { const id = game.id; board.locked = true; setTimeout(() => { if (game.id === id && !game.over) win(); }, 350); }
    } else if (r.type === 'ice') {
      Sound.ice();
      spendMove();
    } else if (r.type === 'blocked') {
      if (!coachForgives()) { game.mistakes++; renderHudStars(true); }
      game.combo = 0;
      Sound.blocked();
      Haptics.blocked();
      spendMove();
    } else if (r.type === 'spin') {
      Sound.spin();
      game.combo = 0;
      spendMove();
    } else if (r.type === 'locked') {
      Sound.locked();
      toast(`${ic('lock')}Locked! Fire the key arrow first`);
    } else if (r.type === 'unlock') {
      Sound.unlockAll();
      toast(`${ic('unlock')}${r.count} arrow${r.count === 1 ? '' : 's'} unlocked!`);
    } else if (r.type === 'reveal') {
      Sound.reveal();
    }
    coachEvent(r);
  },
});

function spendMove() {
  game.moves--;
  renderMoves();
  if (game.moves <= 0 && !game.over) {
    board.locked = true;   // no more taps; a linked partner still flies free through board.fire()
    const id = game.id;
    // Small delay so that partner can land before we decide.
    setTimeout(() => {
      if (game.id !== id) return;
      if (game.moves <= 0 && board.remaining() > 0 && !game.over) {
        game.over = true;
        setTimeout(() => { if (game.id === id) lose(); }, 350);
      }
    }, 250);
  }
}

function starsEarned() {
  if (game.mistakes === 0) return 3;
  if (game.mistakes <= 2) return 2;
  return 1;
}

function renderHudStars(animate) {
  const n = starsEarned();
  $('hud-stars').querySelectorAll('span').forEach((s, i) => {
    const wasOn = s.classList.contains('on');
    s.classList.toggle('on', i < n);
    s.classList.remove('lost');
    if (animate && wasOn && i >= n) { void s.offsetWidth; s.classList.add('lost'); }
  });
}
function renderMoves() {
  $('moves-left').textContent = game.moves;
  const pill = $('moves-pill');
  pill.classList.toggle('low', game.moves <= 3);
  pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
}
function renderScore() {
  $('score').textContent = game.score;
  const pill = $('score-pill');
  pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
}
function renderHints() {
  const left = HINTS_FREE - game.hints;
  $('hint-count').innerHTML = left > 0 ? String(left) : `${ic('coin')}${HINT_COST}`;
}
function showCombo(n) {
  const el = $('combo');
  el.textContent = `COMBO x${n}`;
  el.classList.remove('show', 'big');
  void el.offsetWidth; // restart transition
  el.classList.add('show');
  if ([3, 5, 8, 12, 16].includes(n)) {
    el.classList.add('big');
    board.glow = 0.6;
    board.wake();
    Sound.milestone();
    Haptics.comboMilestone();
  }
  clearTimeout(comboTimer);
  comboTimer = setTimeout(() => el.classList.remove('show', 'big'), 900);
}
function toast(msg, long = false) {
  const el = $('toast');
  el.innerHTML = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), long ? 2600 : 1600);
}

// ---------- obstacle tutorials (non-intrusive floating card) ----------
const OBSTACLE_TUTORIALS = {
  ice: {
    icon: '❄️',
    title: 'Frozen Arrow',
    desc: 'Tap once to crack the ice coating, then tap again to let it fly.',
  },
  stone: {
    icon: '🪨',
    title: 'Stone Obstacle',
    desc: 'Permanent obstacle blocks your arrows. Plan around it!',
  },
  bonus: {
    icon: '🎯',
    title: 'Bonus Tap Arrow',
    desc: 'Arrows marked 1 or 2 give extra taps to your counter when cleared!',
  },
  lock: {
    icon: '🗝️',
    title: 'Key & Padlocks',
    desc: 'Golden Key is blocked on all 4 sides. Free it to open all padlocks!',
  },
  spin: {
    icon: '🔄',
    title: 'Rotating Arrow',
    desc: 'Arrows with a dashed circle rotate 90° clockwise each time tapped.',
  },
  fog: {
    icon: '🌫️',
    title: 'Hidden Fog',
    desc: 'Shoot adjacent arrows to clear the fog and reveal hidden paths.',
  },
};

let activeObsKey = null;
function checkNewObstacleIntro(data) {
  const s = Save.get();
  if (!s.seenObstacles) s.seenObstacles = {};

  let target = null;
  if (data.iceCount > 0 && !s.seenObstacles.ice) target = 'ice';
  else if (data.grid.some(c => c && c.kind === 2) && !s.seenObstacles.stone) target = 'stone';
  else if (data.grid.some(c => c && (c.bonus || c.link)) && !s.seenObstacles.bonus) target = 'bonus';
  else if (data.grid.some(c => c && c.key) && !s.seenObstacles.lock) target = 'lock';
  else if (data.grid.some(c => c && c.spin) && !s.seenObstacles.spin) target = 'spin';
  else if (data.grid.some(c => c && c.fog) && !s.seenObstacles.fog) target = 'fog';

  const banner = $('obstacle-banner');
  if (target && OBSTACLE_TUTORIALS[target] && banner) {
    activeObsKey = target;
    const info = OBSTACLE_TUTORIALS[target];
    $('obs-icon').textContent = info.icon;
    $('obs-title').textContent = info.title;
    $('obs-desc').textContent = info.desc;
    banner.classList.remove('hidden', 'fade-out');
  } else {
    hideObstacleBanner();
  }
}

function hideObstacleBanner() {
  const banner = $('obstacle-banner');
  if (!banner || banner.classList.contains('hidden')) return;
  if (activeObsKey) {
    const s = Save.get();
    if (!s.seenObstacles) s.seenObstacles = {};
    s.seenObstacles[activeObsKey] = true;
    Save.commit();
    activeObsKey = null;
  }
  banner.classList.add('fade-out');
  setTimeout(() => banner.classList.add('hidden'), 250);
}

const obsBtn = $('obs-got-it');
if (obsBtn) {
  obsBtn.addEventListener('click', () => {
    Sound.tap();
    hideObstacleBanner();
  });
}

function beginLevel(data, meta) {
  game.id++;
  game.level = meta.level;
  game.daily = meta.daily || null;
  game.data = data;
  game.moves = data.moves;
  game.mistakes = 0;
  game.hints = 0;
  game.combo = 0;
  game.maxCombo = 0;
  game.lastTapAt = 0;
  game.score = 0;
  game.over = false;
  game.lost = false;
  game.startedAt = Date.now();
  const ch = CHAPTERS[data.chapter];
  $('game-level-label').textContent = meta.title;
  $('game-chapter-label').textContent = `${meta.subtitle} · ${data.w}×${data.h}`;
  applyChapterAtmosphere($('screen-game'), data.chapter, theme);
  $('overlay').classList.add('hidden');
  $('intro').classList.add('hidden');
  $('confirm').classList.add('hidden');
  $('leave-confirm').classList.add('hidden');
  $('choice').classList.add('hidden');
  $('combo').classList.remove('show', 'big');
  $('toast').classList.remove('show');
  renderMoves(); renderHudStars(false); renderHints(); renderScore(); renderCoins();
  show('game');
  board.load(data, paletteFor(ch));
  board.start();
  Music.start(moodFor(data.chapter));
  // level title banner
  $('banner-title').textContent = meta.title;
  $('banner-sub').textContent = game.daily ? meta.subtitle : ch.name;
  const banner = $('level-banner');
  banner.classList.remove('show'); void banner.offsetWidth; banner.classList.add('show');
  checkNewObstacleIntro(data);

  const needsIntro = !game.daily && ch.mech && !Save.seenIntro(data.chapter);
  if (needsIntro) showIntro(data.chapter, ch);
  else startCoach();
}

function startLevel(level) {
  const data = generateLevel(level);
  beginLevel(data, { level, title: `Level ${level}`, subtitle: CHAPTERS[data.chapter].name });
}

function startDaily() {
  const key = todayKey();
  const data = generateDaily(key, Math.min(Save.unlocked(), TOTAL_LEVELS));
  beginLevel(data, { level: 0, daily: key, title: 'Daily Challenge', subtitle: `${prettyDate(key)} · ${CHAPTERS[data.chapter].name} difficulty` });
}

// ---------- chapter intro ----------
function showIntro(chapter, ch) {
  $('intro-icon').innerHTML = ic(ch.mech.icon);
  $('intro-title').textContent = ch.mech.title;
  $('intro-text').textContent = ch.mech.text;
  $('intro').classList.remove('hidden');
  board.locked = true;
  $('intro-go').onclick = () => {
    Sound.tap();
    $('intro').classList.add('hidden');
    board.locked = false;
    Save.markIntro(chapter);
    startCoach();
  };
}

// ---------- tutorial coach ----------
const coach = { steps: [], i: 0, timer: null, hl: null };

function longestFree() {
  const { w, h } = game.data;
  let best = -1, bestLen = -1;
  for (const idx of board.freeArrows()) {
    const c = board.grid[idx];
    if (c.ice) continue;
    const len = tracePath(board.grid, w, h, idx % w, Math.floor(idx / w), c.dir).len;
    if (len > bestLen) { bestLen = len; best = idx; }
  }
  return best >= 0 ? best : null;
}

function buildTutorial(level) {
  const steps = [];
  if (level === 1) {
    steps.push({ msg: 'Tap an arrow to shoot it off the board!', cell: longestFree, until: r => r.type === 'fly' });
    steps.push({ msg: 'Arrows only fly when the path ahead is clear.', cell: longestFree, until: r => r.type === 'fly' });
    steps.push({ msg: 'Clear every arrow to win!', hideAfter: 2500 });
  } else if (level === 2) {
    const pair = board.findBlockedPair();
    if (pair) {
      steps.push({ msg: 'This arrow is BLOCKED. Tap it and see what happens.', cell: () => pair.blocked, forgive: true,
        until: r => r.type === 'blocked', skipIf: () => !board.grid[pair.blocked] || board.isFree(pair.blocked) });
      steps.push({ msg: 'Blocked taps cost a move and a star. Clear the blocker first!', cell: () => pair.blocker,
        until: r => r.type === 'fly', skipIf: () => !board.grid[pair.blocker] });
      steps.push({ msg: 'The path is clear now. Tap it!', cell: () => pair.blocked,
        until: r => r.type === 'fly', skipIf: () => !board.grid[pair.blocked] });
    }
    steps.push({ msg: 'Order matters. Clear the rest!', hideAfter: 2500 });
  } else if (level === 3) {
    steps.push({ msg: 'Every tap uses a move. Run out and the level is lost.', hl: 'moves-pill', until: () => true });
    steps.push({ msg: 'No mistakes = 3 stars. Collect them all!', hl: 'hud-stars', until: () => true });
    steps.push({ msg: 'Go for it!', hideAfter: 1500 });
  } else if (level === 4) {
    const frozenCell = () => {
      for (let i = 0; i < board.grid.length; i++) {
        if (board.grid[i] && board.grid[i].ice) return i;
      }
      return longestFree();
    };
    steps.push({
      msg: 'Frozen arrow! Tap once to crack the ice coating.',
      cell: frozenCell,
      until: r => r.type === 'ice' || r.type === 'fly',
    });
    steps.push({
      msg: 'Ice cracked! Clear arrows rapidly to build a combo.',
      cell: longestFree,
      until: () => game.combo >= 1,
    });
    steps.push({ msg: 'Combo! Keep the rhythm going.', hideAfter: 2000 });
  } else if (level === 5) {
    steps.push({ msg: 'Stuck? A hint shows a safe arrow. 3 are free, extras cost coins.', hl: 'btn-hint', until: () => true });
    steps.push({ msg: 'Win levels to earn coins. Have fun!', hideAfter: 2000 });
  }
  return steps;
}

function startCoach() {
  clearTimeout(coach.timer);
  coach.steps = (!game.daily && game.level <= 5 && Save.starsFor(game.level) === 0) ? buildTutorial(game.level) : [];
  coach.i = 0;
  coachStep();
}
function coachStep() {
  clearTimeout(coach.timer);
  if (coach.hl) { coach.hl.classList.remove('coach-hl'); coach.hl = null; }
  // skip steps whose target is already gone (e.g. the player cleared the blocker first)
  while (coach.steps[coach.i] && coach.steps[coach.i].skipIf && coach.steps[coach.i].skipIf()) coach.i++;
  const s = coach.steps[coach.i];
  if (!s) { hideCoach(); return; }
  const el = $('coach');
  el.textContent = s.msg;
  el.classList.add('show');
  board.setPointer(s.cell ? s.cell() : null);
  if (s.hl) { coach.hl = $(s.hl); coach.hl.classList.add('coach-hl'); }
  if (s.hideAfter) coach.timer = setTimeout(() => { coach.i++; coachStep(); }, s.hideAfter);
}
function coachEvent(r) {
  const s = coach.steps[coach.i];
  if (!s || s.hideAfter) return;
  if ((s.skipIf && s.skipIf()) || (s.until && s.until(r))) { coach.i++; coachStep(); }
}
function coachForgives() {
  const s = coach.steps[coach.i];
  return !!(s && s.forgive);
}
function hideCoach() {
  clearTimeout(coach.timer);
  coach.steps = [];
  $('coach').classList.remove('show');
  if (coach.hl) { coach.hl.classList.remove('coach-hl'); coach.hl = null; }
  if (board.level) board.pointer = null;
}

// ---------- end of level ----------
function win() {
  game.over = true;
  board.locked = true;
  hideCoach();
  const s = Save.get();
  const stars = starsEarned();
  const elapsed = Date.now() - game.startedAt;
  const rewards = [];
  let coins = 0, newBest, best, isLast = false;

  if (game.daily) {
    const firstTime = !Save.dailyResult(game.daily);
    newBest = Save.recordDaily(game.daily, stars, game.score); best = Save.dailyResult(game.daily).score;
    coins = firstTime ? 40 + stars * 10 : 8 + stars * 3;
    rewards.push({ label: firstTime ? 'Daily challenge' : 'Daily replay', val: coins });
    if (firstTime) s.stats.dailies++;
  } else {
    const firstTime = Save.starsFor(game.level) === 0;
    newBest = Save.recordWin(game.level, stars, game.score); best = Save.bestScore(game.level);
    isLast = indexInChapter(game.level) === LEVELS_PER_CHAPTER - 1;
    s.winStreak++;
    s.bestWinStreak = Math.max(s.bestWinStreak, s.winStreak);
    const base = 8 + stars * 3; coins += base; rewards.push({ label: `${stars}-star clear`, val: base });
    if (firstTime) { coins += 5; rewards.push({ label: 'First clear', val: 5 }); s.stats.levels++; if (stars === 3) s.stats.perfect++; }
    if (game.maxCombo >= 5) { const b = Math.min(Math.floor(game.maxCombo / 4), 3); if (b > 0) { coins += b; rewards.push({ label: `x${game.maxCombo} combo`, val: b }); } }
    if (s.winStreak >= 2) { const b = Math.min(s.winStreak, 3); coins += b; rewards.push({ label: `${s.winStreak} in a row`, val: b }); }
    if (isLast && firstTime) { coins += 40; rewards.push({ label: 'Chapter complete!', val: 40 }); }
  }
  s.stats.playMs += elapsed;
  s.stats.maxCombo = Math.max(s.stats.maxCombo, game.maxCombo);
  s.coins += coins;
  Save.commit();
  const unlocked = checkAchievements({ stars, elapsed, hints: game.hints, level: game.level, daily: !!game.daily });

  Music.duck(2.5);
  Sound.win();
  board.confetti();
  Haptics.win();
  const last = !game.daily && game.level >= TOTAL_LEVELS;
  $('overlay-title').textContent = game.daily ? 'Daily Complete!' : last ? 'You beat the game!' : isLast ? 'Chapter Complete!' : (stars === 3 ? 'Perfect!' : 'Level Complete!');
  $('overlay-msg').innerHTML = `Score <b>${game.score}</b>${newBest ? ' · New best!' : ` · Best ${best}`}<br>${game.moves} move${game.moves === 1 ? '' : 's'} to spare · ${fmtTime(elapsed)}` + (game.mistakes ? ` · ${game.mistakes} miss${game.mistakes === 1 ? '' : 'es'}` : '');
  $('overlay-rewards').innerHTML = rewards.map(r => `<div class="rw"><span>${r.label}</span><b>+${r.val}</b></div>`).join('');
  $('overlay-boost').classList.add('hidden');
  $('overlay-ad').classList.add('hidden');
  const primary = $('overlay-primary'), secondary = $('overlay-secondary'), share = $('overlay-share');
  if (game.daily) {
    primary.textContent = 'Home';
    primary.onclick = () => { Sound.tap(); show('home'); };
    secondary.textContent = 'Play again';
    secondary.onclick = () => { Sound.tap(); startDaily(); };
    share.classList.remove('hidden');
    share.innerHTML = `${ic('share')} Share result`;
    share.onclick = () => shareDaily(stars);
  } else {
    primary.textContent = last ? 'Levels' : 'Next';
    // Interstitial only on Next, every few wins, with a time gap, never in the tutorial (see ads.js).
    const wantAd = !last && Ads.shouldInterstitial(game.level);
    primary.onclick = async () => {
      Sound.tap();
      if (last) { viewChapter = chapterOf(game.level); renderLevels(); show('levels'); return; }
      const next = game.level + 1;
      const curChap = chapterOf(game.level);
      const nextChap = chapterOf(next);
      if (wantAd) { primary.disabled = true; try { await Ads.interstitial(); } finally { primary.disabled = false; } }
      if (nextChap !== curChap) {
        playChapterSparkleFX(nextChap, () => startLevel(next));
      } else {
        startLevel(next);
      }
    };
    secondary.textContent = stars < 3 ? 'Replay for 3 stars' : 'Levels';
    secondary.onclick = () => { Sound.tap(); if (stars < 3) startLevel(game.level); else { viewChapter = chapterOf(game.level); renderLevels(); show('levels'); } };
    share.classList.add('hidden');
  }
  const starEls = $('overlay-stars').querySelectorAll('span');
  starEls.forEach(x => x.classList.remove('on'));
  const coinEl = $('overlay-coins');
  coinEl.classList.remove('hidden');
  $('overlay-coin-num').textContent = '0';
  $('overlay').classList.remove('hidden');
  for (let i = 0; i < stars; i++) setTimeout(() => { starEls[i].classList.add('on'); sparks(starEls[i]); Sound.star(i); vibrate(15); }, 350 + i * 280);
  // coin count-up, then the coins fly up to the HUD balance
  const start = 350 + stars * 280 + 100, dur = 600;
  setTimeout(() => {
    const t0 = performance.now();
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / dur);
      const v = Math.round(coins * (1 - Math.pow(1 - p, 3)));
      $('overlay-coin-num').textContent = v;
      if (p < 1) { if (Math.random() < 0.4) Sound.coin(v); requestAnimationFrame(tick); }
      else flyCoins(coinEl, $('game-coins'), Math.min(12, 4 + Math.floor(coins / 15)));
    };
    tick();
  }, start);
  if (unlocked.length) announce(unlocked, start + dur + 900);
}

function lose() {
  hideCoach();
  game.lost = !game.daily;   // campaign streak resets when the player gives up (retry / leave), not if they buy moves
  Music.duck(2);
  Sound.lose();
  $('overlay-title').textContent = 'Out of moves!';
  $('overlay-msg').textContent = `${board.remaining()} arrow${board.remaining() === 1 ? '' : 's'} left. Watch for blocked paths.`;
  $('overlay-stars').querySelectorAll('span').forEach(x => x.classList.remove('on'));
  $('overlay-rewards').innerHTML = '';
  $('overlay-coins').classList.add('hidden');
  $('overlay-share').classList.add('hidden');
  const grantMoves = () => {
    game.moves += MOVES_BOOST;
    game.over = false;
    game.lost = false;
    board.locked = false;
    renderMoves();
    $('overlay').classList.add('hidden');
    toast(`${ic('plus')}${MOVES_BOOST} moves added. Keep going!`);
  };
  // Option 1: rewarded ad (player's choice, free)
  const adBtn = $('overlay-ad');
  adBtn.classList.toggle('hidden', !Ads.rewardedAvailable());
  adBtn.disabled = false;
  adBtn.onclick = async () => {
    Sound.tap();
    adBtn.disabled = true;
    const ok = await Ads.rewarded();
    adBtn.disabled = false;
    if (ok && game.over && board.remaining() > 0) { Sound.buy(); grantMoves(); } else if (!ok) toast('Ad not completed');
  };
  // Option 2: coins
  const boost = $('overlay-boost');
  boost.classList.remove('hidden');
  boost.disabled = Save.coins() < MOVES_COST;
  boost.innerHTML = `${ic('plus')} Get ${MOVES_BOOST} more moves <span class="cost">${ic('coin')}${MOVES_COST}</span>` + (boost.disabled ? ' <span class="cost">not enough coins</span>' : '');
  boost.onclick = () => {
    if (!spend(MOVES_COST, 'extra moves')) return;
    grantMoves();
  };
  $('overlay-primary').textContent = 'Retry';
  $('overlay-primary').onclick = () => { Sound.tap(); Save.get().winStreak = 0; Save.commit(); game.lost = false; game.daily ? startDaily() : startLevel(game.level); };
  $('overlay-secondary').textContent = game.daily ? 'Home' : 'Levels';
  $('overlay-secondary').onclick = () => { Sound.tap(); if (game.daily) show('home'); else { viewChapter = chapterOf(game.level); renderLevels(); show('levels'); } };
  $('overlay').classList.remove('hidden');
}

async function shareDaily(stars) {
  Sound.tap();
  const text = `Arrow Escape · Daily ${prettyDate(game.daily)} (${CHAPTERS[game.data.chapter].name} difficulty)\n${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}  ${game.score} pts  ${Save.dailyStreak(game.daily)}-day streak\nCan you beat it?`;
  try {
    if (navigator.share) { await navigator.share({ text }); return; }
    await navigator.clipboard.writeText(text);
    $('overlay-share').innerHTML = `${ic('check')} Copied to clipboard`;
  } catch (e) {
    $('overlay-share').innerHTML = `${ic('share')} Share result`;
  }
}

// Progress detection: true if level has started and player has taken any action (moves, mistakes, hints)
function hasProgressOnCurrentLevel() {
  const isGameScreen = document.getElementById('screen-game')?.classList.contains('active');
  if (!isGameScreen || !game.data || game.over) return false;
  const untouched = game.moves === game.data.moves && game.hints === 0 && game.mistakes === 0;
  return !untouched;
}

function openLeaveConfirm() {
  const isDaily = !!game.daily;
  $('leave-confirm-msg').textContent = isDaily
    ? 'Your progress on today\'s challenge will be lost if you go back.'
    : `Your progress on level ${game.level} will be lost if you go back.`;
  $('leave-confirm').classList.remove('hidden');
  board.locked = true;
}

function closeLeaveConfirm() {
  $('leave-confirm').classList.add('hidden');
  if (!game.over) board.locked = false;
}

// In-game topbar back button: confirms if moves were made, else exits to home immediately
$('btn-game-back').addEventListener('click', () => {
  Sound.tap();
  if (hasProgressOnCurrentLevel()) {
    openLeaveConfirm();
    return;
  }
  show('home');
});
$('leave-confirm-no').addEventListener('click', () => {
  Sound.tap();
  closeLeaveConfirm();
});
$('leave-confirm-yes').addEventListener('click', () => {
  Sound.tap();
  closeLeaveConfirm();
  if (!game.daily && hasProgressOnCurrentLevel()) {
    Save.get().winStreak = 0;
    Save.commit();
  }
  show('home');
});

// Restart asks first once the level has been touched; an untouched board restarts at once.
function restartLevel() { game.daily ? startDaily() : startLevel(game.level); }
function openConfirm() {
  $('confirm-msg').textContent = game.daily
    ? 'Your progress on today\'s challenge will be lost.'
    : `Your progress on level ${game.level} will be lost.`;
  $('confirm').classList.remove('hidden');
  board.locked = true;
}
function closeConfirm() {
  $('confirm').classList.add('hidden');
  if (!game.over) board.locked = false;
}
$('btn-restart').addEventListener('click', () => {
  Sound.tap();
  const untouched = game.data && game.moves === game.data.moves && game.hints === 0;
  if (game.over || untouched) { restartLevel(); return; }
  openConfirm();
});
$('confirm-no').addEventListener('click', () => { Sound.tap(); closeConfirm(); });
$('confirm-yes').addEventListener('click', () => { Sound.tap(); $('confirm').classList.add('hidden'); restartLevel(); });
function giveHint() {
  if (board.showHint()) { game.hints++; Sound.tap(); renderHints(); coachEvent({ type: 'hint' }); }
}
$('btn-hint').addEventListener('click', () => {
  if (game.over) return;
  if (!board.freeArrows().length) { toast('No safe arrow right now'); return; }
  if (game.hints < HINTS_FREE) { giveHint(); return; }
  // Free hints used up: offer a rewarded ad or coins.
  if (!Ads.rewardedAvailable()) { if (spend(HINT_COST, 'a hint')) giveHint(); return; }
  $('choice-msg').textContent = `Free hints are used up for this level. Watch a short ad for one, or spend ${HINT_COST} coins.`;
  $('choice-coins').innerHTML = `${ic('coin')} Use ${HINT_COST} coins`;
  $('choice-coins').disabled = Save.coins() < HINT_COST;
  $('choice').classList.remove('hidden');
  board.locked = true;
});
function closeChoice() { $('choice').classList.add('hidden'); if (!game.over) board.locked = false; }
$('choice-no').addEventListener('click', () => { Sound.tap(); closeChoice(); });
$('choice-coins').addEventListener('click', () => { closeChoice(); if (spend(HINT_COST, 'a hint')) giveHint(); });
$('choice-ad').addEventListener('click', async () => {
  Sound.tap();
  const btn = $('choice-ad');
  btn.disabled = true;
  const ok = await Ads.rewarded();
  btn.disabled = false;
  closeChoice();
  if (ok && !game.over) { Sound.buy(); giveHint(); } else if (!ok) toast('Ad not completed');
});

// Native Android hardware/gesture Back Button listener (via Capacitor App plugin)
function setupCapacitorBackHandler() {
  const capApp = window.Capacitor?.Plugins?.App || (window.Capacitor?.registerPlugin ? window.Capacitor.registerPlugin('App') : null);
  if (capApp && typeof capApp.addListener === 'function') {
    try {
      capApp.addListener('backButton', () => {
        if (!$('leave-confirm').classList.contains('hidden')) {
          closeLeaveConfirm();
          return;
        }
        if (!$('confirm').classList.contains('hidden')) {
          closeConfirm();
          return;
        }
        if (!$('choice').classList.contains('hidden')) {
          closeChoice();
          return;
        }
        if (!$('settings').classList.contains('hidden')) {
          closeOverlay('settings');
          return;
        }
        if (!$('ad-diag').classList.contains('hidden')) {
          closeOverlay('ad-diag');
          return;
        }
        if (!$('themes').classList.contains('hidden')) {
          closeOverlay('themes');
          return;
        }
        if (!$('trophies').classList.contains('hidden')) {
          closeOverlay('trophies');
          return;
        }
        if (!$('reward').classList.contains('hidden')) {
          $('reward').classList.add('hidden');
          return;
        }
        if (!$('intro').classList.contains('hidden')) {
          $('intro').classList.add('hidden');
          board.locked = false;
          return;
        }

        if (hasProgressOnCurrentLevel()) {
          openLeaveConfirm();
          return;
        }

        const activeScreen = document.querySelector('.screen.active');
        if (activeScreen && activeScreen.id !== 'screen-home') {
          show('home');
          return;
        }

        if (typeof capApp.exitApp === 'function') {
          capApp.exitApp();
        }
      });
    } catch (e) {
      console.warn('[Capacitor App] backButton listener error:', e);
    }
  }
}

// ---------- boot ----------
Save.onTamper((reason) => {
  setTimeout(() => {
    toast(`${ic('flame')}Save data integrity check failed. Safe progress restored.`, true);
  }, 450);
});

await Save.init();
Sound.setEnabled(Save.get().sound !== false);
Music.setEnabled(Save.get().music !== false);
history.replaceState(null, '');   // a reload must not inherit a stale screen entry
applyTheme(Save.theme());
setupCapacitorBackHandler();
// Initialize network connectivity monitoring
Network.init();
Network.onChange((online) => {
  if (online) {
    Ads.onNetworkRestored();
  }
});
// Ads: a bottom banner that the layout makes room for; interstitials and rewarded ads are wired above.
Ads.init({ onBannerHeight: h => document.documentElement.style.setProperty('--ad-h', h + 'px') }).then(() => Ads.showBanner());
show('home');                     // also runs the daily login check
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (hasProgressOnCurrentLevel()) {
      openLeaveConfirm();
    } else {
      show('home');
    }
  }
});
// Expose for quick console debugging during development.
window.__arrow = { startLevel, startDaily, generateLevel, generateDaily, Save, board, game, Sound, Music, Ads, Network, Haptics, showReward, openTrophies, openThemes, applyTheme, THEMES, ACH };
