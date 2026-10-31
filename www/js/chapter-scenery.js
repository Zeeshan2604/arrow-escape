/**
 * ChapterScenery - layered, animated backdrops for chapters 3 to 10, built the
 * same way as MeadowScenery and OceanScenery and mounted into the same
 * .ocean-layer-* containers (far / mid / foreground). Every chapter tells its
 * own story in its own palette (chapters.js):
 *
 *  2 Frost   aurora ribbons, ice peaks, falling snowflakes, dripping icicles, snow-capped pines
 *  3 Canyon  desert sun and heat haze, layered mesas, a circling hawk, rolling tumbleweed, saguaro, rocks
 *  4 Candy   striped hills, cotton-candy clouds, falling sweets, frosting drips, lollipop trees, gumdrops
 *  5 Jungle  light shafts through the canopy, fireflies, falling leaves, a bird, hanging vines, monstera, ferns
 *  6 Lava    a volcano with a glowing crater, rising embers and smoke, a bubbling lava pool, basalt columns
 *  7 Night   crescent moon, twinkling stars, a shooting star, bats, fog, pines, a swinging lantern, glowing mushrooms
 *  8 Neon    a scrolling grid floor, a skyline with blinking windows, data streaks, drones, neon signs, live circuits
 *  9 Galaxy  starfield, drifting nebulae, a spiral galaxy, a ringed planet, comets, asteroids, a planet horizon
 *
 * Small motions are SMIL inside inline SVG (rot / breathe / spin / twinkle),
 * crossing and rising/falling motion is CSS (.swim, .bubble, .fall). All of it
 * stops under "reduce motion".
 */

import { rot, breathe, REDUCED } from './scenery-assets.js';

// ---------- shared helpers ----------
let uidN = 0;
const uid = (p) => `${p}${++uidN}`;
const EASE = 'calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"';
const spin = (cx, cy, dur, dir = 1) => REDUCED ? '' : `<animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="${360 * dir} ${cx} ${cy}" dur="${dur}s" repeatCount="indefinite"/>`;
const twinkle = (dur, begin = 0, lo = 0.2, hi = 1) => REDUCED ? '' : `<animate attributeName="opacity" values="${lo};${hi};${lo}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite" ${EASE}/>`;
const drop = (dist, dur, begin = 0) => REDUCED ? '' : `<animateTransform attributeName="transform" type="translate" values="0 0;0 ${dist}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.1;.8;1" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/>`;
const dash = (len, dur, begin = 0) => REDUCED ? '' : `<animate attributeName="stroke-dashoffset" from="${len}" to="0" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/>`;

const svg = (vb, body, style = '', extra = '') => `<svg viewBox="${vb}" ${extra} style="display:block;width:100%;height:100%;${style}">${body}</svg>`;
const item = (style, inner, cls = '') => `<div class="sc-item ${cls}" style="${style}">${inner}</div>`;
// something crossing the screen on a track (CSS .swim), bobbing on the way
function track({ inner, w, h, top, duration, delay = 0, direction = 'ltr', cls = '', opacity = 1, bob = true }) {
  const flip = direction === 'rtl' ? 'transform:scaleX(-1);' : '';
  return `<div class="swim ${direction} ${cls}" style="top:${top};opacity:${opacity};width:${w}px;height:${h}px;animation-duration:${duration}s;animation-delay:-${delay}s;">
    <span class="swim-bob" style="${bob ? '' : 'animation:none;'}animation-delay:-${(delay % 3).toFixed(1)}s;"><span class="swim-img" style="display:block;${flip}">${inner}</span></span></div>`;
}
const rise = ({ left, w, h, duration, delay = 0, inner, cls = '' }) => `<span class="bubble ${cls}" style="left:${left};width:${w}px;height:${h}px;animation-duration:${duration}s;animation-delay:-${delay}s;">${inner}</span>`;
const fall = ({ left, w, h, duration, delay = 0, inner, cls = '' }) => `<span class="fall ${cls}" style="left:${left};width:${w}px;height:${h}px;animation-duration:${duration}s;animation-delay:-${delay}s;">${inner}</span>`;
const lights = (n, colors, size = 3) => `<div class="md-lights">${Array.from({ length: n }, (_, i) => {
  const c = colors[i % colors.length];
  const s = size + (i % 3) * 1.4;
  return `<span class="md-light" style="left:${4 + (i * 9.7) % 92}%;top:${8 + (i * 13) % 70}%;width:${s}px;height:${s}px;--dur:${6 + (i % 4) * 1.5}s;--delay:${-(i * 0.9)}s;background:${c};box-shadow:0 0 ${s * 3}px ${c};"></span>`;
}).join('')}</div>`;
// a tuft of blades fanning from the bottom centre of a (w x h) box, swaying in three groups
function tuft(w, h, n, c1, c2) {
  const groups = ['', '', ''];
  for (let i = 0; i < n; i++) {
    const x = (w / (n + 1)) * (i + 1), lean = (i - (n - 1) / 2) * (w / n) * 0.9;
    const tall = h * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7 + 0.4)));
    groups[i % 3] += `<path d="M${x.toFixed(1)},${h} Q${(x + lean * 0.3).toFixed(1)},${(h - tall * 0.6).toFixed(1)} ${(x + lean).toFixed(1)},${(h - tall).toFixed(1)}" stroke="${i % 2 ? c1 : c2}" stroke-width="${(2.2 + (i % 3) * 0.6).toFixed(1)}" stroke-linecap="round" fill="none"/>`;
  }
  return groups.map((g, k) => `<g>${rot(2.5 + k * 0.6, w / 2, h, 2.6 + k * 0.5, -k * 0.9)}${g}</g>`).join('');
}
function makeScenery(name, parts) {
  return {
    mount(rootEl) {
      if (!rootEl) return;
      const far = rootEl.querySelector('.ocean-layer-far'), mid = rootEl.querySelector('.ocean-layer-mid'), fg = rootEl.querySelector('.ocean-layer-foreground');
      if (far) far.innerHTML = parts.far ? parts.far() : '';
      if (mid) mid.innerHTML = parts.mid ? `<div class="ocean-layer">${parts.mid()}</div>` : '';
      if (fg) fg.innerHTML = parts.fg ? parts.fg() : '';
      rootEl.classList.add(`${name}-scenery-active`, 'sc-active');
    },
    unmount(rootEl) {
      if (!rootEl || !rootEl.classList.contains(`${name}-scenery-active`)) return;
      ['.ocean-layer-far', '.ocean-layer-mid', '.ocean-layer-foreground'].forEach(sel => { const l = rootEl.querySelector(sel); if (l) l.innerHTML = ''; });
      rootEl.classList.remove(`${name}-scenery-active`, 'sc-active');
    },
  };
}

// ---------- 2: Frost ----------
const snowflake = (c = '#e0f2fe') => svg('0 0 24 24', `<g stroke="${c}" stroke-width="1.4" stroke-linecap="round" fill="none">${spin(12, 12, 9)}
  <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1"/><path d="M12 5l-2 2M12 5l2 2M12 19l-2-2M12 19l2-2M5 12l2-2M5 12l2 2M19 12l-2-2M19 12l-2 2"/></g>`);
const Frost = makeScenery('frost', {
  far: () => `
    <div class="sc-aurora a1"></div><div class="sc-aurora a2"></div><div class="sc-aurora a3"></div>
    ${item('left:0;right:0;bottom:0;height:42%;', svg('0 0 480 200', `
      <polygon points="0,200 0,120 60,60 110,110 170,30 230,100 290,55 350,120 410,40 480,110 480,200" fill="#0f2a46"/>
      <polygon points="52,68 60,60 68,68" fill="#e0f2fe" opacity=".7"/><polygon points="160,42 170,30 180,42" fill="#e0f2fe" opacity=".7"/><polygon points="400,52 410,40 420,52" fill="#e0f2fe" opacity=".7"/>
      <polygon points="0,200 0,150 80,110 150,150 220,95 300,140 370,100 440,140 480,120 480,200" fill="#153655"/>
      <polygon points="212,104 220,95 228,104" fill="#e0f2fe" opacity=".55"/><polygon points="362,109 370,100 378,109" fill="#e0f2fe" opacity=".55"/>`, '', 'preserveAspectRatio="none"'))}`,
  mid: () => [['6%', 14, 11, 1], ['19%', 10, 14, 5], ['33%', 16, 10, 3], ['47%', 12, 13, 8], ['61%', 9, 15, 2], ['74%', 15, 11, 6], ['88%', 11, 13, 4], ['95%', 8, 16, 9]]
      .map(([left, s, dur, delay]) => fall({ left, w: s, h: s, duration: dur, delay, inner: snowflake(), cls: 'sc-snow' })).join('') +
    track({ w: 26, h: 26, top: '40%', duration: 40, delay: 9, direction: 'rtl', opacity: 0.8, inner: svg('0 0 26 26', `<g>${spin(13, 13, 14)}<polygon points="13,1 24,7 24,19 13,25 2,19 2,7" fill="#b9e6ff" opacity=".55"/><polygon points="13,1 24,7 13,13" fill="#fff" opacity=".35"/><polygon points="2,19 13,13 13,25" fill="#7cc3ff" opacity=".5"/></g>`) }),
  fg: () => `
    ${item('left:0;right:0;top:0;height:46px;', svg('0 0 400 46', `
      <defs><linearGradient id="${uid('ice')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0f2fe"/><stop offset="1" stop-color="#7cc3ff"/></linearGradient></defs>
      <polygon points="0,0 400,0 400,6 380,30 365,8 345,24 330,8 300,40 275,8 255,22 240,8 210,34 185,8 165,26 150,8 120,42 95,8 78,20 62,8 34,30 18,8 0,6" fill="url(#ice${uidN})" opacity=".92"/>
      <circle cx="300" cy="40" r="2.2" fill="#cfefff">${drop(70, 2.6, 0)}</circle><circle cx="120" cy="42" r="2" fill="#cfefff">${drop(70, 3.1, 1.2)}</circle><circle cx="380" cy="30" r="1.8" fill="#cfefff">${drop(70, 2.9, 2)}</circle>`, '', 'preserveAspectRatio="none"'))}
    ${item('left:-6px;bottom:0;width:70px;height:120px;', svg('0 0 70 120', `<g>${rot(1.5, 35, 120, 5)}
      <rect x="31" y="100" width="8" height="20" fill="#0a1d33"/>
      <polygon points="35,10 62,58 8,58" fill="#0f2a46"/><polygon points="35,10 50,36 20,36" fill="#e0f2fe" opacity=".85"/>
      <polygon points="35,38 68,92 2,92" fill="#0f2a46"/><polygon points="35,38 54,70 16,70" fill="#e0f2fe" opacity=".75"/>
      <polygon points="35,66 70,118 0,118" fill="#0d2440"/><polygon points="35,66 56,100 14,100" fill="#e0f2fe" opacity=".6"/></g>`), 'sc-sway')}
    ${item('right:-4px;bottom:0;width:58px;height:96px;', svg('0 0 58 96', `<g>${rot(-1.5, 29, 96, 6)}
      <rect x="25" y="80" width="8" height="16" fill="#0a1d33"/>
      <polygon points="29,8 50,48 8,48" fill="#0f2a46"/><polygon points="29,8 41,30 17,30" fill="#e0f2fe" opacity=".85"/>
      <polygon points="29,34 56,76 2,76" fill="#0d2440"/><polygon points="29,34 45,58 13,58" fill="#e0f2fe" opacity=".65"/></g>`), 'sc-sway')}
    ${item('left:0;right:0;bottom:0;height:64px;', svg('0 0 480 64', `
      <path d="M0,40 Q70,18 150,34 Q240,50 330,26 Q410,10 480,30 L480,64 L0,64 Z" fill="#dbeeff"/>
      <path d="M0,50 Q90,32 180,46 Q280,60 370,40 Q430,30 480,42 L480,64 L0,64 Z" fill="#bfe0fb"/>
      <g fill="#fff">${[40, 120, 210, 300, 380, 450].map((x, i) => `<circle cx="${x}" cy="${36 + (i % 3) * 6}" r="1.6">${twinkle(1.8 + i * 0.3, -i * 0.5, 0.1)}</circle>`).join('')}</g>
      <g fill="#b9e6ff" opacity=".85"><polygon points="60,44 66,20 72,44"/><polygon points="68,46 76,28 84,46"/><polygon points="400,42 408,16 416,42"/><polygon points="392,44 398,30 404,44"/></g>`, '', 'preserveAspectRatio="none"'))}`,
});

// ---------- 3: Canyon ----------
const Canyon = makeScenery('canyon', {
  far: () => `
    <div class="sc-sun" style="background:radial-gradient(circle, rgba(255,179,107,.55) 0%, rgba(255,127,63,.25) 30%, rgba(255,127,63,0) 65%);"></div>
    <div class="sc-heat"></div>
    ${item('left:0;right:0;bottom:0;height:46%;', svg('0 0 480 200', `
      <path d="M0,200 L0,110 L40,110 L52,70 L120,70 L132,110 L190,110 L200,86 L250,86 L262,110 L320,110 L330,60 L410,60 L420,110 L480,110 L480,200 Z" fill="#2a1018"/>
      <path d="M52,80 L120,80 M330,72 L410,72 M330,86 L410,86" stroke="#ff7f3f" stroke-opacity=".14" stroke-width="2"/>
      <path d="M0,200 L0,140 L70,140 L84,112 L150,112 L160,140 L240,140 L256,124 L300,124 L312,140 L380,140 L392,118 L450,118 L460,140 L480,140 L480,200 Z" fill="#3d1822"/>
      <path d="M84,122 L150,122 M256,132 L300,132 M392,128 L450,128" stroke="#ffb36b" stroke-opacity=".16" stroke-width="2"/>`, '', 'preserveAspectRatio="none"'))}`,
  mid: () =>
    track({ w: 38, h: 16, top: '11%', duration: 38, delay: 10, inner: svg('0 0 40 16', `<g>${rot(14, 20, 9, 1.4)}<path d="M0 10 Q10 1 20 8 L20 12 Q10 7 0 10 Z" fill="#2a1018" opacity=".8"/></g><g>${rot(-14, 20, 9, 1.4)}<path d="M20 8 Q30 1 40 10 Q30 7 20 12 Z" fill="#2a1018" opacity=".8"/></g><ellipse cx="20" cy="10" rx="3" ry="2" fill="#2a1018"/>`), opacity: 0.85 }) +
    track({ w: 34, h: 34, top: '80%', duration: 22, delay: 4, inner: svg('0 0 34 34', `<g>${spin(17, 17, 2.4)}<g fill="none" stroke="#c9803f" stroke-width="1.3" stroke-opacity=".9">
      <circle cx="17" cy="17" r="15"/><path d="M4 12 Q17 8 30 14 M5 22 Q17 28 29 20 M10 5 Q14 17 10 29 M24 5 Q20 17 24 29 M7 8 L27 26 M27 8 L7 26 M17 2 Q24 17 17 32 M2 17 Q17 10 32 17"/></g></g>`), bob: false }) +
    [[0, '30%', 18, 2], [1, '55%', 24, 7], [2, '66%', 20, 12], [3, '42%', 27, 4]].map(([i, top, dur, d]) => track({ w: 6, h: 6, top, duration: dur, delay: d, opacity: 0.35 + (i % 2) * 0.2, bob: false, inner: svg('0 0 6 6', `<circle cx="3" cy="3" r="2.5" fill="#ffb36b"/>`) })).join(''),
  fg: () => `
    ${item('left:10px;bottom:0;width:60px;height:124px;', svg('0 0 60 124', `<g>${rot(0.8, 30, 124, 6)}
      <path d="M22,124 L22,30 Q22,16 30,16 Q38,16 38,30 L38,124 Z" fill="#2f7a4a"/>
      <path d="M22,70 L10,70 Q4,70 4,62 L4,44 Q4,36 10,36 Q16,36 16,44 L16,58 L22,58 Z" fill="#2a6b42"/>
      <path d="M38,56 L50,56 Q56,56 56,48 L56,32 Q56,24 50,24 Q44,24 44,32 L44,44 L38,44 Z" fill="#2a6b42"/>
      <path d="M27,124 L27,24 M33,124 L33,24 M9,62 L9,44 M51,48 L51,32" stroke="#0b1f14" stroke-opacity=".35" stroke-width="1.2"/>
      <circle cx="30" cy="14" r="4" fill="#ffb36b"/><circle cx="30" cy="14" r="1.6" fill="#ffd166"/></g>`), 'sc-sway')}
    ${item('right:8px;bottom:0;width:86px;height:46px;', svg('0 0 86 46', `
      <ellipse cx="60" cy="40" rx="26" ry="6" fill="#120608" opacity=".6"/>
      <path d="M28,46 Q22,20 44,18 Q62,16 66,46 Z" fill="#5a2a1f"/><path d="M34,30 Q44,22 56,26" stroke="#ffb36b" stroke-opacity=".3" stroke-width="2" fill="none"/>
      <path d="M58,46 Q60,26 74,26 Q86,28 86,46 Z" fill="#7a3a2a"/><path d="M64,36 Q72,30 80,34" stroke="#ffb36b" stroke-opacity=".3" stroke-width="2" fill="none"/>
      <path d="M8,46 Q10,32 22,32 Q32,34 32,46 Z" fill="#4a2018"/>`))}
    ${item('left:34%;bottom:4px;width:70px;height:44px;', svg('0 0 70 44', tuft(70, 44, 8, '#d9a066', '#a86a3a')))}
    ${item('right:30%;bottom:4px;width:56px;height:36px;', svg('0 0 56 36', tuft(56, 36, 6, '#a86a3a', '#d9a066')))}
    ${item('left:0;right:0;bottom:0;height:40px;', svg('0 0 480 40', `
      <path d="M0,14 Q80,4 160,12 Q260,20 360,8 Q420,2 480,10 L480,40 L0,40 Z" fill="#3d1822"/>
      <path d="M0,24 Q100,14 200,22 Q300,30 400,18 L480,20 L480,40 L0,40 Z" fill="#210e14" opacity=".9"/>
      <path d="M30,30 L50,26 L58,34 M140,32 L160,28 L176,36 M300,30 L318,24 L330,32 M410,32 L426,28" stroke="#ff7f3f" stroke-opacity=".2" stroke-width="1.2" fill="none"/>`, '', 'preserveAspectRatio="none"'))}`,
});

// ---------- 4: Candy ----------
const sweet = (i) => {
  const cols = [['#ff8fd0', '#ff5aa5'], ['#ffd166', '#ff9f1c'], ['#9ff5c8', '#2bb673'], ['#c3b5ff', '#8f7bff']];
  const [a, b] = cols[i % 4];
  if (i % 3 === 0) return svg('0 0 30 18', `<g>${spin(15, 9, 5 + (i % 3))}<polygon points="0,2 8,9 0,16" fill="${b}"/><polygon points="30,2 22,9 30,16" fill="${b}"/><ellipse cx="15" cy="9" rx="9" ry="7" fill="${a}"/><path d="M9 6 Q15 4 21 6" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round" fill="none"/></g>`);
  if (i % 3 === 1) return svg('0 0 22 34', `<g>${rot(10, 11, 34, 2.2)}<rect x="10" y="18" width="2" height="16" fill="#fff" opacity=".8"/><circle cx="11" cy="10" r="9" fill="${a}"/><path d="M11 10 m-6 0 a6 6 0 1 1 6 6 a3.5 3.5 0 1 1 3.5 -3.5" stroke="${b}" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="8" cy="7" r="2" fill="#fff" opacity=".55"/></g>`);
  return svg('0 0 20 18', `<g>${spin(10, 9, 7)}<path d="M2 16 Q2 2 10 2 Q18 2 18 16 Z" fill="${a}"/><circle cx="7" cy="8" r="1.2" fill="#fff" opacity=".7"/><circle cx="12" cy="12" r="1.2" fill="#fff" opacity=".7"/><circle cx="13" cy="6" r="1.2" fill="#fff" opacity=".7"/></g>`);
};
const Candy = makeScenery('candy', {
  far: () => {
    const pid = uid('stripe');
    return `
    ${item('left:0;right:0;bottom:0;height:40%;', svg('0 0 480 180', `
      <defs><pattern id="${pid}" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)"><rect width="11" height="22" fill="#ff5aa5" opacity=".28"/></pattern></defs>
      <path d="M0,180 L0,120 Q120,40 240,110 Q360,180 480,90 L480,180 Z" fill="#44114f"/>
      <path d="M0,180 L0,120 Q120,40 240,110 Q360,180 480,90 L480,180 Z" fill="url(#${pid})"/>
      <path d="M0,180 L0,150 Q140,100 260,150 Q380,200 480,140 L480,180 Z" fill="#5a1a68"/>
      <path d="M0,180 L0,150 Q140,100 260,150 Q380,200 480,140 L480,180 Z" fill="url(#${pid})" opacity=".6"/>`, '', 'preserveAspectRatio="none"'))}
    <div class="sc-cloud c1" style="background:#ff8fd0;"></div><div class="sc-cloud c2" style="background:#ffd166;"></div><div class="sc-cloud c3" style="background:#c3b5ff;"></div>`;
  },
  mid: () => [['5%', 26, 12, 1], ['18%', 20, 15, 5], ['31%', 22, 11, 3], ['46%', 24, 14, 8], ['60%', 20, 13, 2], ['75%', 26, 12, 6], ['90%', 22, 15, 4]]
      .map(([left, s, dur, delay], i) => fall({ left, w: s, h: s * 1.2, duration: dur, delay, inner: sweet(i) })).join('') +
    [['12%', 16, 12, 2], ['40%', 12, 15, 6], ['68%', 18, 11, 4], ['86%', 14, 14, 8]].map(([left, s, dur, d]) => rise({ left, w: s, h: s, duration: dur, delay: d, inner: svg('0 0 20 20', `<circle cx="10" cy="10" r="9" fill="#ff8fd0" opacity=".25" stroke="#ffc2e6" stroke-opacity=".6"/><ellipse cx="7" cy="6" rx="2.4" ry="1.4" fill="#fff" opacity=".6" transform="rotate(-30 7 6)"/>`) })).join(''),
  fg: () => `
    ${item('left:0;right:0;top:0;height:48px;', svg('0 0 400 48', `
      <path d="M0,0 L400,0 L400,10 Q392,14 388,28 Q384,40 378,28 Q374,12 360,12 Q340,12 334,30 Q330,44 324,30 Q318,12 300,12 Q280,12 274,26 Q270,38 264,24 Q258,12 240,12 Q220,12 214,32 Q210,46 204,30 Q198,12 180,12 Q160,12 154,26 Q150,36 144,24 Q138,12 120,12 Q100,12 94,30 Q90,42 84,28 Q78,12 60,12 Q40,12 34,24 Q30,34 24,22 Q18,10 0,10 Z" fill="#ff8fd0"/>
      <path d="M0,0 L400,0 L400,6 L0,6 Z" fill="#ffc2e6" opacity=".7"/>
      <circle cx="214" cy="44" r="3" fill="#ff8fd0">${drop(60, 2.8, 0.4)}</circle><circle cx="94" cy="42" r="2.6" fill="#ff8fd0">${drop(60, 3.3, 1.6)}</circle>`, '', 'preserveAspectRatio="none"'))}
    ${item('left:10px;bottom:0;width:62px;height:120px;', svg('0 0 62 120', `<g>${rot(1.6, 31, 120, 4.5)}
      <rect x="28" y="54" width="6" height="66" rx="3" fill="#fff" opacity=".85"/>
      <circle cx="31" cy="30" r="28" fill="#ff5aa5"/><path d="M31 30 m-20 0 a20 20 0 1 1 20 20 a14 14 0 1 1 14 -14 a8 8 0 1 1 -8 -8" stroke="#ffc2e6" stroke-width="5" fill="none" stroke-linecap="round"/>
      <ellipse cx="20" cy="18" rx="7" ry="4" fill="#fff" opacity=".45" transform="rotate(-35 20 18)"/></g>`), 'sc-sway')}
    ${item('right:12px;bottom:0;width:50px;height:98px;', svg('0 0 50 98', `<g>${rot(-1.6, 25, 98, 5.2)}
      <rect x="22" y="44" width="6" height="54" rx="3" fill="#fff" opacity=".85"/>
      <circle cx="25" cy="24" r="22" fill="#ffd166"/><path d="M25 24 m-15 0 a15 15 0 1 1 15 15 a10 10 0 1 1 10 -10 a5 5 0 1 1 -5 -5" stroke="#ff9f1c" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <ellipse cx="16" cy="14" rx="6" ry="3.4" fill="#fff" opacity=".45" transform="rotate(-35 16 14)"/></g>`), 'sc-sway')}
    ${item('left:0;right:0;bottom:0;height:56px;', svg('0 0 480 56', `
      <path d="M0,30 Q120,14 240,28 Q360,42 480,24 L480,56 L0,56 Z" fill="#44114f"/>
      <path d="M0,42 Q120,30 240,40 Q360,50 480,36 L480,56 L0,56 Z" fill="#220828" opacity=".85"/>
      ${[[110, '#ff8fd0'], [150, '#ffd166'], [300, '#9ff5c8'], [340, '#c3b5ff'], [380, '#ff8fd0']].map(([x, c], i) => `<g transform="translate(${x} 34)"><g>${breathe(1.06, 1.06, 2.4 + i * 0.3, -i * 0.7)}<path d="M-14 12 Q-14 -14 0 -14 Q14 -14 14 12 Z" fill="${c}"/><circle cx="-5" cy="-2" r="1.4" fill="#fff" opacity=".8"/><circle cx="4" cy="4" r="1.4" fill="#fff" opacity=".8"/><circle cx="5" cy="-6" r="1.4" fill="#fff" opacity=".8"/></g></g>`).join('')}
      <g transform="translate(40 20) rotate(-25)"><rect x="-5" y="-26" width="10" height="46" rx="5" fill="#fff"/><path d="M-5 -14 L5 -20 M-5 -4 L5 -10 M-5 6 L5 0 M-5 16 L5 10" stroke="#ff5aa5" stroke-width="4"/><path d="M-5 -26 Q-5 -40 8 -40 Q18 -40 18 -30" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round"/></g>
      <g transform="translate(445 22) rotate(25)"><rect x="-5" y="-26" width="10" height="46" rx="5" fill="#fff"/><path d="M-5 -14 L5 -20 M-5 -4 L5 -10 M-5 6 L5 0 M-5 16 L5 10" stroke="#ff5aa5" stroke-width="4"/><path d="M-5 -26 Q-5 -40 -18 -40 Q-28 -40 -28 -30" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round"/></g>`, '', 'preserveAspectRatio="none"'))}`,
});

// ---------- 5: Jungle ----------
const leaf = (c1, c2, i) => svg('0 0 24 30', `<g>${rot(18, 12, 2, 2.2 + (i % 3) * 0.4)}<path d="M12 2 Q24 10 20 22 Q14 30 12 29 Q10 30 4 22 Q0 10 12 2 Z" fill="${c1}"/><path d="M12 4 L12 27 M12 10 Q16 12 18 16 M12 10 Q8 12 6 16 M12 17 Q15 19 17 22 M12 17 Q9 19 7 22" stroke="${c2}" stroke-width="1" fill="none" stroke-opacity=".7"/></g>`);
function vine(h, flip) {
  const w = 60, dir = flip ? -1 : 1, cx = 30;
  let out = `<path d="M${cx},0 Q${cx + 10 * dir},${h * 0.3} ${cx - 6 * dir},${h * 0.6} Q${cx - 12 * dir},${h * 0.85} ${cx + 4 * dir},${h}" stroke="#1f6b43" stroke-width="3.5" stroke-linecap="round" fill="none"/>`;
  for (let k = 0; k < 6; k++) {
    const t = 0.12 + k * 0.15, y = h * t, sx = cx + Math.sin(t * Math.PI * 1.6) * 8 * dir, side = (k % 2 ? 1 : -1);
    const tx = sx + side * 16, ty = y + 10;
    out += `<g>${rot(side * 8, sx.toFixed(1), y.toFixed(1), 2.4 + (k % 3) * 0.4, -k * 0.5)}<path d="M${sx.toFixed(1)},${y.toFixed(1)} Q${(sx + side * 18).toFixed(1)},${(y - 2).toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)} Q${(sx + side * 6).toFixed(1)},${(y + 10).toFixed(1)} ${sx.toFixed(1)},${y.toFixed(1)} Z" fill="${k % 2 ? '#2bb673' : '#5ec93d'}"/><path d="M${sx.toFixed(1)},${y.toFixed(1)} Q${(sx + side * 10).toFixed(1)},${(y + 3).toFixed(1)} ${(tx - side * 3).toFixed(1)},${(ty - 2).toFixed(1)}" stroke="#0b1f14" stroke-opacity=".35" stroke-width="1" fill="none"/></g>`;
  }
  return svg(`0 0 ${w} ${h}`, out);
}
const Jungle = makeScenery('jungle', {
  far: () => `
    ${item('inset:0;', svg('0 0 600 800', `<g fill="#a8ff6b" opacity=".09"><polygon points="40,0 120,0 330,800 190,800"/><polygon points="200,0 270,0 520,800 380,800"/></g>`, '', 'preserveAspectRatio="none"'), 'sc-rays')}
    ${item('left:0;right:0;top:0;height:120px;', svg('0 0 480 120', `
      <path d="M0,0 L480,0 L480,30 Q440,70 400,40 Q370,90 330,44 Q300,80 262,46 Q230,100 190,50 Q150,86 120,46 Q90,80 60,40 Q30,70 0,36 Z" fill="#081c10"/>
      <path d="M0,0 L480,0 L480,16 Q450,46 420,22 Q392,60 356,24 Q320,50 290,20 Q250,66 214,26 Q180,54 150,22 Q118,56 84,24 Q46,50 0,18 Z" fill="#13391f"/>`, '', 'preserveAspectRatio="none"'))}
    ${lights(10, ['#a8ff6b', '#ffd166', '#9ff5c8'])}`,
  mid: () => [['8%', 18, 10, 1], ['24%', 22, 13, 5], ['42%', 16, 11, 3], ['58%', 20, 14, 7], ['74%', 18, 12, 2], ['90%', 22, 13, 6]]
      .map(([left, s, dur, delay], i) => fall({ left, w: s, h: s * 1.25, duration: dur, delay, inner: leaf(i % 2 ? '#5ec93d' : '#a8ff6b', '#0b1f14', i), cls: 'sc-leaf' })).join('') +
    track({ w: 44, h: 22, top: '16%', duration: 30, delay: 7, direction: 'rtl', opacity: 0.85, inner: svg('0 0 44 22', `<g>${rot(16, 22, 11, 0.8)}<path d="M4 12 Q12 2 22 10 L22 14 Q12 8 4 12 Z" fill="#0b1f14"/></g><g>${rot(-16, 22, 11, 0.8)}<path d="M22 10 Q32 2 40 12 Q32 8 22 14 Z" fill="#0b1f14"/></g><ellipse cx="22" cy="12" rx="5" ry="2.6" fill="#0b1f14"/><path d="M0 14 Q4 11 8 13" stroke="#0b1f14" stroke-width="2" fill="none"/><path d="M27 11 L34 9" stroke="#ffd166" stroke-width="2" stroke-linecap="round"/>`) }),
  fg: () => `
    ${item('left:6px;top:0;width:60px;height:170px;', vine(170, false), 'sc-vine')}
    ${item('right:10px;top:0;width:60px;height:140px;', vine(140, true), 'sc-vine')}
    ${item('left:-10px;bottom:-6px;width:110px;height:100px;', svg('0 0 110 100', `<g>${rot(1.8, 20, 100, 5)}
      <path d="M20,100 Q10,60 30,30 Q60,0 100,20 Q110,40 90,52 Q104,64 86,78 Q70,92 46,86 Q28,94 20,100 Z M62,30 Q70,36 64,44 Q56,38 62,30 Z M78,54 Q86,60 80,68 Q72,62 78,54 Z M46,52 Q54,56 50,64 Q42,60 46,52 Z" fill="#2bb673" fill-rule="evenodd"/>
      <path d="M22,98 Q50,60 92,30 M40,74 Q58,66 74,70 M34,56 Q50,44 60,40" stroke="#0b1f14" stroke-opacity=".3" stroke-width="1.5" fill="none"/></g>`), 'sc-sway')}
    ${item('right:-10px;bottom:-6px;width:96px;height:88px;', svg('0 0 96 88', `<g>${rot(-1.8, 76, 88, 5.6)}
      <path d="M76,88 Q86,50 66,24 Q40,0 6,16 Q-2,36 16,46 Q2,58 20,70 Q36,84 58,78 Q72,84 76,88 Z M38,26 Q30,32 36,40 Q44,34 38,26 Z M22,48 Q14,54 20,62 Q28,56 22,48 Z" fill="#1f6b43" fill-rule="evenodd"/>
      <path d="M74,86 Q46,52 10,26" stroke="#0b1f14" stroke-opacity=".3" stroke-width="1.5" fill="none"/></g>`), 'sc-sway')}
    ${item('left:0;right:0;bottom:0;height:60px;', svg('0 0 480 60', `
      <path d="M0,36 Q100,24 200,34 Q300,44 400,28 Q440,24 480,30 L480,60 L0,60 Z" fill="#13391f"/><path d="M0,46 Q120,36 240,44 Q360,52 480,40 L480,60 L0,60 Z" fill="#081c10" opacity=".85"/>
      ${[150, 240, 330].map((x, i) => `<g transform="translate(${x} 44)"><g>${rot(3, 0, 0, 3 + i * 0.4, -i)}<path d="M0,0 Q-6,-20 -4,-40" stroke="#5ec93d" stroke-width="2" fill="none" stroke-linecap="round"/>${[0, 1, 2, 3, 4].map(k => `<path d="M${(-1 - k * 0.6).toFixed(1)},${-6 - k * 7} Q${-12 - k},${-10 - k * 7} ${-9 - k * 1.2},${-16 - k * 7} M${(-1 - k * 0.6).toFixed(1)},${-6 - k * 7} Q${10 - k * 0.4},${-10 - k * 7} ${7 - k * 0.6},${-16 - k * 7}" stroke="#5ec93d" stroke-width="1.6" fill="none" stroke-linecap="round"/>`).join('')}</g></g>`).join('')}`, '', 'preserveAspectRatio="none"'))}`,
});

// ---------- 6: Lava ----------
const Lava = makeScenery('lava', {
  far: () => `
    <div class="sc-glow" style="background:radial-gradient(ellipse at 50% 100%, rgba(255,107,107,.38) 0%, rgba(255,61,61,.12) 40%, rgba(255,61,61,0) 70%);"></div>
    ${item('left:0;right:0;bottom:0;height:52%;', svg('0 0 480 240', `
      <defs><radialGradient id="${uid('crater')}" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd166"/><stop offset=".4" stop-color="#ff6b6b"/><stop offset="1" stop-color="#ff3d3d" stop-opacity="0"/></radialGradient></defs>
      <ellipse cx="240" cy="40" rx="60" ry="18" fill="url(#crater${uidN})">${twinkle(2.6, 0, 0.5)}</ellipse>
      <path d="M0,240 L0,200 L120,150 L200,40 L280,40 L360,150 L480,200 L480,240 Z" fill="#2a0a0d"/>
      <path d="M200,44 L280,44 L300,70 L180,70 Z" fill="#460d13"/><path d="M236,44 L244,44 L256,120 L248,160 M224,60 L214,120" stroke="#ff6b6b" stroke-width="3" stroke-linecap="round">${twinkle(1.8, 0, 0.35)}</path>
      <g fill="#3a1a1a" opacity=".55"><ellipse cx="230" cy="18" rx="30" ry="12"><animateTransform attributeName="transform" type="translate" values="0 0;10 -8;0 0" dur="9s" repeatCount="indefinite"/></ellipse><ellipse cx="262" cy="8" rx="24" ry="10"><animateTransform attributeName="transform" type="translate" values="0 0;-8 -10;0 0" dur="11s" repeatCount="indefinite"/></ellipse></g>
      <path d="M0,240 L0,220 L90,190 L170,210 L260,180 L350,210 L420,190 L480,215 L480,240 Z" fill="#460d13"/>`, '', 'preserveAspectRatio="none"'))}`,
  mid: () => [['6%', 5, 5, 1], ['14%', 4, 7, 3], ['24%', 6, 4.5, 2], ['36%', 4, 6, 5], ['48%', 5, 5.5, 1.5], ['58%', 7, 4, 4], ['70%', 4, 6.5, 2.5], ['80%', 6, 5, 3.5], ['90%', 5, 4.5, 0.5], ['96%', 4, 7, 6]]
      .map(([left, s, dur, delay], i) => rise({ left, w: s, h: s, duration: dur, delay, cls: 'sc-ember', inner: svg('0 0 8 8', `<circle cx="4" cy="4" r="3.5" fill="${i % 3 ? '#ff9f1c' : '#ff6b6b'}">${twinkle(0.5 + (i % 3) * 0.2, -i * 0.2, 0.3)}</circle>`) })).join('') +
    [['20%', 40, 14, 3], ['50%', 54, 17, 9], ['78%', 44, 15, 6]].map(([left, s, dur, d]) => rise({ left, w: s, h: s, duration: dur, delay: d, inner: svg('0 0 40 40', `<circle cx="20" cy="20" r="18" fill="#3a1a1a" opacity=".3"/><circle cx="14" cy="16" r="9" fill="#5a2a2a" opacity=".2"/>`) })).join(''),
  fg: () => `
    ${item('left:-4px;bottom:0;width:64px;height:130px;', svg('0 0 64 130', `
      <g fill="#2a0a0d" stroke="#1a0507" stroke-width="1.2"><polygon points="4,130 4,60 16,54 28,60 28,130"/><polygon points="28,130 28,80 40,74 52,80 52,130"/><polygon points="52,130 52,100 64,94 64,130"/><polygon points="0,130 0,92 4,90 4,130"/></g>
      <path d="M10,110 L14,88 M22,118 L18,96 M36,120 L42,100 M46,124 L40,106" stroke="#ff6b6b" stroke-width="1.6" stroke-linecap="round">${twinkle(2.2, 0, 0.25)}</path>`))}
    ${item('right:-4px;bottom:0;width:56px;height:110px;', svg('0 0 56 110', `
      <g fill="#2a0a0d" stroke="#1a0507" stroke-width="1.2"><polygon points="0,110 0,78 12,72 24,78 24,110"/><polygon points="24,110 24,50 36,44 48,50 48,110"/><polygon points="48,110 48,86 56,82 56,110"/></g>
      <path d="M8,100 L12,84 M30,96 L36,70 M40,104 L34,86" stroke="#ff9f1c" stroke-width="1.6" stroke-linecap="round">${twinkle(2.6, 0.8, 0.25)}</path>`))}
    ${item('right:0;top:0;width:120px;height:70px;', svg('0 0 120 70', `
      <path d="M120,0 L120,18 L60,18 Q50,18 48,30 Q46,42 40,30 Q38,18 20,18 L0,18 L0,0 Z" fill="#2a0a0d"/>
      <path d="M62,18 Q58,36 66,36 Q72,36 70,18 M26,18 Q22,30 28,30 Q32,30 30,18" fill="#ff6b6b">${twinkle(2, 0, 0.6)}</path>
      <circle cx="66" cy="36" r="2.4" fill="#ff9f1c">${drop(40, 2.2, 0.3)}</circle><circle cx="28" cy="30" r="2" fill="#ff9f1c">${drop(46, 2.9, 1.4)}</circle>`))}
    ${item('left:0;right:0;bottom:0;height:72px;', svg('0 0 480 72', `
      <defs><linearGradient id="${uid('lava')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd166"/><stop offset=".35" stop-color="#ff6b6b"/><stop offset="1" stop-color="#ff3d3d"/></linearGradient></defs>
      <path d="M0,30 Q60,18 120,28 Q200,40 280,24 Q360,10 480,26 L480,72 L0,72 Z" fill="url(#lava${uidN})"/>
      <path d="M0,30 Q60,18 120,28 Q200,40 280,24 Q360,10 480,26 L480,72 L0,72 Z" fill="#fff" opacity=".12">${twinkle(3, 0, 0, 0.14)}</path>
      <g fill="#460d13"><path d="M40,50 Q70,38 110,48 Q130,60 100,66 Q60,70 40,50 Z"/><path d="M230,56 Q260,42 300,52 Q320,64 290,70 Q250,72 230,56 Z"/><path d="M380,46 Q410,36 450,44 Q470,58 440,64 Q400,66 380,46 Z"/></g>
      <path d="M60,52 Q80,46 100,52 M250,58 Q270,50 292,56 M400,48 Q420,42 440,48" stroke="#ff6b6b" stroke-opacity=".5" stroke-width="1.5" fill="none"/>
      ${[[160, 40], [340, 36], [200, 60], [420, 60]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" fill="#ffd166" opacity=".9"><animate attributeName="r" values="1;6;1" dur="${1.6 + i * 0.4}s" begin="-${i * 0.6}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".9;.2;.9" dur="${1.6 + i * 0.4}s" begin="-${i * 0.6}s" repeatCount="indefinite"/></circle>`).join('')}`, '', 'preserveAspectRatio="none"'))}`,
});

// ---------- 7: Night ----------
const bat = () => svg('0 0 44 20', `<g>${rot(22, 22, 10, 0.5)}<path d="M2 12 Q6 2 14 6 Q18 8 22 12 L22 14 Q16 12 10 14 Q6 16 2 12 Z" fill="#0b0820"/></g><g>${rot(-22, 22, 10, 0.5)}<path d="M42 12 Q38 2 30 6 Q26 8 22 12 L22 14 Q28 12 34 14 Q38 16 42 12 Z" fill="#0b0820"/></g><ellipse cx="22" cy="12" rx="3" ry="4" fill="#0b0820"/><path d="M20 8 L19 5 M24 8 L25 5" stroke="#0b0820" stroke-width="1.6" stroke-linecap="round"/>`);
const Night = makeScenery('night', {
  far: () => `
    ${item('inset:0;', svg('0 0 400 800', [[30, 40, 1.6], [90, 120, 1], [150, 60, 1.3], [210, 150, 1], [260, 30, 1.8], [320, 90, 1.2], [370, 170, 1], [60, 230, 1.1], [130, 300, 1.4], [200, 260, 1], [300, 240, 1.5], [350, 320, 1], [40, 380, 1.2], [250, 400, 1.1], [110, 460, 1], [330, 440, 1.3], [180, 520, 1.2], [380, 540, 1]]
      .map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 4 ? '#fff' : '#c3b5ff'}">${twinkle(1.8 + (i % 5) * 0.5, -i * 0.4, 0.15)}</circle>`).join(''), '', 'preserveAspectRatio="none"'))}
    <div class="sc-moon"></div>
    <div class="sc-shooting"></div>
    ${item('left:0;right:0;bottom:0;height:34%;', svg('0 0 480 150', `<path d="M0,150 L0,90 Q120,40 240,80 Q360,120 480,60 L480,150 Z" fill="#0d0c2a"/><path d="M0,150 L0,120 Q140,80 260,110 Q380,140 480,100 L480,150 Z" fill="#090a21"/>`, '', 'preserveAspectRatio="none"'))}`,
  mid: () =>
    track({ w: 44, h: 20, top: '14%', duration: 16, delay: 3, direction: 'rtl', inner: bat(), cls: 'sc-bat' }) +
    track({ w: 32, h: 15, top: '24%', duration: 21, delay: 11, inner: bat(), cls: 'sc-bat', opacity: 0.8 }) +
    lights(8, ['#c3b5ff', '#ffd166', '#8f7bff'], 2.5) +
    track({ w: 220, h: 50, top: '62%', duration: 60, delay: 20, bob: false, opacity: 0.14, inner: svg('0 0 220 50', `<ellipse cx="110" cy="25" rx="108" ry="18" fill="#c3b5ff"/>`) }) +
    track({ w: 180, h: 40, top: '74%', duration: 75, delay: 50, direction: 'rtl', bob: false, opacity: 0.1, inner: svg('0 0 180 40', `<ellipse cx="90" cy="20" rx="88" ry="14" fill="#fff"/>`) }),
  fg: () => `
    ${item('left:18px;top:0;width:36px;height:96px;', svg('0 0 36 96', `<g>${rot(5, 18, 0, 3.2)}
      <path d="M18,0 L18,30" stroke="#5a4a8a" stroke-width="2"/><path d="M12,30 L24,30 L28,38 L28,70 L8,70 L8,38 Z" fill="#2a1a4a" stroke="#8f7bff" stroke-width="1.5"/><rect x="11" y="40" width="14" height="26" rx="2" fill="#ffd166" opacity=".9">${twinkle(1.4, 0, 0.6)}</rect><path d="M10,70 L26,70 L22,76 L14,76 Z" fill="#2a1a4a"/><circle cx="18" cy="53" r="6" fill="#fff" opacity=".5">${twinkle(1.1, 0.2, 0.3)}</circle></g>`))}
    ${item('left:0;right:0;bottom:0;height:120px;', svg('0 0 480 120', `
      <g fill="#0b0820">${[[20, 1.1], [70, 0.8], [120, 1.3], [400, 1.2], [450, 0.9]].map(([x, s], i) => `<g transform="translate(${x} 120) scale(${s})"><g>${rot(1.2, 0, 0, 4 + i * 0.5, -i)}<rect x="-3" y="-18" width="6" height="18"/><polygon points="0,-90 24,-50 -24,-50"/><polygon points="0,-70 30,-24 -30,-24"/><polygon points="0,-48 34,-2 -34,-2"/></g></g>`).join('')}</g>
      <path d="M0,104 Q120,92 240,100 Q360,108 480,96 L480,120 L0,120 Z" fill="#0b0820"/>
      ${[[200, '#8f7bff'], [224, '#c3b5ff'], [300, '#8f7bff']].map(([x, c], i) => `<g transform="translate(${x} 104)"><rect x="-2" y="-10" width="4" height="10" fill="#e9e4ff" opacity=".8"/><path d="M-9,-10 Q-9,-22 0,-22 Q9,-22 9,-10 Z" fill="${c}"/><circle cx="-3" cy="-15" r="1.2" fill="#fff" opacity=".7"/><ellipse cx="0" cy="-16" rx="12" ry="7" fill="${c}" opacity=".25">${twinkle(2 + i * 0.4, -i * 0.6, 0.1, 0.5)}</ellipse></g>`).join('')}
      <g stroke="#0b0820" stroke-width="2" stroke-linecap="round" fill="none">${[40, 90, 160, 330, 380, 440].map(x => `<path d="M${x},106 Q${x - 4},90 ${x - 2},80 M${x + 6},106 Q${x + 10},92 ${x + 8},82"/>`).join('')}</g>`, '', 'preserveAspectRatio="none"'))}`,
});

// ---------- 8: Neon ----------
const Neon = makeScenery('neon', {
  far: () => `
    <div class="sc-grid"></div>
    ${item('left:0;right:0;bottom:30%;height:150px;', svg('0 0 480 150', `
      <g fill="#09212b">${[[0, 70, 50], [60, 30, 70], [140, 90, 36], [185, 50, 60], [250, 20, 44], [300, 60, 80], [390, 40, 58], [455, 80, 25]].map(([x, h, w]) => `<rect x="${x}" y="${150 - h}" width="${w}" height="${h}"/>`).join('')}</g>
      <path d="M0,150 L480,150" stroke="#7bffea" stroke-opacity=".6" stroke-width="2">${twinkle(3, 0, 0.4)}</path>
      <g>${[[70, 95, '#7bffea'], [80, 110, '#ff2bd6'], [90, 125, '#7bffea'], [200, 110, '#ff2bd6'], [205, 125, '#7bffea'], [310, 100, '#7bffea'], [325, 120, '#ff2bd6'], [340, 135, '#7bffea'], [400, 105, '#7bffea'], [415, 125, '#ff2bd6'], [150, 125, '#ff2bd6'], [260, 135, '#7bffea']]
        .map(([x, y, c], i) => `<rect x="${x}" y="${y}" width="5" height="3" fill="${c}">${twinkle(1.2 + (i % 4) * 0.7, -i * 0.5, 0.1)}</rect>`).join('')}</g>`, '', 'preserveAspectRatio="none"'))}`,
  mid: () => [['20%', 9, 2, '#7bffea'], ['34%', 5, 7, '#ff2bd6'], ['46%', 11, 4, '#7bffea'], ['58%', 6, 1, '#2ef0c6'], ['70%', 8, 5, '#ff2bd6']]
      .map(([top, dur, d, c], i) => track({ w: 120, h: 3, top, duration: dur, delay: d, direction: i % 2 ? 'rtl' : 'ltr', bob: false, opacity: 0.6, inner: svg('0 0 120 3', `<defs><linearGradient id="${uid('streak')}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset="1" stop-color="${c}"/></linearGradient></defs><rect width="120" height="3" rx="1.5" fill="url(#streak${uidN})"/>`) })).join('') +
    [['28%', 26, 18, 4, 'ltr'], ['64%', 22, 24, 12, 'rtl']].map(([top, s, dur, d, dir]) => track({ w: s, h: s, top, duration: dur, delay: d, direction: dir, inner: svg('0 0 30 30', `<polygon points="15,4 25,9.5 25,20.5 15,26 5,20.5 5,9.5" fill="#09212b" stroke="#7bffea" stroke-width="1.5"/><g stroke="#2ef0c6" stroke-width="1.5" stroke-linecap="round">${rot(40, 15, 15, 0.3)}<path d="M4 15 L26 15 M15 4 L15 26"/></g><circle cx="15" cy="15" r="3" fill="#ff2bd6">${twinkle(0.8, 0, 0.3)}</circle>`) })).join(''),
  fg: () => `
    <div class="sc-pillar left"></div><div class="sc-pillar right"></div>
    ${item('left:12px;bottom:70px;width:64px;height:40px;', svg('0 0 64 40', `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M8 20 L32 6 L56 20" stroke="#7bffea" stroke-width="9" stroke-opacity=".18"/><path d="M8 20 L32 6 L56 20" stroke="#7bffea" stroke-width="3">${twinkle(2.2, 0, 0.55)}</path><path d="M12 34 L32 22 L52 34" stroke="#ff2bd6" stroke-width="9" stroke-opacity=".16"/><path d="M12 34 L32 22 L52 34" stroke="#ff2bd6" stroke-width="3">${twinkle(1.7, 0.6, 0.5)}</path></g>`))}
    ${item('right:12px;bottom:70px;width:56px;height:36px;', svg('0 0 56 36', `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M8 8 L28 28 L48 8" stroke="#2ef0c6" stroke-width="9" stroke-opacity=".18"/><path d="M8 8 L28 28 L48 8" stroke="#2ef0c6" stroke-width="3">${twinkle(2.6, 0.3, 0.5)}</path></g>`))}
    ${item('left:0;right:0;bottom:0;height:70px;', svg('0 0 480 70', `
      <rect width="480" height="70" fill="#031016"/><path d="M0,0 L480,0" stroke="#2ef0c6" stroke-opacity=".45" stroke-width="1.5"/>
      <g fill="none" stroke="#2ef0c6" stroke-opacity=".3" stroke-width="2" stroke-linecap="round"><path d="M0,40 L60,40 L80,20 L160,20 L180,40 L240,40 M240,40 L300,40 L320,56 L400,56 L420,36 L480,36 M100,60 L140,60 L160,48 L220,48 M20,14 L50,14 L70,30"/></g>
      <g fill="none" stroke="#7bffea" stroke-width="2.4" stroke-linecap="round"><path d="M0,40 L60,40 L80,20 L160,20 L180,40 L240,40" stroke-dasharray="18 222">${dash(240, 3.2, 0)}</path><path d="M240,40 L300,40 L320,56 L400,56 L420,36 L480,36" stroke-dasharray="18 222">${dash(240, 3.6, 1.2)}</path><path d="M100,60 L140,60 L160,48 L220,48" stroke-dasharray="14 120" stroke="#ff2bd6">${dash(134, 2.6, 0.5)}</path></g>
      <g fill="#031016" stroke="#7bffea" stroke-width="1.5">${[[60, 40], [160, 20], [240, 40], [320, 56], [420, 36], [220, 48]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="3.5">${twinkle(2 + i * 0.3, -i * 0.4, 0.4)}</circle>`).join('')}</g>`, '', 'preserveAspectRatio="none"'))}`,
});

// ---------- 9: Galaxy ----------
const Galaxy = makeScenery('galaxy', {
  far: () => `
    <div class="sc-nebula n1" style="background:radial-gradient(circle, rgba(255,159,28,.22) 0%, rgba(255,159,28,0) 65%);"></div>
    <div class="sc-nebula n2" style="background:radial-gradient(circle, rgba(143,123,255,.26) 0%, rgba(143,123,255,0) 65%);"></div>
    ${item('inset:0;', svg('0 0 400 800', [[20, 30, 1.4], [70, 90, 1], [130, 50, 1.8], [190, 120, 1], [240, 20, 1.2], [300, 70, 1.6], [360, 140, 1], [40, 200, 1.1], [110, 260, 1.5], [180, 220, 1], [280, 210, 1.3], [340, 290, 1], [60, 350, 1.2], [230, 370, 1.6], [120, 430, 1], [320, 410, 1.1], [200, 490, 1.4], [380, 520, 1], [30, 560, 1.2], [160, 600, 1], [290, 580, 1.5], [90, 660, 1], [250, 700, 1.2], [370, 680, 1]]
      .map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 5 ? '#fff' : '#ffd166'}">${twinkle(1.5 + (i % 6) * 0.45, -i * 0.3, 0.15)}</circle>`).join(''), '', 'preserveAspectRatio="none"'))}
    ${item('right:8%;top:30%;width:70px;height:70px;opacity:.55;', svg('0 0 70 70', `<g>${spin(35, 35, 80)}<path d="M35 35 Q42 10 66 14 Q44 16 40 35 Z M35 35 Q28 60 4 56 Q26 54 30 35 Z M35 35 Q60 28 66 50 Q56 34 35 40 Z M35 35 Q10 42 4 20 Q14 36 35 30 Z" fill="#c3b5ff" opacity=".6"/><circle cx="35" cy="35" r="5" fill="#fff" opacity=".9"/></g>`))}
    ${item('left:6%;top:9%;width:84px;height:84px;', svg('0 0 84 84', `
      <defs><radialGradient id="${uid('planet')}" cx="38%" cy="35%" r="65%"><stop offset="0" stop-color="#ffe29a"/><stop offset=".55" stop-color="#ff9f1c"/><stop offset="1" stop-color="#7a3a00"/></radialGradient></defs>
      <ellipse cx="42" cy="44" rx="40" ry="10" fill="none" stroke="#ffd166" stroke-opacity=".45" stroke-width="4" transform="rotate(-18 42 44)"/>
      <circle cx="42" cy="42" r="22" fill="url(#planet${uidN})"/><path d="M24 36 Q42 30 60 38 M22 46 Q42 52 62 44" stroke="#7a3a00" stroke-opacity=".35" stroke-width="2" fill="none"/>
      <path d="M2 48 A40 10 -18 0 0 82 40" fill="none" stroke="#ffd166" stroke-opacity=".8" stroke-width="4" transform="rotate(-18 42 44) rotate(18 42 44)"/>`))}`,
  mid: () =>
    track({ w: 90, h: 16, top: '22%', duration: 11, delay: 2, direction: 'rtl', bob: false, inner: svg('0 0 90 16', `<defs><linearGradient id="${uid('tail')}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffd166"/><stop offset="1" stop-color="#ffd166" stop-opacity="0"/></linearGradient></defs><path d="M8 8 L90 2 L90 14 Z" fill="url(#tail${uidN})" opacity=".7"/><circle cx="8" cy="8" r="5" fill="#fff"/><circle cx="8" cy="8" r="8" fill="#ffd166" opacity=".35">${twinkle(0.6, 0, 0.2)}</circle>`) }) +
    track({ w: 60, h: 12, top: '40%', duration: 14, delay: 9, bob: false, opacity: 0.8, inner: svg('0 0 60 12', `<defs><linearGradient id="${uid('tail')}" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#c3b5ff"/><stop offset="1" stop-color="#c3b5ff" stop-opacity="0"/></linearGradient></defs><path d="M54 6 L0 1 L0 11 Z" fill="url(#tail${uidN})" opacity=".7"/><circle cx="54" cy="6" r="3.5" fill="#fff"/>`) }) +
    [['55%', 26, 34, 5, 'ltr'], ['70%', 18, 42, 18, 'rtl'], ['33%', 14, 50, 30, 'ltr']].map(([top, s, dur, d, dir], i) => track({ w: s, h: s, top, duration: dur, delay: d, direction: dir, inner: svg('0 0 30 30', `<g>${spin(15, 15, 12 + i * 4, i % 2 ? -1 : 1)}<path d="M8 6 L20 3 L27 12 L24 24 L12 27 L4 18 Z" fill="#3b2a5a"/><path d="M10 8 L19 6 L24 13" stroke="#8f7bff" stroke-opacity=".5" stroke-width="1.5" fill="none"/><circle cx="16" cy="16" r="3" fill="#29134d"/><circle cx="21" cy="20" r="2" fill="#29134d"/></g>`) })).join('') +
    track({ w: 44, h: 22, top: '12%', duration: 48, delay: 14, bob: false, opacity: 0.9, inner: svg('0 0 44 22', `<g>${rot(3, 22, 11, 4)}<rect x="0" y="7" width="14" height="8" fill="#8f7bff"/><rect x="30" y="7" width="14" height="8" fill="#8f7bff"/><path d="M2 9 L12 9 M2 11 L12 11 M2 13 L12 13 M32 9 L42 9 M32 11 L42 11 M32 13 L42 13" stroke="#29134d" stroke-width=".8"/><rect x="16" y="5" width="12" height="12" rx="2" fill="#d9d4ff"/><circle cx="22" cy="2" r="1.6" fill="#ff6b6b">${twinkle(1, 0, 0.2)}</circle><path d="M22 3 L22 5" stroke="#d9d4ff"/></g>`) }),
  fg: () => `
    ${item('left:-20%;right:-20%;bottom:-180px;height:260px;', svg('0 0 600 260', `
      <defs><radialGradient id="${uid('horizon')}" cx="50%" cy="100%" r="60%"><stop offset="0" stop-color="#3d1f6b"/><stop offset=".7" stop-color="#29134d"/><stop offset="1" stop-color="#1b0c36"/></radialGradient></defs>
      <ellipse cx="300" cy="260" rx="330" ry="250" fill="#ffd166" opacity=".35">${twinkle(4, 0, 0.2, 0.45)}</ellipse>
      <ellipse cx="300" cy="266" rx="326" ry="248" fill="url(#horizon${uidN})"/>
      <path d="M60 220 Q180 150 300 160 Q420 170 540 230" stroke="#ffd166" stroke-opacity=".2" stroke-width="2" fill="none"/>`, '', 'preserveAspectRatio="none"'))}
    ${item('left:8%;bottom:34px;width:40px;height:34px;', svg('0 0 40 34', `<g>${rot(2, 20, 34, 6)}<path d="M8 10 L22 4 L36 14 L30 30 L12 32 L4 22 Z" fill="#2a1750"/><path d="M10 12 L21 7 L32 15" stroke="#8f7bff" stroke-opacity=".5" stroke-width="1.5" fill="none"/><circle cx="20" cy="20" r="4" fill="#1b0c36"/></g>`), 'sc-float')}
    ${item('right:10%;bottom:26px;width:52px;height:44px;', svg('0 0 52 44', `<g>${rot(-2, 26, 44, 7)}<path d="M10 14 L30 4 L48 18 L42 38 L16 42 L4 28 Z" fill="#2a1750"/><path d="M12 16 L29 8 L44 19" stroke="#8f7bff" stroke-opacity=".5" stroke-width="1.5" fill="none"/><circle cx="24" cy="26" r="5" fill="#1b0c36"/><circle cx="36" cy="30" r="3" fill="#1b0c36"/></g>`), 'sc-float')}
    ${item('left:44%;bottom:18px;width:40px;height:56px;', svg('0 0 40 56', `<rect x="18" y="30" width="4" height="26" fill="#3b2a5a"/><path d="M4 30 Q20 10 36 30 Q20 24 4 30 Z" fill="#8f7bff" opacity=".8"/><path d="M20 28 L20 14" stroke="#c3b5ff" stroke-width="2"/><circle cx="20" cy="12" r="2.4" fill="#ff6b6b">${twinkle(1.2, 0, 0.2)}</circle><path d="M8 56 L32 56" stroke="#3b2a5a" stroke-width="3" stroke-linecap="round"/>`))}`,
});

export const CHAPTER_SCENERIES = { 2: Frost, 3: Canyon, 4: Candy, 5: Jungle, 6: Lava, 7: Night, 8: Neon, 9: Galaxy };
