import { CHAPTERS, LEVELS_PER_CHAPTER, TOTAL_LEVELS, chapterOf, indexInChapter } from './chapters.js';
import { generateLevel, generateDaily, tracePath, levelFlavour } from './levelgen.js';
import { Board } from './board.js';
import { Sound, Music } from './audio.js';
import { Save } from './storage.js';
import { THEMES, themeById } from './themes.js';
import { Ads } from './ads.js';
import { Network } from './network.js';
import { OceanScenery } from './ocean-scenery.js';
import { MeadowScenery } from './meadow-scenery.js';
import { CHAPTER_SCENERIES } from './chapter-scenery.js';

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
  // a bomb going off: one heavy thump then a rumble
  boom() {
    if (Save.get().haptics === false) return;
    const native = getNativeHaptics();
    if (native) {
      try { native.impact({ style: 'HEAVY' }); setTimeout(() => { try { native.impact({ style: 'MEDIUM' }); } catch (e) { /* ignore */ } }, 90); } catch (e) { /* ignore */ }
    }
    this.triggerWeb([40, 30, 70, 40, 30]);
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
const moodFor = (chapter) => chapter;   // one song per chapter (audio.js SONGS)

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
    $('trophies').classList.add('hidden');
    $('themes').classList.add('hidden');
    $('confirm').classList.add('hidden');
    $('leave-confirm').classList.add('hidden');
    $('choice').classList.add('hidden');
    show('home');
  } finally { popping = false; }
});
export function updateOverlayState() {
  const hasOpen = !!document.querySelector('.overlay:not(.hidden)');
  document.body.classList.toggle('overlay-open', hasOpen);
  const dock = $('powerup-dock');
  const boss = $('boss-hud-banner');
  if (hasOpen) {
    if (dock) dock.classList.add('hidden');
    if (boss) boss.classList.add('hidden');
  } else if (($('screen-game') && $('screen-game').classList.contains('active')) && !game.over) {
    if (dock) dock.classList.remove('hidden');
    if (boss && (game.data && game.data.boss)) boss.classList.remove('hidden');
  }
}

// Overlays opened from Home get a history entry too, so Back closes them instead of the app.
function openOverlay(id) {
  $(id).classList.remove('hidden');
  updateOverlayState();
  if (!(history.state && history.state.screen)) history.pushState({ screen: 'home', overlay: id }, '');
}
function closeOverlay(id) {
  $(id).classList.add('hidden');
  if (id === 'settings') {
    document.body.classList.remove('from-levels');
  }
  updateOverlayState();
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
    decor: `
      <!-- Meadow: Grass tufts & Wildflowers -->
      <path d="M120,240 L125,215 L130,240 M127,240 L134,220 L138,240 M420,230 L424,208 L430,230 M880,215 L885,190 L892,215" stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.45"/>
      <circle cx="130" cy="212" r="4.5" fill="#ffd166" opacity="0.8"/>
      <circle cx="426" cy="204" r="5" fill="#ff6b6b" opacity="0.8"/>
      <circle cx="887" cy="186" r="4.5" fill="#ffd166" opacity="0.8"/>
    `,
    particleColor: 'rgba(94,226,154,0.5)',
  },
  // 1: Ocean (Beach sand dune, animated waves & swaying coconut palm trees)
  {
    back: 'M0,190 C320,120 520,270 840,170 C1120,80 1300,250 1440,200 L1440,320 L0,320 Z',
    front: 'M0,230 C280,160 560,290 880,200 C1160,120 1340,270 1440,240 L1440,320 L0,320 Z',
    decor: `
      <!-- Ocean: Undulating Animated Waves -->
      <path class="scenery-wave-1" d="M0,225 Q120,205 240,225 T480,225 T720,225 T960,225 T1200,225 T1440,225 L1440,320 L0,320 Z" fill="currentColor" opacity="0.32"/>
      <path class="scenery-wave-2" d="M0,255 Q120,235 240,255 T480,255 T720,255 T960,255 T1200,255 T1440,255 L1440,320 L0,320 Z" fill="currentColor" opacity="0.42"/>
      <!-- Beach Sand Dune Shore -->
      <path d="M960,320 Q1160,225 1440,245 L1440,320 Z" fill="#ffd166" opacity="0.25"/>
      <!-- Tropical Coconut Palm Tree 1 -->
      <path d="M1250,310 Q1230,210 1205,130 Q1198,105 1195,85" stroke="#965c28" stroke-width="11" stroke-linecap="round" fill="none" opacity="0.9"/>
      <path d="M1250,310 Q1230,210 1205,130 Q1198,105 1195,85" stroke="#ffd166" stroke-width="2.5" stroke-linecap="round" fill="none" opacity="0.35"/>
      <!-- Palm Fronds & Coconuts -->
      <g class="palm-tree-frond" transform="translate(1195, 85)">
        <path d="M0,0 Q-45,-25 -90,-8 Q-45,-3 0,0" fill="#2bb673" opacity="0.9"/>
        <path d="M0,0 Q-35,-50 -60,-80 Q-20,-45 0,0" fill="#38d388" opacity="0.95"/>
        <path d="M0,0 Q15,-60 40,-85 Q25,-40 0,0" fill="#2bb673" opacity="0.95"/>
        <path d="M0,0 Q60,-40 95,-18 Q50,-10 0,0" fill="#38d388" opacity="0.9"/>
        <path d="M0,0 Q65,15 95,45 Q45,20 0,0" fill="#2bb673" opacity="0.85"/>
        <circle cx="-5" cy="5" r="5" fill="#6d421a"/>
        <circle cx="5" cy="4" r="5" fill="#7d4d20"/>
        <circle cx="0" cy="9" r="4.5" fill="#5c3815"/>
      </g>
      <!-- Smaller Coconut Palm Tree 2 -->
      <path d="M1360,315 Q1348,235 1330,165" stroke="#965c28" stroke-width="8" stroke-linecap="round" fill="none" opacity="0.8"/>
      <g class="palm-tree-frond" transform="translate(1330, 165)">
        <path d="M0,0 Q-35,-20 -70,-5 Q-35,-2 0,0" fill="#2bb673" opacity="0.85"/>
        <path d="M0,0 Q-25,-40 -45,-65 Q-15,-35 0,0" fill="#38d388" opacity="0.9"/>
        <path d="M0,0 Q12,-48 30,-68 Q18,-32 0,0" fill="#2bb673" opacity="0.9"/>
        <path d="M0,0 Q45,-30 75,-12 Q40,-8 0,0" fill="#38d388" opacity="0.85"/>
        <circle cx="-3" cy="4" r="4" fill="#6d421a"/>
        <circle cx="4" cy="3" r="4" fill="#7d4d20"/>
      </g>
      <!-- Tropical Seagulls in flight -->
      <path d="M220,70 Q235,58 250,70 Q265,58 280,70" fill="none" stroke="currentColor" stroke-width="2.5" opacity="0.6"/>
      <path d="M360,95 Q372,85 384,95 Q396,85 408,95" fill="none" stroke="currentColor" stroke-width="2" opacity="0.5"/>
    `,
    particleColor: 'rgba(90,209,255,0.5)',
  },
  // 2: Frost (Glaciers & Ice Shards)
  {
    back: 'M0,230 L180,130 L340,210 L560,100 L740,200 L980,90 L1180,220 L1340,120 L1440,210 L1440,320 L0,320 Z',
    front: 'M0,250 L140,170 L300,240 L500,140 L700,230 L920,130 L1120,250 L1300,160 L1440,230 L1440,320 L0,320 Z',
    decor: `
      <!-- Frost: Glacial Ice Crystal Shards -->
      <polygon points="560,95 570,125 560,155 550,125" fill="#ffffff" opacity="0.6"/>
      <polygon points="980,85 988,112 980,138 972,112" fill="#ffffff" opacity="0.6"/>
      <polygon points="180,125 187,148 180,170 173,148" fill="#a5f3fc" opacity="0.5"/>
    `,
    particleColor: 'rgba(185,230,255,0.5)',
  },
  // 3: Canyon
  {
    back: 'M0,200 L220,200 L280,140 L520,140 L580,220 L820,220 L880,120 L1120,120 L1180,200 L1440,200 L1440,320 L0,320 Z',
    front: 'M0,230 L180,230 L240,180 L460,180 L520,250 L760,250 L820,160 L1040,160 L1100,230 L1440,230 L1440,320 L0,320 Z',
    decor: `
      <!-- Canyon: Monument Valley Arch Rock, Desert Sun & Soaring Hawk -->
      <circle cx="260" cy="100" r="32" fill="#fb923c" opacity="0.45"/>
      <path d="M640,250 Q690,170 740,250" stroke="currentColor" stroke-width="12" stroke-linecap="round" fill="none" opacity="0.45"/>
      <path d="M780,85 Q795,74 810,85 Q825,74 840,85" fill="none" stroke="currentColor" stroke-width="2.5" opacity="0.6"/>
      <path d="M140,230 L140,205 Q140,200 144,200 L148,200 L148,230 M134,216 L134,210 Q134,207 138,207 L140,207 M148,212 L152,212 Q155,212 155,208 L155,204" stroke="currentColor" stroke-width="2.5" fill="none" opacity="0.5"/>
    `,
    particleColor: 'rgba(255,179,107,0.5)',
  },
  // 4: Candy
  {
    back: 'M0,220 C200,150 380,150 580,220 C780,290 960,140 1180,200 C1320,240 1380,190 1440,210 L1440,320 L0,320 Z',
    front: 'M0,250 C180,190 340,190 520,250 C700,310 880,180 1080,230 C1240,270 1340,220 1440,240 L1440,320 L0,320 Z',
    decor: `
      <!-- Candy: Giant Swirled Lollipops, Frosted Hills & Gumdrop Peaks -->
      <line x1="280" y1="210" x2="280" y2="130" stroke="#fff" stroke-width="5" opacity="0.8"/>
      <circle cx="280" cy="120" r="22" fill="#ff6b6b" opacity="0.9"/>
      <circle cx="280" cy="120" r="14" fill="#ffd166" opacity="0.9"/>
      <circle cx="280" cy="120" r="6" fill="#ff6b6b" opacity="0.9"/>
      <line x1="1100" y1="220" x2="1100" y2="150" stroke="#fff" stroke-width="4" opacity="0.8"/>
      <circle cx="1100" cy="142" r="18" fill="#4f7cff" opacity="0.9"/>
      <circle cx="1100" cy="142" r="11" fill="#ff8fd0" opacity="0.9"/>
      <!-- Gumdrop mountain peaks & frosted sugar drips -->
      <path d="M680,260 C680,210 730,195 750,195 C770,195 820,210 820,260 Z" fill="#f472b6" opacity="0.55"/>
      <circle cx="750" cy="195" r="4" fill="#fef08a"/>
      <path d="M460,250 C460,215 490,205 505,205 C520,205 550,215 550,250 Z" fill="#2dd4bf" opacity="0.5"/>
      <circle cx="505" cy="205" r="3.5" fill="#ffffff"/>
    `,
    particleColor: 'rgba(255,143,208,0.5)',
  },
  // 5: Jungle
  {
    back: 'M0,210 C280,160 420,260 700,180 C980,100 1140,240 1440,170 L1440,320 L0,320 Z',
    front: 'M0,240 C240,190 460,290 740,220 C980,140 1200,270 1440,210 L1440,320 L0,320 Z',
    decor: `
      <!-- Jungle: Broad Rainforest Canopy Leaves -->
      <path d="M500,260 Q530,190 580,200 Q560,240 500,260" fill="currentColor" opacity="0.55"/>
      <path d="M880,240 Q910,175 960,185 Q940,225 880,240" fill="currentColor" opacity="0.55"/>
    `,
    particleColor: 'rgba(168,255,107,0.5)',
  },
  // 6: Lava / Volcano
  {
    back: 'M0,250 L240,140 L420,230 L680,110 L860,240 L1100,130 L1300,230 L1440,170 L1440,320 L0,320 Z',
    front: 'M0,270 L200,180 L380,260 L620,150 L800,270 L1040,170 L1240,260 L1440,210 L1440,320 L0,320 Z',
    decor: `
      <!-- Volcano: Caldera Magma Glow -->
      <circle cx="680" cy="110" r="14" fill="#ff4500" opacity="0.75" filter="drop-shadow(0 0 10px #ffb703)"/>
      <circle cx="1100" cy="130" r="10" fill="#ff4500" opacity="0.65"/>
    `,
    particleColor: 'rgba(255,107,107,0.5)',
  },
  // 7: Night
  {
    back: 'M0,220 C300,170 500,240 800,180 C1100,120 1300,230 1440,190 L1440,320 L0,320 Z',
    front: 'M0,250 C260,200 480,270 760,210 C1040,150 1260,260 1440,220 L1440,320 L0,320 Z',
    decor: `
      <!-- Night: Crescent Moon & Pine Trees -->
      <path d="M1200,60 A24,24 0 1 0 1228,88 A20,20 0 1 1 1200,60 Z" fill="#ffd166" opacity="0.8" filter="drop-shadow(0 0 12px #ffd166)"/>
      <polygon points="320,240 330,200 340,240" fill="currentColor" opacity="0.6"/>
      <polygon points="350,245 360,195 370,245" fill="currentColor" opacity="0.65"/>
      <polygon points="380,250 390,208 400,250" fill="currentColor" opacity="0.55"/>
    `,
    particleColor: 'rgba(195,181,255,0.5)',
  },
  // 8: Neon
  {
    back: 'M0,230 L360,190 L720,230 L1080,190 L1440,230 L1440,320 L0,320 Z',
    front: 'M0,260 L360,220 L720,260 L1080,220 L1440,260 L1440,320 L0,320 Z',
    decor: `
      <!-- Neon: Cyberpunk Spire Towers & Grid Rays -->
      <line x1="360" y1="190" x2="360" y2="120" stroke="#2ef0c6" stroke-width="3" opacity="0.8"/>
      <circle cx="360" cy="116" r="4" fill="#ff2a85"/>
      <line x1="1080" y1="190" x2="1080" y2="110" stroke="#ff2a85" stroke-width="3" opacity="0.8"/>
      <circle cx="1080" cy="106" r="4" fill="#2ef0c6"/>
    `,
    particleColor: 'rgba(123,255,234,0.5)',
  },
  // 9: Galaxy
  {
    back: 'M0,250 C400,150 800,150 1440,250 L1440,320 L0,320 Z',
    front: 'M0,270 C360,180 840,180 1440,270 L1440,320 L0,320 Z',
    decor: `
      <!-- Galaxy: Saturn-like Ringed Planet -->
      <circle cx="1180" cy="110" r="28" fill="#ffd166" opacity="0.75"/>
      <ellipse cx="1180" cy="110" rx="55" ry="12" fill="none" stroke="#ffb703" stroke-width="4" transform="rotate(-20 1180 110)" opacity="0.85"/>
    `,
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

  // Update SVG vector silhouettes and decorative scenery for this chapter
  const sil = CHAPTER_SILHOUETTES[chapterIndex] || CHAPTER_SILHOUETTES[0];
  const pathBack = $('scenery-path-back');
  const pathFront = $('scenery-path-front');
  const decor = $('scenery-decor');
  if (pathBack && pathFront) {
    pathBack.setAttribute('d', sil.back);
    pathFront.setAttribute('d', sil.front);
  }
  if (decor) {
    decor.innerHTML = sil.decor || '';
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

  // Layered scenery (meadow-scenery.js, ocean-scenery.js) in the .ocean-layer-* containers
  const SCENERY = { 0: MeadowScenery, 1: OceanScenery, ...CHAPTER_SCENERIES };
  Object.entries(SCENERY).forEach(([ci, s]) => { if (Number(ci) !== chapterIndex) s.unmount(el); });
  if (SCENERY[chapterIndex]) SCENERY[chapterIndex].mount(el);

  // Render rich chapter-specific foreground scenery items
  const fgHtml = CHAPTER_FOREGROUNDS[chapterIndex] || '';
  const fgGame = $('chapter-foreground-game');
  const fgLevels = $('chapter-foreground-levels');
  if (fgGame) fgGame.innerHTML = fgHtml;
  if (fgLevels) fgLevels.innerHTML = fgHtml;
}

// Per-chapter foreground HTML used to live here; every chapter now has a layered
// scenery module (meadow-scenery.js, ocean-scenery.js, chapter-scenery.js). The
// AI Studio originals are archived in archive/aistudio/foregrounds-v1.js.
const CHAPTER_FOREGROUNDS = [];

// Thematic Elemental Chapter Transitions: Dedicated scenic takeovers for every chapter
const CHAPTER_TRANSITIONS = [
  // 0: Meadow (Rolling green pasture hills & spring wildflowers)
  {
    backdrop: 'rgba(6, 31, 13, 0.88)',
    stageHtml: `
      <div class="transition-elem-layer layer-3">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,170 C220,120 440,200 680,140 C920,80 1080,180 1200,140 L1200,360 L0,360 Z" fill="#0d3819"/>
        </svg>
        <div class="stage-fill" style="background:#0d3819;"></div>
      </div>
      <div class="transition-elem-layer layer-2">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,200 C200,150 420,230 650,170 C880,120 1040,210 1200,170 L1200,360 L0,360 Z" fill="#1b6334"/>
        </svg>
        <div class="stage-fill" style="background:#1b6334;"></div>
      </div>
      <div class="transition-elem-layer layer-1">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,230 C180,180 380,250 600,200 C820,150 1000,240 1200,200 L1200,360 L0,360 Z" fill="#2bb673"/>
          <circle cx="280" cy="210" r="12" fill="#5ee29a" opacity="0.6"/>
          <circle cx="850" cy="180" r="14" fill="#ffd166" opacity="0.5"/>
        </svg>
        <div class="stage-fill" style="background:linear-gradient(180deg, #2bb673 0%, #166534 100%);"></div>
      </div>
    `,
    particles: ['heart', 'leaf', 'sparkle', 'leaf', 'heart', 'sparkle', 'leaf', 'heart'],
    cardBorder: 'rgba(94, 226, 154, 0.55)',
    cardShadow: 'rgba(94, 226, 154, 0.35)',
    badgeColor: '#5ee29a',
    badgeBg: 'rgba(94, 226, 154, 0.16)',
  },
  // 1: Ocean (Aqua semi-transparent wave crests & bubbles)
  {
    backdrop: 'rgba(4, 16, 36, 0.88)',
    stageHtml: `
      <div class="transition-elem-layer layer-3">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,150 C180,210 360,90 540,160 C720,230 950,110 1200,170 L1200,360 L0,360 Z" fill="#0c2340"/>
        </svg>
        <div class="stage-fill" style="background:#0c2340;"></div>
      </div>
      <div class="transition-elem-layer layer-2">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,180 C220,110 440,230 660,150 C880,80 1060,200 1200,130 L1200,360 L0,360 Z" fill="#0284c7"/>
        </svg>
        <div class="stage-fill" style="background:linear-gradient(180deg, #0284c7 0%, #0369a1 100%);"></div>
      </div>
      <div class="transition-elem-layer layer-1">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,205 C160,250 360,170 560,220 C760,270 960,180 1200,210 L1200,360 L0,360 Z" fill="#38bdf8"/>
        </svg>
        <div class="stage-fill" style="background:linear-gradient(180deg, #38bdf8 0%, #0284c7 50%, #0c4a6e 100%);"></div>
      </div>
    `,
    particles: ['bubble', 'wave', 'bubble', 'bubble', 'wave', 'bubble', 'wave', 'bubble'],
    cardBorder: 'rgba(56, 189, 248, 0.55)',
    cardShadow: 'rgba(56, 189, 248, 0.35)',
    badgeColor: '#38bdf8',
    badgeBg: 'rgba(56, 189, 248, 0.16)',
  },
  // 2: Frost (Glacial ice crags, icicles & blizzard crystals)
  {
    backdrop: 'rgba(4, 20, 33, 0.90)',
    stageHtml: `
      <div class="transition-elem-layer layer-3">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,170 L140,85 L280,180 L460,70 L620,190 L790,75 L950,180 L1110,75 L1200,150 L1200,360 L0,360 Z" fill="#082f49"/>
        </svg>
        <div class="stage-fill" style="background:#082f49;"></div>
      </div>
      <div class="transition-elem-layer layer-2">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,195 L160,110 L330,205 L520,95 L700,200 L880,105 L1060,210 L1200,165 L1200,360 L0,360 Z" fill="#0284c7"/>
        </svg>
        <div class="stage-fill" style="background:linear-gradient(180deg, #0284c7 0%, #0369a1 100%);"></div>
      </div>
      <div class="transition-elem-layer layer-1">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,225 L130,150 L300,230 L480,135 L660,225 L840,140 L1020,230 L1200,180 L1200,360 L0,360 Z" fill="#bae6fd"/>
          <polygon points="480,130 490,165 480,200 470,165" fill="#ffffff" opacity="0.8"/>
          <polygon points="840,135 848,160 840,185 832,160" fill="#ffffff" opacity="0.8"/>
        </svg>
        <div class="stage-fill" style="background:linear-gradient(180deg, #bae6fd 0%, #7dd3fc 40%, #0284c7 100%);"></div>
      </div>
    `,
    particles: ['snow', 'gem', 'snow', 'sparkle', 'gem', 'snow', 'gem', 'snow'],
    cardBorder: 'rgba(186, 230, 253, 0.55)',
    cardShadow: 'rgba(186, 230, 253, 0.45)',
    badgeColor: '#bae6fd',
    badgeBg: 'rgba(186, 230, 253, 0.18)',
  },
  // 3: Canyon (Sandstone Mesa Cliffs, desert dust storm & tumbling boulders)
  {
    backdrop: 'rgba(45, 15, 6, 0.92)',
    stageHtml: `
      <div class="transition-elem-layer layer-3">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,135 L170,135 L220,80 L440,80 L490,145 L720,145 L770,70 L1020,70 L1070,135 L1200,135 L1200,360 L0,360 Z" fill="#351206"/>
        </svg>
        <div class="stage-fill" style="background:#351206;"></div>
      </div>
      <div class="transition-elem-layer layer-2">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,170 L210,170 L260,115 L500,115 L560,185 L780,185 L840,110 L1060,110 L1120,170 L1200,170 L1200,360 L0,360 Z" fill="#7c2d12"/>
          <line x1="260" y1="135" x2="500" y2="135" stroke="#9a3412" stroke-width="3" opacity="0.6"/>
          <line x1="840" y1="130" x2="1060" y2="130" stroke="#9a3412" stroke-width="3" opacity="0.6"/>
        </svg>
        <div class="stage-fill" style="background:linear-gradient(180deg, #7c2d12 0%, #451a03 100%);"></div>
      </div>
      <div class="transition-elem-layer layer-1">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,210 L180,210 L230,155 L450,155 L510,225 L730,225 L790,150 L1000,150 L1060,210 L1200,210 L1200,360 L0,360 Z" fill="#c2410c"/>
          <path d="M590,225 Q630,165 670,225" stroke="#ea580c" stroke-width="12" fill="none" opacity="0.85"/>
        </svg>
        <div class="stage-fill" style="background:linear-gradient(180deg, #c2410c 0%, #9a3412 50%, #431407 100%);"></div>
      </div>
    `,
    particles: ['rock', 'sun', 'rock', 'rock', 'sparkle', 'sun', 'rock', 'rock'],
    cardBorder: 'rgba(251, 146, 60, 0.55)',
    cardShadow: 'rgba(234, 88, 12, 0.45)',
    badgeColor: '#fb923c',
    badgeBg: 'rgba(251, 146, 60, 0.18)',
  },
  // 4: Candy (Pastry frosting hills & cascading sweet treats)
  {
    backdrop: 'rgba(40, 6, 52, 0.90)',
    stageHtml: `
      <div class="transition-elem-layer layer-3">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,165 C160,105 320,230 480,155 C640,85 800,230 960,145 C1100,75 1200,185 1200,185 L1200,360 L0,360 Z" fill="#3b0764"/>
        </svg>
        <div class="stage-fill" style="background:#3b0764;"></div>
      </div>
      <div class="transition-elem-layer layer-2">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,190 C180,125 350,245 520,165 C680,95 840,235 1000,165 C1120,115 1200,205 1200,205 L1200,360 L0,360 Z" fill="#a21caf"/>
        </svg>
        <div class="stage-fill" style="background:linear-gradient(180deg, #a21caf 0%, #701a75 100%);"></div>
      </div>
      <div class="transition-elem-layer layer-1">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,220 C160,155 330,265 500,195 C660,125 820,255 980,185 C1110,145 1200,225 1200,225 L1200,360 L0,360 Z" fill="#f472b6"/>
          <circle cx="320" cy="180" r="16" fill="#fb7185"/>
          <circle cx="320" cy="180" r="10" fill="#fef08a"/>
          <circle cx="860" cy="170" r="14" fill="#a855f7"/>
          <circle cx="860" cy="170" r="8" fill="#ffffff"/>
        </svg>
        <div class="stage-fill" style="background:linear-gradient(180deg, #f472b6 0%, #db2777 40%, #9d174d 100%);"></div>
      </div>
    `,
    particles: ['candy', 'candy', 'heart', 'heart', 'candy', 'candy', 'sparkle', 'heart'],
    cardBorder: 'rgba(244, 114, 182, 0.55)',
    cardShadow: 'rgba(244, 114, 182, 0.45)',
    badgeColor: '#f472b6',
    badgeBg: 'rgba(244, 114, 182, 0.18)',
  },
  // 5: Jungle (Rainforest canopy & cascading tropical leaves)
  {
    backdrop: 'rgba(4, 28, 14, 0.90)',
    stageHtml: `
      <div class="transition-elem-layer layer-3">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,155 C200,95 360,215 560,145 C760,75 910,205 1110,135 C1185,105 1200,165 1200,165 L1200,360 L0,360 Z" fill="#052e16"/>
        </svg>
        <div class="stage-fill" style="background:#052e16;"></div>
      </div>
      <div class="transition-elem-layer layer-2">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,185 C220,125 390,245 590,175 C790,105 950,235 1130,165 C1185,135 1200,195 1200,195 L1200,360 L0,360 Z" fill="#166534"/>
        </svg>
        <div class="stage-fill" style="background:linear-gradient(180deg, #166534 0%, #14532d 100%);"></div>
      </div>
      <div class="transition-elem-layer layer-1">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,215 C200,155 370,265 570,195 C770,135 930,255 1110,185 C1185,165 1200,225 1200,225 L1200,360 L0,360 Z" fill="#4ade80"/>
          <path d="M460,225 Q490,165 540,175 Q520,215 460,225" fill="#22c55e"/>
          <path d="M820,205 Q850,145 900,155 Q880,195 820,205" fill="#22c55e"/>
        </svg>
        <div class="stage-fill" style="background:linear-gradient(180deg, #4ade80 0%, #22c55e 40%, #15803d 100%);"></div>
      </div>
    `,
    particles: ['leaf', 'leaf', 'leaf', 'leaf', 'leaf', 'leaf', 'sparkle', 'leaf'],
    cardBorder: 'rgba(74, 222, 128, 0.55)',
    cardShadow: 'rgba(74, 222, 128, 0.40)',
    badgeColor: '#4ade80',
    badgeBg: 'rgba(74, 222, 128, 0.18)',
  },
  // 6: Volcano (Sharp Magma Crags & glowing lava surge)
  {
    backdrop: 'rgba(32, 6, 6, 0.92)',
    stageHtml: `
      <div class="transition-elem-layer layer-3">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,175 L210,95 L390,195 L590,85 L770,185 L970,85 L1130,185 L1200,115 L1200,360 L0,360 Z" fill="#260606"/>
        </svg>
        <div class="stage-fill" style="background:#260606;"></div>
      </div>
      <div class="transition-elem-layer layer-2">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,195 L190,125 L360,215 L550,115 L730,205 L920,115 L1090,205 L1200,145 L1200,360 L0,360 Z" fill="#991b1b"/>
        </svg>
        <div class="stage-fill" style="background:linear-gradient(180deg, #991b1b 0%, #7f1d1d 100%);"></div>
      </div>
      <div class="transition-elem-layer layer-1">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,225 L170,155 L330,235 L510,145 L690,225 L870,145 L1050,225 L1200,175 L1200,360 L0,360 Z" fill="#ef4444"/>
          <circle cx="510" cy="140" r="12" fill="#ff7849" filter="drop-shadow(0 0 8px #ff4500)"/>
          <circle cx="870" cy="140" r="10" fill="#ff7849" filter="drop-shadow(0 0 8px #ff4500)"/>
        </svg>
        <div class="stage-fill" style="background:linear-gradient(180deg, #ef4444 0%, #dc2626 35%, #991b1b 100%);"></div>
      </div>
    `,
    particles: ['flame', 'flame', 'sparkle', 'flame', 'sparkle', 'flame', 'sparkle', 'flame'],
    cardBorder: 'rgba(239, 68, 68, 0.55)',
    cardShadow: 'rgba(239, 68, 68, 0.45)',
    badgeColor: '#fca5a5',
    badgeBg: 'rgba(239, 68, 68, 0.18)',
  },
  // 7: Night (Midnight Horizon with pine silhouettes under crescent moon)
  {
    backdrop: 'rgba(9, 10, 33, 0.92)',
    stageHtml: `
      <div class="transition-elem-layer layer-3">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,165 C270,115 450,215 710,155 C970,95 1130,195 1200,155 L1200,360 L0,360 Z" fill="#0f0a2a"/>
        </svg>
        <div class="stage-fill" style="background:#0f0a2a;"></div>
      </div>
      <div class="transition-elem-layer layer-2">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,190 C250,145 430,235 690,180 C950,120 1110,220 1200,180 L1200,360 L0,360 Z" fill="#312e81"/>
        </svg>
        <div class="stage-fill" style="background:linear-gradient(180deg, #312e81 0%, #1e1b4b 100%);"></div>
      </div>
      <div class="transition-elem-layer layer-1">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,220 C230,175 410,260 660,210 C910,150 1090,245 1200,210 L1200,360 L0,360 Z" fill="#818cf8"/>
          <polygon points="310,240 320,195 330,240" fill="#1e1b4b"/>
          <polygon points="340,245 350,190 360,245" fill="#1e1b4b"/>
          <polygon points="850,230 860,185 870,230" fill="#1e1b4b"/>
        </svg>
        <div class="stage-fill" style="background:linear-gradient(180deg, #818cf8 0%, #6366f1 40%, #4338ca 100%);"></div>
      </div>
    `,
    particles: ['sparkle', 'star', 'moon', 'sparkle', 'sparkle', 'star', 'moon', 'sparkle'],
    cardBorder: 'rgba(129, 140, 248, 0.55)',
    cardShadow: 'rgba(129, 140, 248, 0.40)',
    badgeColor: '#a5b4fc',
    badgeBg: 'rgba(129, 140, 248, 0.18)',
  },
  // 8: Neon (Cyber sawtooth towers & laser frequency skyline)
  {
    backdrop: 'rgba(4, 5, 16, 0.94)',
    stageHtml: `
      <div class="transition-elem-layer layer-3">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,180 L150,110 L300,180 L450,110 L600,180 L750,110 L900,180 L1050,110 L1200,180 L1200,360 L0,360 Z" fill="#0a0a14"/>
        </svg>
        <div class="stage-fill" style="background:#0a0a14;"></div>
      </div>
      <div class="transition-elem-layer layer-2">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,200 L150,140 L300,200 L450,140 L600,200 L750,140 L900,200 L1050,140 L1200,200 L1200,360 L0,360 Z" fill="#ff2a85"/>
        </svg>
        <div class="stage-fill" style="background:linear-gradient(180deg, #ff2a85 0%, #99104b 100%);"></div>
      </div>
      <div class="transition-elem-layer layer-1">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,225 L150,170 L300,225 L450,170 L600,225 L750,170 L900,225 L1050,170 L1200,225 L1200,360 L0,360 Z" fill="#2ef0c6"/>
        </svg>
        <div class="stage-fill" style="background:linear-gradient(180deg, #2ef0c6 0%, #00ffff 35%, #059669 100%);"></div>
      </div>
    `,
    particles: ['bolt', 'gem', 'sparkle', 'bolt', 'gem', 'bolt', 'gem', 'bolt'],
    cardBorder: 'rgba(46, 240, 198, 0.55)',
    cardShadow: 'rgba(46, 240, 198, 0.45)',
    badgeColor: '#2ef0c6',
    badgeBg: 'rgba(46, 240, 198, 0.18)',
  },
  // 9: Galaxy (Cosmic Hyperbolic Rings & interstellar warp vortex)
  {
    backdrop: 'rgba(11, 4, 22, 0.94)',
    stageHtml: `
      <div class="transition-elem-layer layer-3">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,200 C300,100 600,80 900,100 C1050,110 1200,180 1200,180 L1200,360 L0,360 Z" fill="#11092a"/>
        </svg>
        <div class="stage-fill" style="background:#11092a;"></div>
      </div>
      <div class="transition-elem-layer layer-2">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,220 C320,130 620,110 920,130 C1060,140 1200,200 1200,200 L1200,360 L0,360 Z" fill="#6b21a8"/>
        </svg>
        <div class="stage-fill" style="background:linear-gradient(180deg, #6b21a8 0%, #581c87 100%);"></div>
      </div>
      <div class="transition-elem-layer layer-1">
        <svg viewBox="0 0 1200 360" preserveAspectRatio="none" class="stage-svg">
          <path d="M0,240 C340,160 640,140 940,160 C1070,170 1200,225 1200,225 L1200,360 L0,360 Z" fill="#ffd166"/>
        </svg>
        <div class="stage-fill" style="background:linear-gradient(180deg, #ffd166 0%, #f59e0b 35%, #7e22ce 100%);"></div>
      </div>
    `,
    particles: ['planet', 'star', 'star', 'sparkle', 'sparkle', 'planet', 'sparkle', 'star'],
    cardBorder: 'rgba(255, 209, 102, 0.55)',
    cardShadow: 'rgba(255, 209, 102, 0.45)',
    badgeColor: '#fef08a',
    badgeBg: 'rgba(255, 209, 102, 0.18)',
  },
];

let waveTransitionTimer = null;
export function playChapterWaveTransition(toChapter, onDone) {
  const ch = CHAPTERS[toChapter] || CHAPTERS[0];
  const overlay = $('chapter-wave-transition');
  if (!overlay) {
    applyChapterAtmosphere($('screen-game'), toChapter, theme);
    if (onDone) onDone();
    return;
  }

  // Sound & Haptics fanfare matching chapter atmosphere
  if (toChapter === 2) { Sound.ice && Sound.ice(); Sound.milestone(); }
  else if (toChapter === 6) { Sound.boom && Sound.boom(); Sound.milestone(); }
  else if (toChapter === 1) { Sound.portal && Sound.portal(); Sound.milestone(); }
  else { Sound.unlockAll && Sound.unlockAll(); Sound.milestone(); }
  Haptics.win();

  // Retrieve dedicated thematic configuration
  const cfg = CHAPTER_TRANSITIONS[toChapter] || CHAPTER_TRANSITIONS[0];

  // Apply backdrop background
  const backdropEl = $('transition-backdrop');
  if (backdropEl) backdropEl.style.background = cfg.backdrop;

  // Render authentic scenic stage
  const stageEl = $('transition-stage');
  if (stageEl) stageEl.innerHTML = cfg.stageHtml;

  // Populate floating thematic particles. Each motion positions them differently
  // (rise from the bottom, fall from the top, blow across, twinkle in place).
  const MOTIONS = ['rise', 'wave', 'freeze', 'dust', 'bounce', 'curtain', 'erupt', 'dusk', 'glitch', 'warp'];
  const motion = MOTIONS[toChapter] || 'rise';
  const partCont = $('transition-particles');
  if (partCont) {
    partCont.innerHTML = cfg.particles.map((char, i) => {
      const left = 7 + i * 11 + (i % 3) * 3;
      const delay = (i * 0.16).toFixed(2);
      const size = 20 + (i % 3) * 6;
      const row = i % 7;
      return `<span class="sweep-elem" style="left:${left}%;--p-row:${row};animation-delay:${delay}s;font-size:${size}px;">${ic(char, 'fx-ic')}</span>`;
    }).join('');
  }

  // Populate chapter info card
  const iconMap = ['leaf', 'wave', 'snow', 'sun', 'candy', 'leaf', 'flame', 'moon', 'bolt', 'planet'];
  const icon = iconMap[toChapter] || 'sparkle';
  const badgeEl = $('wave-card-badge');
  if (badgeEl) {
    const prevChapterCompleted = toChapter > 0 && Save.unlocked() > toChapter * LEVELS_PER_CHAPTER;
    if (prevChapterCompleted) {
      badgeEl.textContent = `CHAPTER ${toChapter} COMPLETED!`;
    } else {
      badgeEl.textContent = `CHAPTER ${toChapter + 1} · ${ch.name.toUpperCase()}`;
    }
    badgeEl.style.color = cfg.badgeColor;
    badgeEl.style.background = cfg.badgeBg;
    badgeEl.style.borderColor = cfg.cardBorder;
  }
  const iconEl = $('wave-card-icon');
  if (iconEl) iconEl.innerHTML = ic(icon);
  const haloEl = $('wave-card-halo');
  if (haloEl) haloEl.style.background = `radial-gradient(circle, ${cfg.cardShadow} 0%, transparent 70%)`;
  const subEl = $('wave-card-sub');
  if (subEl) subEl.textContent = `${ch.mech ? ch.mech.title : 'New Area'} · ${ch.intro || 'New mechanics unlocked'}`;

  const cardEl = $('chapter-wave-card');
  if (cardEl) {
    cardEl.style.borderColor = cfg.cardBorder;
    cardEl.style.boxShadow = `0 10px 22px rgba(0, 0, 0, 0.5), 0 0 0 1px ${cfg.cardShadow}`;
  }

  // Remove theme classes and assign current
  const themeClassList = [
    'theme-meadow', 'theme-ocean', 'theme-frost', 'theme-canyon', 'theme-candy',
    'theme-jungle', 'theme-volcano', 'theme-night', 'theme-neon', 'theme-galaxy'
  ];
  themeClassList.forEach(cls => overlay.classList.remove(cls));
  overlay.classList.add(themeClassList[toChapter] || 'theme-meadow');
  MOTIONS.forEach(m => overlay.classList.remove('motion-' + m));
  overlay.classList.add('motion-' + motion);

  // Show the overlay in its hidden pose, reflow, then start the entrance
  overlay.classList.remove('hidden', 'receding', 'peaking', 'surging');
  void overlay.offsetWidth;
  overlay.classList.add('surging');
  document.body.classList.add('chapter-transitioning');

  // Mark chapter intro as seen
  Save.markIntro(toChapter);

  clearTimeout(waveTransitionTimer);
  let t1 = null, t2 = null;
  let applied = false;
  let isSkipping = false;

  const finishTransition = () => {
    if (!applied) {
      applied = true;
      applyChapterAtmosphere($('screen-game'), toChapter, theme);
      applyChapterAtmosphere($('screen-levels'), toChapter, theme);
      if (onDone) onDone();
    }
  };

  const skipTransition = (e) => {
    if (isSkipping) return;
    if (e) {
      if (e.stopPropagation) e.stopPropagation();
      if (e.preventDefault) e.preventDefault();
    }
    isSkipping = true;
    clearTimeout(t1);
    clearTimeout(t2);
    clearTimeout(waveTransitionTimer);
    finishTransition();
    Sound.unlockAll && Sound.unlockAll();
    overlay.classList.add('skipping');
    document.body.classList.remove('chapter-transitioning', 'chapter-covered');
    setTimeout(() => {
      overlay.classList.add('hidden');
      overlay.classList.remove('surging', 'peaking', 'receding', 'skipping');
      overlay.onclick = null;
    }, 160);
  };
  overlay.onclick = skipTransition;

  // While submerged, swap atmosphere and scenery to destination chapter, and load the new level
  t1 = setTimeout(() => {
    if (isSkipping) return;
    overlay.classList.remove('surging');
    overlay.classList.add('peaking');
    document.body.classList.add('chapter-covered');
    finishTransition();
  }, 850);

  // Stage recedes smoothly to unveil the new level
  t2 = setTimeout(() => {
    if (isSkipping) return;
    overlay.classList.remove('peaking');
    overlay.classList.add('receding');
    document.body.classList.remove('chapter-covered');
    Sound.unlockAll && Sound.unlockAll();
  }, 1950);

  // Fully hide overlay after receding
  waveTransitionTimer = setTimeout(() => {
    if (isSkipping) return;
    document.body.classList.remove('chapter-transitioning', 'chapter-covered');
    overlay.classList.add('hidden');
    overlay.classList.remove('surging', 'peaking', 'receding');
    overlay.onclick = null;
  }, 3050);
}

// Backwards-compatible aliases
export const playChapterCurtainTransition = playChapterWaveTransition;
export const playChapterSparkleFX = playChapterWaveTransition;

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
    else if (armedTheme === t.id) tag = `<span class="theme-price confirm">Buy now ${ic('coin')}${t.price}</span>`;
    else if (s.coins < t.price) tag = `<span class="theme-price poor">${ic('lock')} ${ic('coin')}${t.price}</span>`;
    else tag = `<span class="theme-price">${ic('unlock')} Buy ${ic('coin')}${t.price}</span>`;
    return `<button class="theme-card${active ? ' active' : ''}${owned ? '' : ' locked'}" data-theme="${t.id}" style="--tp-1:${t.preview[0]};--tp-2:${t.preview[1]};--tp-bg:${t.preview[2]};--tp-chev:${t.chev};--tp-accent:${t.vars['--accent']};--tp-card-border:${t.cardBorder || '#ffd166'}">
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
  renderCosmetics();
  // Switch to themes tab by default
  $('tab-themes-btn')?.classList.add('active');
  $('tab-trails-btn')?.classList.remove('active');
  $('shop-themes-pane')?.classList.add('active');
  $('shop-themes-pane')?.classList.remove('hidden');
  $('shop-trails-pane')?.classList.remove('active');
  $('shop-trails-pane')?.classList.add('hidden');
  openOverlay('themes');
}
document.querySelectorAll('[data-themes]').forEach(b => b.addEventListener('click', openThemes));
$('themes-close').addEventListener('click', () => { Sound.tap(); closeOverlay('themes'); });

// Shop tab switching
$('tab-themes-btn')?.addEventListener('click', () => {
  Sound.tap();
  $('tab-themes-btn').classList.add('active');
  $('tab-trails-btn').classList.remove('active');
  $('shop-themes-pane').classList.add('active');
  $('shop-themes-pane').classList.remove('hidden');
  $('shop-trails-pane').classList.remove('active');
  $('shop-trails-pane').classList.add('hidden');
  setTimeout(() => hints.themes?.(), 50);
});
$('tab-trails-btn')?.addEventListener('click', () => {
  Sound.tap();
  $('tab-trails-btn').classList.add('active');
  $('tab-themes-btn').classList.remove('active');
  $('shop-trails-pane').classList.add('active');
  $('shop-trails-pane').classList.remove('hidden');
  $('shop-themes-pane').classList.remove('active');
  $('shop-themes-pane').classList.add('hidden');
  renderCosmetics();
  setTimeout(() => hints.trails?.(), 50);
});

// ---------- Custom Arrow Trails & Impact VFX ----------
const TRAILS = [
  {
    id: 'default',
    name: 'Classic Breeze',
    price: 0,
    sub: 'Smooth emerald stream',
    color: '#5ee29a',
    bg: 'linear-gradient(135deg, rgba(94,226,154,0.25), rgba(43,182,115,0.15))',
    iconSvg: `<svg viewBox="0 0 36 36" class="cosmetic-svg" style="width:34px;height:34px;"><path d="M18 4l-9 9h6v11h6V13h6z" fill="#5ee29a"/><path d="M12 27v6M18 27v7M24 27v5" stroke="#a7f3d0" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'starlight',
    name: 'Starlight Dust',
    price: 450,
    sub: 'Glittering golden stardust',
    color: '#ffd166',
    bg: 'linear-gradient(135deg, rgba(255,209,102,0.25), rgba(255,159,28,0.15))',
    iconSvg: `<svg viewBox="0 0 36 36" class="cosmetic-svg" style="width:34px;height:34px;"><path d="M18 4l-9 9h6v10h6V13h6z" fill="#ffd166"/><path d="M18 26l1.2 3.2L22 30.5l-2.8 1.3L18 35l-1.2-3.2L14 30.5l2.8-1.3z" fill="#ffffff" opacity="0.95"/><circle cx="9" cy="27" r="1.5" fill="#ffe08a"/><circle cx="27" cy="28" r="1.5" fill="#ffe08a"/></svg>`,
  },
  {
    id: 'flame',
    name: 'Flame Meteor',
    price: 600,
    sub: 'Blazing volcanic embers',
    color: '#ff6b4a',
    bg: 'linear-gradient(135deg, rgba(255,107,74,0.25), rgba(220,38,38,0.15))',
    iconSvg: `<svg viewBox="0 0 36 36" class="cosmetic-svg" style="width:34px;height:34px;"><path d="M18 3l-8 9h5v8h6v-8h5z" fill="#ff4d00"/><path d="M15 22c-2 4 0 7 3 11 3-4 5-7 3-11z" fill="#ffd166"/><circle cx="10" cy="27" r="2" fill="#ff7700"/><circle cx="26" cy="26" r="2" fill="#ff7700"/><circle cx="18" cy="30" r="1.5" fill="#ffffff"/></svg>`,
  },
  {
    id: 'sakura',
    name: 'Sakura Petals',
    price: 650,
    sub: 'Delicate pink floral flutter',
    color: '#ff8fd0',
    bg: 'linear-gradient(135deg, rgba(255,143,208,0.25), rgba(236,72,153,0.15))',
    iconSvg: `<svg viewBox="0 0 36 36" class="cosmetic-svg" style="width:34px;height:34px;"><path d="M18 4l-8 9h5v10h6V13h5z" fill="#ff8fd0"/><path d="M11 26c-2 2-1 4 1 3s3-3 3-3-1-2-4 0z" fill="#f472b6"/><path d="M25 28c2 2 1 4-1 3s-3-3-3-3 1-2 4 0z" fill="#f472b6"/><circle cx="18" cy="30" r="2" fill="#fbcfe8"/></svg>`,
  },
  {
    id: 'neon',
    name: 'Cyber Neon',
    price: 750,
    sub: 'Hyper-speed laser lightning',
    color: '#7bffea',
    bg: 'linear-gradient(135deg, rgba(123,255,234,0.25), rgba(46,240,198,0.15))',
    iconSvg: `<svg viewBox="0 0 36 36" class="cosmetic-svg" style="width:34px;height:34px;"><path d="M18 3l-9 9h6v9h6v-9h6z" fill="#2ef0c6"/><path d="M12 23l-2 4 3 1-2 4" stroke="#00ffff" stroke-width="2.2" stroke-linecap="round" fill="none"/><path d="M18 23l1 4-2 1 2 4" stroke="#ff2a85" stroke-width="2.2" stroke-linecap="round" fill="none"/><path d="M24 23l-1 4 2 1-1 4" stroke="#2ef0c6" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>`,
  },
  {
    id: 'cosmic',
    name: 'Galaxy Cosmic',
    price: 900,
    sub: 'Deep violet astral rift',
    color: '#c3b5ff',
    bg: 'linear-gradient(135deg, rgba(195,181,255,0.25), rgba(147,51,234,0.15))',
    iconSvg: `<svg viewBox="0 0 36 36" class="cosmetic-svg" style="width:34px;height:34px;"><path d="M18 3l-8 9h5v10h6v-10h5z" fill="#c3b5ff"/><ellipse cx="18" cy="27" rx="12" ry="4" fill="none" stroke="#a855f7" stroke-width="2.2" transform="rotate(-15 18 27)"/><circle cx="18" cy="27" r="2.5" fill="#ffd166"/><circle cx="9" cy="24" r="1.5" fill="#c084fc"/></svg>`,
  },
];

function renderCosmetics() {
  const tState = Save.trailState();
  const s = Save.get();

  $('trails-grid').innerHTML = TRAILS.map(t => {
    const isUnlocked = !!tState.unlocked[t.id];
    const isEquipped = tState.active === t.id;
    let btnHtml;
    if (isEquipped) {
      btnHtml = `<button class="btn btn-primary cosmetic-action-btn" disabled>Equipped ${ic('check')}</button>`;
    } else if (isUnlocked) {
      btnHtml = `<button class="btn btn-accent cosmetic-action-btn" data-equip-trail="${t.id}">Equip</button>`;
    } else {
      const canAfford = s.coins >= t.price;
      btnHtml = `<button class="btn ${canAfford ? 'btn-primary' : 'btn-ghost'} cosmetic-action-btn" data-buy-trail="${t.id}" ${!canAfford ? 'disabled' : ''}>${ic('coin')}${t.price}</button>`;
    }
    return `
      <div class="cosmetic-card ${isEquipped ? 'equipped' : ''}">
        <div class="cosmetic-preview" style="background:${t.bg};border:1px solid ${t.color}">${t.iconSvg}</div>
        <div class="cosmetic-name">${t.name}</div>
        <div class="cosmetic-sub">${t.sub}</div>
        ${btnHtml}
      </div>
    `;
  }).join('');

  $('trails-grid').querySelectorAll('[data-equip-trail]').forEach(b => {
    b.onclick = () => {
      Save.setTrail(b.dataset.equipTrail);
      board.setCustomCosmetics(Save.trailState().active);
      Sound.tap();
      renderCosmetics();
    };
  });
  $('trails-grid').querySelectorAll('[data-buy-trail]').forEach(b => {
    b.onclick = () => {
      const id = b.dataset.buyTrail;
      const t = TRAILS.find(x => x.id === id);
      if (t && Save.buyTrail(id, t.price)) {
        board.setCustomCosmetics(Save.trailState().active);
        Sound.unlockAll();
        renderCoins();
        renderCosmetics();
        toast(`${t.name} Unlocked & Equipped!`);
      }
    };
  });
}

// ---------- Star Vault Milestones ----------
const STAR_VAULT_TIERS = [
  { stars: 15, unlockPowerup: 'hammer', hammer: 2, coins: 100, label: `Unlock ${ic('hammer')} Hammer + 2 Charges + 100 Coins` },
  { stars: 35, unlockPowerup: 'swapper', swapper: 2, coins: 150, label: `Unlock ${ic('rotate')} Rotate + 2 Charges + 150 Coins` },
  { stars: 60, unlockPowerup: 'ghost', ghost: 2, coins: 200, label: `Unlock ${ic('ghost')} Ghost + 2 Charges + 200 Coins` },
  { stars: 100, coins: 300, hammer: 2, swapper: 2, ghost: 2, label: '300 Coins + 2 of Each Power-up' },
  { stars: 150, coins: 500, trail: 'starlight', label: '500 Coins + "Starlight Dust" Trail' },
  { stars: 220, coins: 700, trail: 'sakura', label: '700 Coins + "Sakura Petals" Trail' },
  { stars: 300, coins: 1000, trail: 'cosmic', label: '1000 Coins + "Galaxy Cosmic" Trail' },
];

function openStarVault() {
  Sound.tap();
  const totalStars = Save.totalStars();
  $('vault-stars-total').textContent = totalStars;
  const listEl = $('vault-list');
  listEl.innerHTML = STAR_VAULT_TIERS.map(t => {
    const isClaimed = Save.vaultClaimed(t.stars);
    const canClaim = totalStars >= t.stars && !isClaimed;
    return `
      <div class="vault-item ${canClaim ? 'unlocked' : ''} ${isClaimed ? 'claimed' : ''}">
        <div class="vault-left">
          <div class="vault-stars-badge">${ic('star')} ${t.stars}</div>
          <div class="vault-desc">
            <b>Milestone Reward</b>
            <span>${t.label}</span>
          </div>
        </div>
        <button class="btn ${canClaim ? 'btn-primary' : 'btn-ghost'} vault-btn" data-vault="${t.stars}" ${!canClaim ? 'disabled' : ''}>
          ${isClaimed ? `Claimed ${ic('check')}` : canClaim ? 'Claim' : `${t.stars - totalStars} to go`}
        </button>
      </div>
    `;
  }).join('');

  listEl.querySelectorAll('[data-vault]').forEach(btn => {
    btn.onclick = () => {
      const ms = parseInt(btn.dataset.vault, 10);
      const tier = STAR_VAULT_TIERS.find(x => x.stars === ms);
      if (tier && Save.totalStars() >= ms && !Save.vaultClaimed(ms)) {
        Save.claimVault(ms, tier);
        Sound.unlockAll();
        Haptics.win();
        board.confetti();
        flyCoins(btn, $('home-coins'), 14);
        toast(`Claimed Vault Tier ${ms} Stars!`);
        renderHome();
        renderPowerupDock();
        openStarVault();
        if (tier.unlockPowerup) showPowerupGuide(tier.unlockPowerup);
      }
    };
  });

  openOverlay('star-vault');
}
$('btn-star-vault')?.addEventListener('click', openStarVault);
$('vault-close')?.addEventListener('click', () => { Sound.tap(); closeOverlay('star-vault'); });

// ---------- Power-up Refill / Buy Modal ----------
let currentPuBuyType = 'hammer';
const PU_PRICES = { hammer: 40, swapper: 35, ghost: 40 };
function openPowerupBuyModal(type) {
  currentPuBuyType = type;
  const price = PU_PRICES[type] || 35;
  const titles = { hammer: 'Get More Hammers', swapper: 'Get More Rotates', ghost: 'Get More Ghosts' };
  const descs = {
    hammer: 'Shatters any stone, frozen ice, or stuck arrow immediately without spending a move.',
    swapper: 'Rotates any chosen arrow 90° clockwise to create an open exit trajectory.',
    ghost: 'Phases any chosen arrow directly through blockers and obstacles to fly free.',
  };
  const icons = { hammer: 'hammer', swapper: 'rotate', ghost: 'ghost' };
  $('pu-modal-icon').innerHTML = ic(icons[type]);
  $('pu-modal-title').textContent = titles[type];
  $('pu-modal-desc').textContent = descs[type];
  $('pu-modal-price').textContent = price;
  openOverlay('pu-modal');
}
$('pu-modal-close')?.addEventListener('click', () => { Sound.tap(); closeOverlay('pu-modal'); });
$('pu-modal-buy')?.addEventListener('click', () => {
  const price = PU_PRICES[currentPuBuyType] || 35;
  if (Save.buyPowerup(currentPuBuyType, price, 1)) {
    Sound.buy();
    renderCoins();
    renderPowerupDock();
    closeOverlay('pu-modal');
    toast(`+1 ${currentPuBuyType.charAt(0).toUpperCase() + currentPuBuyType.slice(1)} added to inventory!`);
  } else {
    Sound.locked();
    bumpCoins(true);
    toast(`${ic('coin')}Need ${price} coins to buy power-up!`);
  }
});
$('pu-modal-ad')?.addEventListener('click', async () => {
  Sound.tap();
  $('pu-modal-ad').disabled = true;
  const ok = await Ads.rewarded();
  $('pu-modal-ad').disabled = false;
  if (ok) {
    Save.addPowerup(currentPuBuyType, 1);
    Sound.buy();
    renderPowerupDock();
    closeOverlay('pu-modal');
    toast(`+1 ${currentPuBuyType.charAt(0).toUpperCase() + currentPuBuyType.slice(1)} granted from ad!`);
  } else {
    toast('Ad not completed. No power-up awarded.');
  }
});

// ---------- scroll edge hints ----------
// Shows a fade at the top/bottom of a scroll area only while more content
// exists in that direction. Returns a refresh function for after re-rendering.
function scrollHints(wrapId) {
  const wrap = $(wrapId);
  if (!wrap) return () => {};
  const el = wrap.querySelector('.scroll');
  if (!el) return () => {};
  const update = () => {
    wrap.classList.toggle('can-up', el.scrollTop > 4);
    wrap.classList.toggle('can-down', el.scrollTop + el.clientHeight < el.scrollHeight - 4);
  };
  el.addEventListener('scroll', update, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(update).observe(el);
  update();
  return update;
}
const hints = { levels: scrollHints('levels-wrap'), ach: scrollHints('ach-wrap'), themes: scrollHints('themes-wrap'), trails: scrollHints('trails-wrap') };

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

// ---------- 7-day escalating daily login reward ----------
const STREAK_LADDER = [
  { coins: 50, label: '50 Coins' },
  { coins: 75, ghost: 1, label: `75 Coins + 1 ${ic('ghost')}` },
  { coins: 100, swapper: 1, label: `100 Coins + 1 ${ic('rotate')}` },
  { coins: 130, hammer: 1, label: `130 Coins + 1 ${ic('hammer')}` },
  { coins: 160, hammer: 1, swapper: 1, ghost: 1, label: '160 Coins + Tool Bundle' },
  { coins: 220, hammer: 2, label: `220 Coins + 2 ${ic('hammer')}` },
  { coins: 400, hammer: 2, swapper: 2, ghost: 2, label: '400 Coins + Grandmaster Pack' },
];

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
  const reward = STREAK_LADDER[dayIx];
  $('reward-sub').innerHTML = s.loginStreak > 1 ? `${ic('flame')}${s.loginStreak}-day streak! Keep it going tomorrow.` : 'Come back every day for escalating coin & power-up prizes.';
  $('reward-days').innerHTML = STREAK_LADDER.map((r, i) => `
    <div class="rd${i < dayIx ? ' past' : i === dayIx ? ' today' : ''}" style="animation-delay:${80 + i * 60}ms">
      <span>Day ${i + 1}</span>
      ${ic('coin')}<b>${r.coins}</b>
      <small style="font-size:10px;opacity:0.9;display:block;margin-top:2px;">${r.hammer ? ic('hammer') : ''}${r.swapper ? ic('rotate') : ''}${r.ghost ? ic('ghost') : ''}</small>
    </div>
  `).join('');
  $('reward-amt').textContent = reward.coins;
  $('reward-amt2').textContent = reward.coins * 2;
  $('reward-claim').classList.add('btn-shine');
  const claim = (multiplier = 1) => {
    Sound.unlockAll(); vibrate([20, 30, 20]);
    const finalReward = {
      coins: reward.coins * multiplier,
      hammer: (reward.hammer || 0) * multiplier,
      swapper: (reward.swapper || 0) * multiplier,
      ghost: (reward.ghost || reward.compass || 0) * multiplier,
    };
    Save.claimDailyStreak(todayKey(), finalReward);
    flyCoins($('reward-claim'), $('home-coins'), multiplier > 1 ? 16 : 10);
    $('reward').classList.add('hidden');
    renderHome();
    renderPowerupDock();
    announce(checkAchievements(null));
    toast(`${ic('gift')}Claimed Day ${dayIx + 1} Streak Reward!`);
  };
  $('reward-claim').onclick = () => { Sound.unlock(); claim(1); };
  const dbl = $('reward-double');
  dbl.classList.toggle('hidden', !Ads.rewardedAvailable());
  dbl.onclick = async () => {
    Sound.unlock(); Sound.tap();
    dbl.disabled = true;
    const ok = await Ads.rewarded();
    dbl.disabled = false;
    if (ok) claim(2); else toast('Ad not completed. You can still claim the normal reward.');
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
  $('set-fx')?.classList.toggle('on', fxMode() === 'full');
}
// Background effects: 'full' or 'lite' (fewer particles, no grid/pillars). Defaults to lite on weak phones.
function fxMode() {
  const s = Save.get();
  if (s.fx === 'full' || s.fx === 'lite') return s.fx;
  const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
  return weak ? 'lite' : 'full';
}
function applyFx() { document.body.classList.toggle('fx-lite', fxMode() === 'lite'); }
applyFx();
$('set-fx')?.addEventListener('click', () => { const s = Save.get(); s.fx = fxMode() === 'full' ? 'lite' : 'full'; Save.commit(); Sound.tap(); applyFx(); renderSettings(); });
// Hidden tester mode: 7 taps on the Settings title within 3 seconds.
let testerTaps = 0, testerTapAt = 0;
function unlockEverythingForTesting() {
  Save.devUnlockAll({ themes: THEMES.map(t => t.id), trails: TRAILS.map(t => t.id), total: TOTAL_LEVELS });
  renderCoins(); renderHome(); renderPowerupDock();
  toast(`${ic('unlock')} Tester mode: 10,000 coins, all themes, trails, power-ups and levels unlocked`, true);
  Sound.unlockAll(); Haptics.win();
}
document.querySelector('#settings h2')?.addEventListener('click', () => {
  const now = Date.now();
  testerTaps = now - testerTapAt < 3000 ? testerTaps + 1 : 1;
  testerTapAt = now;
  if (testerTaps >= 7) { testerTaps = 0; unlockEverythingForTesting(); closeOverlay('settings'); }
});
function openSettings() {
  Sound.unlock(); Sound.tap();
  renderSettings();
  const reset = $('set-reset');
  reset.textContent = 'Reset progress'; reset.dataset.arm = '';
  const fromLevels = document.getElementById('screen-levels')?.classList.contains('active');
  const inGame = document.getElementById('screen-game')?.classList.contains('active');
  document.body.classList.toggle('from-levels', !!fromLevels);
  document.body.classList.toggle('in-level-session', !!inGame);
  openOverlay('settings');
}
document.querySelectorAll('[data-settings]').forEach(b => b.addEventListener('click', openSettings));
$('set-close').addEventListener('click', () => {
  Sound.tap();
  document.body.classList.remove('from-levels');
  document.body.classList.remove('in-level-session');
  closeOverlay('settings');
});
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
    const fl = levelFlavour(lvl);
    el.innerHTML = `<span>${lvl > unlocked ? ic('lock', 'lock') : lvl}</span><span class="s">${starRow(stars)}</span>${fl && lvl <= unlocked ? `<i class="lvl-fl" title="${fl.name}">${ic(fl.icon)}</i>` : ''}`;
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
    playChapterWaveTransition(viewChapter, () => renderLevels());
  }
});
$('chapter-next').addEventListener('click', () => {
  if (viewChapter < CHAPTERS.length - 1) {
    viewChapter++;
    Sound.tap();
    playChapterWaveTransition(viewChapter, () => renderLevels());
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
      const pts = 10 * Math.min(MAX_COMBO_MULT, Math.max(1, game.combo)) + (r.key ? 50 : 0) + (r.bossCore ? 200 : 0);
      game.score += pts;
      board.float(r.idx, r.bossCore ? `CORE +${pts}` : r.key ? `KEY +${pts}` : `+${pts}`, r.free ? '#a8ff6b' : (game.combo >= 3 ? '#ffd166' : '#ffffff'));
      Sound.fly(game.combo);
      if (r.free) Sound.link();
      if (r.bomb) Haptics.boom(); else Haptics.clear({ combo: game.combo, isKey: !!r.key, isFree: !!r.free });
      if (game.combo >= 2 && !r.free) showCombo(game.combo);
      if (!r.free) spendMove();
      renderScore();

      if (game.totalArrows > 0) {
        const cleared = game.totalArrows - r.remaining;
        const ratio = cleared / game.totalArrows;
        if (ratio >= 0.33 && (game.hudStarsEarned || 0) < 1) {
          earnStar(1);
        }
        if (ratio >= 0.66 && (game.hudStarsEarned || 0) < 2) {
          earnStar(2);
        }
      }

      if (r.remaining === 0 && !game.over) {
        const id = game.id;
        board.locked = true;
        if (game.mistakes === 0 && (game.hudStarsEarned || 0) < 3) {
          earnStar(3);
          setTimeout(() => { if (game.id === id && !game.over) win(); }, 750);
        } else {
          setTimeout(() => { if (game.id === id && !game.over) win(); }, 350);
        }
      }
    } else if (r.type === 'ice') {
      Sound.ice();
      spendMove();
    } else if (r.type === 'blocked') {
      if (!coachForgives()) {
        game.mistakes++;
        if (game.mistakes > 2 && (game.hudStarsEarned || 0) >= 2) {
          game.hudStarsEarned = 1;
          renderHudStars(true);
        }
      }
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
    } else if (r.type === 'hammerKey') {
      Sound.locked();
      toast(`${ic('lock')} The Golden Key is indestructible! Clear its blockers to free it.`);
    } else if (r.type === 'unlock') {
      Sound.unlockAll();
      toast(`${ic('unlock')}${r.count} arrow${r.count === 1 ? '' : 's'} unlocked!`);
    } else if (r.type === 'reveal') {
      Sound.reveal();
    }
    coachEvent(r);
  },
  onPowerupUsed(type, idx) {
    if (type === 'hammer' || type === 'swapper' || type === 'ghost') {
      Save.usePowerup(type);
      game.powerupsUsedThisLevel = (game.powerupsUsedThisLevel || 0) + 1;
      renderPowerupDock();
      Sound.buy();
      Haptics.clear({ combo: 3 });
      toast(`${type === 'hammer' ? `${ic('hammer')} Shattered` : type === 'swapper' ? `${ic('rotate')} Rotated` : `${ic('ghost')} Phased`}!`);
      // a hammered bonus arrow still refunds its taps; hammering the last arrow wins the level
      if (type === 'hammer' && board.hammeredBonus) { game.moves += board.hammeredBonus; board.hammeredBonus = 0; renderMoves(); }
      if (type === 'hammer' && board.remaining() === 0 && !game.over) { const id = game.id; board.locked = true; setTimeout(() => { if (game.id === id && !game.over) win(); }, 450); }
    }
  },
});

function renderPowerupDock() {
  const pu = Save.powerups();
  ['hammer', 'swapper', 'ghost'].forEach(t => {
    const isUnlocked = Save.isPowerupUnlocked(t);
    const countEl = $(`pu-count-${t}`);
    const btn = $(`pu-${t}`);
    if (countEl) {
      if (!isUnlocked) {
        countEl.innerHTML = ic('lock');
        countEl.className = 'pu-badge locked';
      } else {
        const c = pu[t] || 0;
        countEl.textContent = c > 0 ? c : '+';
        countEl.className = 'pu-badge' + (c === 0 ? ' empty' : '');
      }
    }
    if (btn) {
      btn.classList.toggle('locked', !isUnlocked);
      btn.classList.toggle('active', board.powerupMode === t);
    }
  });
}

function handlePowerupClick(type) {
  Sound.tap();
  if (!Save.isPowerupUnlocked(type)) {
    Sound.locked();
    toast(`${ic('lock')} ${type.charAt(0).toUpperCase() + type.slice(1)} is locked! Earn stars to open the Star Vault.`);
    openStarVault();
    return;
  }
  const pu = Save.powerups();
  if ((pu[type] || 0) <= 0) {
    openPowerupBuyModal(type);
    return;
  }
  if (!guideSeen('pu_' + type)) showPowerupGuide(type);   // first use: show the banner once, keep going
  board.setPowerupMode(type);
  renderPowerupDock();
  if (board.powerupMode) {
    toast(`Tap any ${type === 'hammer' ? 'obstacle or arrow to shatter it' : type === 'ghost' ? 'blocked arrow to phase through obstacles and fly free' : 'arrow to rotate it 90°'}!`);
  }
}
$('pu-hammer')?.addEventListener('click', () => handlePowerupClick('hammer'));
$('pu-swapper')?.addEventListener('click', () => handlePowerupClick('swapper'));
$('pu-ghost')?.addEventListener('click', () => handlePowerupClick('ghost'));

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

function renderHudStars(animate = false) {
  const n = game.hudStarsEarned || 0;
  $('hud-stars')?.querySelectorAll('span').forEach((s, i) => {
    const wasOn = s.classList.contains('on');
    s.classList.toggle('on', i < n);
    s.classList.remove('lost');
    if (animate && wasOn && i >= n) { void s.offsetWidth; s.classList.add('lost'); }
  });
}

function earnStar(starNum) {
  if ((game.hudStarsEarned || 0) >= starNum) return;
  game.hudStarsEarned = starNum;
  const spans = $('hud-stars')?.querySelectorAll('span');
  if (spans && spans[starNum - 1]) {
    const starEl = spans[starNum - 1];
    starEl.classList.remove('on');
    void starEl.offsetWidth;
    starEl.classList.add('on');
    sparks(starEl, 10);
    Sound.star(starNum - 1);
    Haptics.clear({ combo: starNum });
  }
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

// ---------- first-time guides (small coach-style banner with a "Got it" button, shown once) ----------
// Keyed by mechanic or power-up. Seen flags live in the save (seenObstacles). The
// board stays playable while the banner is up; the tutorial coach waits for "Got it".
const GUIDES = {
  bonus:  { kind: 'New arrow', icon: 'target', title: 'Bonus Arrow',
            desc: 'A 1 or 2 badge refunds that many taps when the arrow flies. The budget already counts on it, so fire it before you run out.',
            tip: 'From here on the tap budget is strict: exactly a perfect run, bonus refunds included.' },
  ice:    { kind: 'New arrow', icon: 'snow', title: 'Frozen Arrow',
            desc: 'Icy arrows need two taps: the first cracks the ice, the second fires the arrow.',
            tip: 'Cracking ice costs a tap but is never a mistake. The budget already counts it.' },
  stone:  { kind: 'New obstacle', icon: 'rock', title: 'Stone',
            desc: 'Stones never move. An arrow pointing at a stone is stuck for good.',
            tip: 'Clear around stones, or break one with the Hammer power-up.' },
  boss:   { kind: 'Boss level', icon: 'crown', title: 'Boss Core',
            desc: 'The crowned arrow is the boss core. It only flies once every other arrow is gone.',
            tip: 'Beating a boss for the first time pays 100 coins and one charge of each power-up.' },
  lock:   { kind: 'New arrow', icon: 'key', title: 'Key & Locks',
            desc: 'Locked arrows cannot be tapped. Fire the golden key and every lock on the board opens.',
            tip: 'The key starts boxed in. Dig it out first, then the locks are free taps.' },
  spin:   { kind: 'New arrow', icon: 'rotate', title: 'Spinner',
            desc: 'A spinner that is blocked turns a quarter turn clockwise instead of bouncing.',
            tip: 'A turn costs a tap but not a star. Spin only when it opens a path.' },
  bomb:   { kind: 'New arrow', icon: 'bomb', title: 'Bomb Arrow',
            desc: 'When a bomb arrow flies it blasts the 3x3 around it: plain arrows are cleared, ice shatters, hidden arrows show, locks pop open, stones break.',
            tip: 'Keys, cores and portals shrug it off. Arrows cleared by a blast cost no taps.' },
  fog:    { kind: 'New arrow', icon: 'cloud', title: 'Hidden Arrow',
            desc: 'Some arrows are hidden. Fire an arrow next to one to reveal which way it points.',
            tip: 'Tapping a hidden arrow blind is a gamble. Reveal first.' },
  portal: { kind: 'New obstacle', icon: 'portal', title: 'Warp Portals',
            desc: 'An arrow that flies into a portal comes out of its twin and keeps going the same way.',
            tip: 'Trace the whole path through the portal before you tap.' },
  pu_hammer:  { kind: 'New power-up', icon: 'hammer', title: 'Hammer',
            desc: 'Tap the Hammer, then tap any tile to shatter it: a stone, a locked arrow, anything in the way.',
            tip: 'Charges come from the Star Vault, boss wins and the shop. One power-up per level.' },
  pu_swapper: { kind: 'New power-up', icon: 'rotate', title: 'Rotate',
            desc: 'Tap Rotate, then tap an arrow to turn it a quarter turn clockwise without spending a tap.',
            tip: 'Turn an arrow towards an open edge to free it.' },
  pu_ghost:   { kind: 'New power-up', icon: 'ghost', title: 'Ghost',
            desc: 'Tap Ghost, then tap a blocked arrow. It phases through everything in its way and flies off.',
            tip: 'Best saved for the arrow that is boxed in deepest.' },
};

const guideState = { key: null, onDone: null, hideTimer: null };

function guideSeen(key) {
  const s = Save.get();
  return !!(s.seenObstacles && s.seenObstacles[key]);
}
function markGuideSeen(key) {
  const s = Save.get();
  if (!s.seenObstacles) s.seenObstacles = {};
  s.seenObstacles[key] = true;
  Save.commit();
}

// Show the guide for `key` once. onDone runs after "Got it" (or at once if it
// was already seen or the guide markup is missing).
function showGuide(key, onDone) {
  const info = GUIDES[key];
  const el = $('guide');
  if (!info || !el || guideSeen(key)) { if (onDone) onDone(); return; }
  if (guideState.key) {               // one at a time: queue behind the open one
    const prev = guideState.onDone;
    guideState.onDone = () => { if (prev) prev(); showGuide(key, onDone); };
    return;
  }
  guideState.key = key;
  guideState.onDone = onDone || null;
  $('guide-icon').innerHTML = ic(info.icon);
  $('guide-title').textContent = info.title;
  $('guide-desc').textContent = info.desc;
  clearTimeout(guideState.hideTimer);   // a queued guide must not be hidden by the previous one's close
  // sit where the coach sits (top of the board) while playing; default top elsewhere (home, Star Vault)
  const wrap = document.querySelector('#screen-game.active .board-wrap');
  el.style.top = wrap ? Math.round(wrap.getBoundingClientRect().top + 2) + 'px' : '';
  el.classList.remove('hidden', 'closing', 'show');
  void el.offsetWidth;                // restart the slide-in
  el.classList.add('show');
  Sound.unlock && Sound.unlock();
}

function closeGuide() {
  const el = $('guide');
  if (!el || el.classList.contains('hidden') || !guideState.key) return;
  markGuideSeen(guideState.key);
  const done = guideState.onDone;
  guideState.key = null;
  guideState.onDone = null;
  el.classList.add('closing');
  el.classList.remove('show');
  guideState.hideTimer = setTimeout(() => { el.classList.add('hidden'); el.classList.remove('closing'); }, 250);
  if (done) done();
}

$('guide-got-it')?.addEventListener('click', () => { Sound.tap(); closeGuide(); });

// Which mechanics in this level the player has not met yet, in teaching order.
function newMechanicsIn(data) {
  const has = f => data.grid.some(c => c && f(c));
  const present = {
    bonus: has(c => c.bonus || c.link),
    ice: data.iceCount > 0 || has(c => c.ice),
    stone: has(c => c.kind === 2),
    boss: !!data.boss && has(c => c.bossCore),
    lock: has(c => c.key || c.lock),
    spin: has(c => c.spin),
    bomb: has(c => c.bomb),
    fog: has(c => c.fog),
    portal: has(c => c.kind === 3),
  };
  return ['bonus', 'ice', 'stone', 'boss', 'lock', 'spin', 'bomb', 'fog', 'portal'].filter(k => present[k] && !guideSeen(k));
}

// At level start: new-mechanic guides first (one after another), then the
// chapter card, then the tutorial coach.
function runLevelIntros(data, ch) {
  const id = game.id;
  const keys = newMechanicsIn(data);
  const next = () => {
    if (game.id !== id) return;              // the level was restarted or left
    const k = keys.shift();
    if (k) { showGuide(k, next); return; }
    const needsIntro = !game.daily && ch.mech && !Save.seenIntro(data.chapter);
    if (needsIntro) showIntro(data.chapter, ch);
    else startCoach();
  };
  next();
}

// Power-up guide: shown once when a power-up is unlocked or first tapped.
function showPowerupGuide(type, onDone) {
  // Power-up guides are informational: shown once, marked as seen right away,
  // and the power-up works immediately (no need to tap "Got it" first).
  const key = `pu_${type}`;
  if (!guideSeen(key)) {
    showGuide(key);
    markGuideSeen(key);
    setTimeout(() => { if (guideState.key === key) closeGuide(); }, 7000);
  }
  if (onDone) onDone();
}

function beginLevel(data, meta) {
  game.id++;
  game.level = meta.level;
  game.daily = meta.daily || null;
  game.data = data;
  game.totalArrows = data.arrows || 0;
  game.hudStarsEarned = 0;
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
  $('game-chapter-label').textContent = `${meta.subtitle}${data.flavour ? ' · ' + data.flavour.name : ''}${data.shape ? ' · ' + data.shape.name : ''} · ${data.w}×${data.h}`;
  applyChapterAtmosphere($('screen-game'), data.chapter, theme);
  $('overlay').classList.add('hidden');
  $('boss-victory')?.classList.add('hidden');
  $('intro').classList.add('hidden');
  if ($('guide')) { $('guide').classList.add('hidden'); $('guide').classList.remove('show'); guideState.key = null; guideState.onDone = null; }
  $('confirm').classList.add('hidden');
  $('leave-confirm').classList.add('hidden');
  $('choice').classList.add('hidden');
  $('combo').classList.remove('show', 'big');
  $('toast').classList.remove('show');
  updateOverlayState();

  // Boss Alert HUD & Crimson Arena Theme
  const bossBanner = $('boss-hud-banner');
  if (bossBanner) {
    if (data.boss) {
      $('screen-game')?.classList.add('boss-arena');
      $('boss-hud-name').textContent = data.bossTitle || 'Guardian Core';
      bossBanner.classList.remove('hidden');
      Sound.milestone();
      Haptics.clear({ combo: 5 });
    } else {
      $('screen-game')?.classList.remove('boss-arena');
      bossBanner.classList.add('hidden');
    }
  }

  // Cosmetics & Powerup dock (reset per-level usage limit)
  game.powerupsUsedThisLevel = 0;
  $('screen-game')?.classList.remove('level-cleared');
  $('powerup-dock')?.classList.remove('hidden');
  board.setCustomCosmetics(Save.trailState().active, Save.vfxState().active);
  renderPowerupDock();

  renderMoves(); renderHudStars(false); renderHints(); renderScore(); renderCoins();
  show('game');
  board.load(data, paletteFor(ch));
  board.start();
  Music.start(moodFor(data.chapter));
  // level title banner
  $('banner-title').textContent = meta.title;
  $('banner-sub').textContent = game.daily ? meta.subtitle : (data.flavour ? data.flavour.name : ch.name);
  const banner = $('level-banner');
  banner.classList.remove('show'); void banner.offsetWidth; banner.classList.add('show');
  runLevelIntros(data, ch);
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
    steps.push({ msg: 'Clear arrows quickly one after another to build a combo.', cell: longestFree, until: () => game.combo >= 1 });
    steps.push({ msg: 'Combo! Keep the rhythm going.', hideAfter: 2000 });
  } else if (level === 5) {
    const bonusCell = () => {
      for (let i = 0; i < board.grid.length; i++) {
        if (board.grid[i] && (board.grid[i].bonus > 0 || board.grid[i].link > 0)) return i;
      }
      return longestFree();
    };
    steps.push({ msg: 'Taps are strict now: the budget counts the bonus refund, so you need it.', hl: 'moves-pill', until: () => true });
    steps.push({
      msg: 'This bonus arrow refunds taps. Fire it before you run dry!',
      cell: bonusCell,
      until: r => r.type === 'fly' && r.bonusTaps > 0,
      skipIf: () => !board.grid.some(c => c && (c.bonus > 0 || c.link > 0)),
    });
    steps.push({ msg: 'Stuck? A hint shows a safe arrow. 3 are free, extras cost coins.', hl: 'btn-hint', until: () => true });
  } else if (level === 6) {
    const frozenCell = () => {
      for (let i = 0; i < board.grid.length; i++) {
        if (board.grid[i] && board.grid[i].ice) return i;
      }
      return longestFree();
    };
    steps.push({ msg: 'Frozen arrow! Tap once to crack the ice.', cell: frozenCell, until: r => r.type === 'ice' || r.type === 'fly' });
    steps.push({ msg: 'Cracked! Tap it again when its path is clear.', hideAfter: 2200 });
  } else if (level === 8) {
    steps.push({ msg: 'A stone never moves. Clear around it!', hideAfter: 2600 });
  }
  return steps;
}

function startCoach() {
  clearTimeout(coach.timer);
  coach.steps = (!game.daily && game.level <= 8 && Save.starsFor(game.level) === 0) ? buildTutorial(game.level) : [];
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
  if (game.mistakes === 0 && (game.hudStarsEarned || 0) < 3) {
    earnStar(3);
  }
  $('powerup-dock')?.classList.add('hidden');
  $('screen-game')?.classList.add('level-cleared');
  const s = Save.get();
  const stars = starsEarned();
  const elapsed = Date.now() - game.startedAt;
  const rewards = [];
  let coins = 0, newBest, best, isLast = false;

  if (game.data && game.data.boss) {
    const isFirstClear = Save.starsFor(game.level) === 0;
    Save.recordWin(game.level, stars, game.score);
    s.winStreak++;
    s.bestWinStreak = Math.max(s.bestWinStreak, s.winStreak);
    if (isFirstClear) {
      s.coins += 100;
      Save.addPowerup('hammer', 1);
      Save.addPowerup('swapper', 1);
      Save.addPowerup('ghost', 1);
    } else {
      s.coins += 50;
    }
    s.stats.levels++;
    if (stars === 3) s.stats.perfect++;
    s.stats.playMs += elapsed;
    s.stats.maxCombo = Math.max(s.stats.maxCombo, game.maxCombo);
    Save.commit();
    renderCoins();
    renderPowerupDock();
    Music.duck(3.0);
    Sound.unlockAll();
    board.confetti();
    Haptics.win();
    $('boss-vic-title').textContent = isFirstClear ? 'BOSS DEFEATED!' : 'BOSS CLEARED AGAIN!';
    $('boss-vic-name').textContent = `${game.data.bossTitle || 'Sector Guardian'} Shattered!`;

    const rewardsGrid = $('boss-victory')?.querySelector('.boss-rewards-grid');
    if (rewardsGrid) {
      if (isFirstClear) {
        rewardsGrid.innerHTML = `
          <div class="boss-reward-pill"><svg class="ic"><use href="#i-coin"/></svg> +100 Coins</div>
          <div class="boss-reward-pill">${ic('hammer')} +1 Hammer</div>
          <div class="boss-reward-pill">${ic('rotate')} +1 Rotate</div>
          <div class="boss-reward-pill">${ic('ghost')} +1 Ghost</div>
        `;
      } else {
        rewardsGrid.innerHTML = `
          <div class="boss-reward-pill" style="grid-column: span 2;"><svg class="ic"><use href="#i-coin"/></svg> +50 Coins (Replay Reward)</div>
          <div class="boss-replay-note" style="grid-column: span 2; font-size: 11px; color: rgba(255,255,255,0.7); margin-top: 4px;">Power-ups already claimed on first victory</div>
        `;
      }
    }

    $('boss-victory').classList.remove('hidden');
    updateOverlayState();
    $('boss-vic-claim').onclick = () => {
      Sound.tap();
      $('boss-victory').classList.add('hidden');
      updateOverlayState();
      const next = game.level + 1;
      const curChap = chapterOf(game.level);
      const nextChap = chapterOf(next);
      if (nextChap !== curChap) {
        playChapterWaveTransition(nextChap, () => startLevel(next));
      } else {
        startLevel(next);
      }
    };
    return;
  }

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
    // Milestone chest: every 5th level (that is not a boss) pays out once, with a power-up charge
    if (firstTime && game.level % 5 === 0 && !(game.data && game.data.boss)) {
      coins += 60; rewards.push({ label: 'Milestone chest', val: 60 });
      const pu = ['hammer', 'swapper', 'ghost'][Math.floor(game.level / 5) % 3];
      Save.addPowerup(pu, 1);
      rewards.push({ label: `Chest: ${pu === 'swapper' ? 'Rotate' : pu.charAt(0).toUpperCase() + pu.slice(1)} charge`, val: '1' });
    }
    if (game.data && game.data.flavour && firstTime) { coins += 10; rewards.push({ label: `${game.data.flavour.name} cleared`, val: 10 }); }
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
    primary.onclick = () => { Sound.tap(); $('overlay').classList.add('hidden'); updateOverlayState(); show('home'); };
    secondary.textContent = 'Play again';
    secondary.onclick = () => { Sound.tap(); $('overlay').classList.add('hidden'); updateOverlayState(); startDaily(); };
    share.classList.remove('hidden');
    share.innerHTML = `${ic('share')} Share result`;
    share.onclick = () => shareDaily(stars);
  } else {
    primary.textContent = last ? 'Levels' : 'Next';
    // Interstitial only on Next, every few wins, with a time gap, never in the tutorial (see ads.js).
    const wantAd = !last && Ads.shouldInterstitial(game.level);
    primary.onclick = async () => {
      Sound.tap();
      $('overlay').classList.add('hidden');
      updateOverlayState();
      if (last) { viewChapter = chapterOf(game.level); renderLevels(); show('levels'); return; }
      const next = game.level + 1;
      const curChap = chapterOf(game.level);
      const nextChap = chapterOf(next);
      if (wantAd) { primary.disabled = true; try { await Ads.interstitial(); } finally { primary.disabled = false; } }
      if (nextChap !== curChap) {
        playChapterWaveTransition(nextChap, () => startLevel(next));
      } else {
        startLevel(next);
      }
    };
    secondary.textContent = stars < 3 ? 'Replay for 3 stars' : 'Levels';
    secondary.onclick = () => { Sound.tap(); $('overlay').classList.add('hidden'); updateOverlayState(); if (stars < 3) startLevel(game.level); else { viewChapter = chapterOf(game.level); renderLevels(); show('levels'); } };
    share.classList.add('hidden');
  }
  const starEls = $('overlay-stars').querySelectorAll('span');
  starEls.forEach(x => x.classList.remove('on'));
  const coinEl = $('overlay-coins');
  coinEl.classList.remove('hidden');
  $('overlay-coin-num').textContent = '0';
  $('overlay').classList.remove('hidden');
  updateOverlayState();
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
  $('powerup-dock')?.classList.add('hidden');
  $('screen-game')?.classList.add('level-cleared');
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
    $('screen-game')?.classList.remove('level-cleared');
    $('powerup-dock')?.classList.remove('hidden');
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
        if (!$('themes').classList.contains('hidden')) {
          closeOverlay('themes');
          return;
        }
        if (!$('trophies').classList.contains('hidden')) {
          closeOverlay('trophies');
          return;
        }
        if (!$('guide').classList.contains('hidden')) {
          closeGuide();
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
window.__arrow = { startLevel, startDaily, generateLevel, generateDaily, Save, board, game, Sound, Music, Ads, Network, Haptics, showReward, openTrophies, openThemes, applyTheme, THEMES, ACH, dev: { unlockAll: unlockEverythingForTesting } };
