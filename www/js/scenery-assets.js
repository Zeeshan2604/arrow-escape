// Scenery assets: small animated vector illustrations in the game's own
// palette (deep navy, cyan and blue for Ocean; mint, green and gold for
// Meadow), rendered as <img> data URIs so each sprite keeps its gradients
// without id clashes. Movement is built into the SVG with SMIL
// (<animateTransform>), which runs inside <img> too: fish wag their tails and
// flutter their fins, the ray flaps, the crab works its claws, butterflies and
// birds beat their wings. With "reduce motion" on, the sprites are static.
// Style rules: sleek silhouettes, one soft gloss highlight like the tiles, no
// outlines, no cartoon faces. Colours come from chapters.js.

export const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const toDataUri = (svg) => {
  const min = svg.replace(/\s+/g, ' ').replace(/> </g, '><').trim();
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(min)}`;
};

const NS = 'xmlns="http://www.w3.org/2000/svg"';
const EASE = 'calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"';

// Rock back and forth by `a` degrees around (cx, cy). A negative `a` starts on
// the opposite side, which puts paired parts (two wings, two claws) in counter-phase.
export const rot = (a, cx, cy, dur, begin = 0) => REDUCED ? '' :
  `<animateTransform attributeName="transform" type="rotate" values="${-a} ${cx} ${cy};${a} ${cx} ${cy};${-a} ${cx} ${cy}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite" ${EASE}/>`;
// Breathe: scale about the current origin between 1 and `s`.
export const breathe = (sx, sy, dur, begin = 0) => REDUCED ? '' :
  `<animateTransform attributeName="transform" type="scale" values="1 1;${sx} ${sy};1 1" dur="${dur}s" begin="${begin}s" repeatCount="indefinite" ${EASE}/>`;

// ---------- Ocean ----------
// Each fish: viewBox, ratio (w/h) and the markup. All face right; the renderer flips with scaleX(-1).
const FISH = {
  // Sleek reef fish: cyan back, deep blue belly, translucent fins
  glider: { ratio: 100 / 56, svg: `<svg ${NS} viewBox="0 0 100 56">
    <defs>
      <linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ae4ff"/><stop offset=".45" stop-color="#3fa9ff"/><stop offset="1" stop-color="#143c7a"/></linearGradient>
      <linearGradient id="f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5ad1ff" stop-opacity=".75"/><stop offset="1" stop-color="#2a7fff" stop-opacity=".25"/></linearGradient>
    </defs>
    <g>${rot(11, 22, 28, 0.8)}<path d="M22 28 L2 12 Q22 22 26 28 Q22 34 2 44 Z" fill="url(#f)"/></g>
    <g>${rot(7, 52, 18, 0.7, -0.2)}<path d="M46 16 Q58 0 74 8 Q60 10 54 22 Z" fill="url(#f)"/></g>
    <g>${rot(9, 56, 40, 0.75, -0.4)}<path d="M50 40 Q60 56 76 50 Q62 48 56 36 Z" fill="url(#f)"/></g>
    <path d="M18 28 Q40 4 66 8 Q92 14 98 28 Q92 42 66 48 Q40 52 18 28 Z" fill="url(#b)"/>
    <path d="M30 20 Q52 10 76 14 Q60 16 40 24 Z" fill="#fff" opacity=".28"/>
    <g>${rot(14, 78, 31, 0.9, -0.1)}<path d="M78 31 Q70 42 60 38 Q70 35 78 31 Z" fill="url(#f)"/></g>
    <circle cx="84" cy="25" r="3.2" fill="#07182e"/><circle cx="85" cy="24" r="1" fill="#fff" opacity=".9"/>
  </svg>` },
  // Slender fish with a pale belly, two tone cyan/teal
  streak: { ratio: 110 / 40, svg: `<svg ${NS} viewBox="0 0 110 40">
    <defs>
      <linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ad1ff"/><stop offset=".5" stop-color="#1fb3a0"/><stop offset="1" stop-color="#0e3f5c"/></linearGradient>
      <linearGradient id="f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8ae4ff" stop-opacity=".7"/><stop offset="1" stop-color="#2ef0c6" stop-opacity=".2"/></linearGradient>
    </defs>
    <g>${rot(13, 24, 20, 0.55)}<path d="M24 20 L2 6 Q22 14 28 20 Q22 26 2 34 Z" fill="url(#f)"/></g>
    <g>${rot(6, 50, 12, 0.6, -0.15)}<path d="M44 12 Q56 2 70 8 L58 16 Z" fill="url(#f)"/></g>
    <g>${rot(8, 62, 30, 0.65, -0.3)}<path d="M56 30 Q66 38 80 34 L66 26 Z" fill="url(#f)"/></g>
    <path d="M18 20 Q46 4 78 8 Q100 12 108 20 Q100 28 78 32 Q46 36 18 20 Z" fill="url(#b)"/>
    <path d="M40 24 Q70 30 100 22 Q80 34 48 32 Z" fill="#dff6ff" opacity=".35"/>
    <path d="M34 14 Q60 8 86 12 Q62 12 44 18 Z" fill="#fff" opacity=".3"/>
    <g>${rot(14, 86, 23, 0.7)}<path d="M86 23 Q78 32 68 29 Q78 26 86 23 Z" fill="url(#f)"/></g>
    <circle cx="94" cy="18" r="2.6" fill="#07182e"/><circle cx="95" cy="17.2" r=".8" fill="#fff" opacity=".9"/>
  </svg>` },
  // Round lantern fish in mint and teal with a soft glow spot
  lantern: { ratio: 90 / 64, svg: `<svg ${NS} viewBox="0 0 90 64">
    <defs>
      <radialGradient id="b" cx="55%" cy="40%" r="60%"><stop offset="0" stop-color="#9ff5e0"/><stop offset=".5" stop-color="#2ef0c6"/><stop offset="1" stop-color="#0b4f5a"/></radialGradient>
      <linearGradient id="f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7bffea" stop-opacity=".7"/><stop offset="1" stop-color="#2ef0c6" stop-opacity=".2"/></linearGradient>
    </defs>
    <g>${rot(9, 28, 32, 0.9)}<path d="M28 32 L4 14 Q26 26 32 32 Q26 38 4 50 Z" fill="url(#f)"/></g>
    <g>${rot(6, 46, 14, 0.8, -0.2)}<path d="M40 14 Q50 0 64 6 Q52 8 48 20 Z" fill="url(#f)"/></g>
    <g>${rot(6, 46, 50, 0.8, -0.5)}<path d="M40 50 Q50 64 64 58 Q52 56 48 44 Z" fill="url(#f)"/></g>
    <ellipse cx="54" cy="32" rx="34" ry="24" fill="url(#b)"/>
    <ellipse cx="50" cy="22" rx="18" ry="7" fill="#fff" opacity=".3"/>
    <g>${rot(12, 66, 36, 1, -0.3)}<path d="M66 36 Q58 48 48 44 Q58 40 66 36 Z" fill="url(#f)"/></g>
    <circle cx="76" cy="28" r="3.2" fill="#07182e"/><circle cx="77" cy="27" r="1" fill="#fff" opacity=".9"/>
  </svg>` },
  // Manta ray, deep blue and translucent; the wings flap in counter-phase
  ray: { ratio: 120 / 60, svg: `<svg ${NS} viewBox="0 0 120 60">
    <defs>
      <linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f8cff" stop-opacity=".95"/><stop offset="1" stop-color="#0e2f50" stop-opacity=".95"/></linearGradient>
    </defs>
    <g>${rot(6, 46, 30, 1.7)}<path d="M48 16 Q24 10 2 28 Q26 30 44 36 Z" fill="url(#b)"/></g>
    <g>${rot(-6, 74, 30, 1.7)}<path d="M72 16 Q96 10 118 28 Q94 30 76 36 Z" fill="url(#b)"/></g>
    <g>${rot(10, 60, 48, 1.3)}<path d="M60 48 L63 60" stroke="#5ad1ff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/></g>
    <path d="M46 14 Q60 6 74 14 L78 36 Q70 50 60 52 Q50 50 42 36 Z" fill="url(#b)"/>
    <path d="M48 20 Q60 14 72 20 Q60 24 48 20 Z" fill="#fff" opacity=".22"/>
  </svg>` },
};

export const ASSETS = Object.fromEntries(Object.entries(FISH).map(([k, v]) => [k, { ratio: v.ratio, uri: toDataUri(v.svg) }]));

export const BUBBLE_URI = toDataUri(`<svg ${NS} viewBox="0 0 40 40">
  <defs><radialGradient id="g" cx="38%" cy="32%" r="65%"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".6" stop-color="#8ae4ff" stop-opacity=".08"/><stop offset="1" stop-color="#5ad1ff" stop-opacity=".3"/></radialGradient></defs>
  <circle cx="20" cy="20" r="18" fill="url(#g)" stroke="#8ae4ff" stroke-opacity=".55" stroke-width="1.4"/>
  <ellipse cx="14" cy="13" rx="4" ry="2.4" fill="#fff" opacity=".55" transform="rotate(-30 14 13)"/>
</svg>`);

// Reef pieces (bottom strip). Navy, blue, cyan and a little gold.
export const CORAL_BRANCH_URI = toDataUri(`<svg ${NS} viewBox="0 0 54 64">
  <defs><linearGradient id="c" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#143c7a"/><stop offset="1" stop-color="#3f8cff"/></linearGradient></defs>
  <g>${rot(2, 27, 64, 3.4)}
    <path d="M27 64 L27 30 M27 40 Q14 34 12 18 M12 26 Q4 22 6 12 M27 34 Q40 28 42 12 M42 22 Q50 18 48 8 M27 30 Q26 18 30 6" stroke="url(#c)" stroke-width="6" stroke-linecap="round" fill="none"/>
    <path d="M27 48 L27 30 M27 40 Q16 35 14 22 M27 34 Q38 29 40 16" stroke="#8ae4ff" stroke-opacity=".25" stroke-width="1.6" stroke-linecap="round" fill="none"/>
    <circle cx="6" cy="12" r="3.4" fill="#5ad1ff" opacity=".8"/><circle cx="30" cy="6" r="3.4" fill="#5ad1ff" opacity=".8"/><circle cx="48" cy="8" r="3.4" fill="#5ad1ff" opacity=".8"/><circle cx="12" cy="18" r="2.6" fill="#8ae4ff" opacity=".7"/><circle cx="42" cy="12" r="2.6" fill="#8ae4ff" opacity=".7"/>
  </g>
</svg>`);

export const CORAL_FAN_URI = toDataUri(`<svg ${NS} viewBox="0 0 58 54">
  <defs><linearGradient id="c" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#1fb3a0" stop-opacity=".9"/><stop offset="1" stop-color="#7bffea" stop-opacity=".55"/></linearGradient></defs>
  <g>${rot(3, 29, 54, 2.8)}
    <path d="M29 54 Q4 44 4 16 Q16 30 29 54 Q22 20 29 2 Q36 20 29 54 Q42 30 54 16 Q54 44 29 54 Z" fill="url(#c)"/>
    <path d="M29 54 Q10 36 12 20 M29 54 Q48 36 46 20 M29 54 L29 10 M29 54 Q18 42 16 30 M29 54 Q40 42 42 30" stroke="#dffcf6" stroke-opacity=".35" stroke-width="1.2" fill="none"/>
  </g>
</svg>`);

export const STARFISH_URI = toDataUri(`<svg ${NS} viewBox="0 0 32 32">
  <defs><radialGradient id="s" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#ffe29a"/><stop offset="1" stop-color="#d9962a"/></radialGradient></defs>
  <path d="M16 1 L20 11 L31 12 L22.5 19 L25 30 L16 24 L7 30 L9.5 19 L1 12 L12 11 Z" fill="url(#s)"/>
  <g fill="#fff" opacity=".35"><circle cx="16" cy="8" r="1"/><circle cx="24" cy="14" r="1"/><circle cx="21" cy="24" r="1"/><circle cx="11" cy="24" r="1"/><circle cx="8" cy="14" r="1"/><circle cx="16" cy="16" r="1.4"/></g>
</svg>`);

export const SHELL_CLAM_URI = toDataUri(`<svg ${NS} viewBox="0 0 28 24">
  <defs><linearGradient id="h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfefff"/><stop offset="1" stop-color="#6aa9e8"/></linearGradient></defs>
  <path d="M14 22 Q1 20 2 9 Q8 2 14 2 Q20 2 26 9 Q27 20 14 22 Z" fill="url(#h)"/>
  <path d="M14 22 L6 7 M14 22 L10 4 M14 22 L14 3 M14 22 L18 4 M14 22 L22 7" stroke="#2a5b8f" stroke-opacity=".45" stroke-width="1.1" fill="none"/>
</svg>`);

export const SEA_URCHIN_URI = toDataUri(`<svg ${NS} viewBox="0 0 28 28">
  <g>${rot(4, 14, 14, 2.4)}
    <g stroke="#5ad1ff" stroke-opacity=".7" stroke-width="1.4" stroke-linecap="round">
      <path d="M14 14 L14 1 M14 14 L25 5 M14 14 L27 14 M14 14 L25 23 M14 14 L14 27 M14 14 L3 23 M14 14 L1 14 M14 14 L3 5 M14 14 L20 2 M14 14 L26 20 M14 14 L8 26 M14 14 L2 8"/>
    </g>
    <circle cx="14" cy="14" r="7" fill="#0e2f50"/><circle cx="12" cy="12" r="2.4" fill="#fff" opacity=".25"/>
  </g>
</svg>`);

// A sunken anchor instead of the cartoon treasure chest
export const ANCHOR_URI = toDataUri(`<svg ${NS} viewBox="0 0 36 40">
  <defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fb3d9"/><stop offset="1" stop-color="#1e3a5f"/></linearGradient></defs>
  <circle cx="18" cy="6" r="4" fill="none" stroke="url(#a)" stroke-width="3"/>
  <path d="M18 10 L18 36 M8 18 L28 18 M4 26 Q10 38 18 36 Q26 38 32 26 L28 25 Q24 32 18 32 Q12 32 8 25 Z" stroke="url(#a)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <path d="M4 26 L8 25 M32 26 L28 25" stroke="#ffd166" stroke-width="2" stroke-linecap="round" opacity=".8"/>
</svg>`);

// Crab: claws open and close, legs step
export const CRAB_URI = toDataUri(`<svg ${NS} viewBox="0 0 46 32">
  <defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f8cff"/><stop offset="1" stop-color="#143c7a"/></linearGradient></defs>
  <g>${rot(5, 12, 24, 0.5)}<path d="M8 24 L2 30 M12 26 L8 32" stroke="#143c7a" stroke-width="2.4" stroke-linecap="round"/></g>
  <g>${rot(-5, 34, 24, 0.5)}<path d="M38 24 L44 30 M34 26 L38 32" stroke="#143c7a" stroke-width="2.4" stroke-linecap="round"/></g>
  <g>${rot(12, 10, 16, 1.3)}<path d="M10 16 Q2 8 7 3 Q12 6 11 13" stroke="#3f8cff" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M7 3 L3 6" stroke="#3f8cff" stroke-width="2.4" stroke-linecap="round"/></g>
  <g>${rot(-12, 36, 16, 1.3)}<path d="M36 16 Q44 8 39 3 Q34 6 35 13" stroke="#3f8cff" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M39 3 L43 6" stroke="#3f8cff" stroke-width="2.4" stroke-linecap="round"/></g>
  <ellipse cx="23" cy="20" rx="16" ry="10" fill="url(#c)"/>
  <ellipse cx="20" cy="15" rx="8" ry="3" fill="#fff" opacity=".22"/>
</svg>`);

// ---------- Meadow ----------
export const SEED_URI = toDataUri(`<svg ${NS} viewBox="0 0 24 28">
  <g>${rot(8, 12, 10, 2.2)}
    <g stroke="#fff" stroke-opacity=".75" stroke-width="1" stroke-linecap="round">
      <path d="M12 10 L12 27 M12 10 L4 3 M12 10 L8 1 M12 10 L12 0 M12 10 L16 1 M12 10 L20 3 M12 10 L2 8 M12 10 L22 8"/>
    </g>
    <circle cx="12" cy="10" r="1.6" fill="#ffd166"/>
  </g>
</svg>`);

// Butterfly: both wings hang off one group that squeezes about the body line, so they beat together
const butterfly = (c1, c2, body) => `<svg ${NS} viewBox="0 0 32 32">
  <defs><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
  <g transform="translate(16 0)"><g>${breathe(0.22, 1, 0.55)}
    <path d="M0 15 C-4 4 -14 2 -13 12 C-12 20 -3 18 0 15 Z M0 17 C-4 26 -12 30 -11 22 C-10 17 -3 17 0 17 Z" fill="url(#w)" opacity=".92"/>
    <path d="M0 15 C4 4 14 2 13 12 C12 20 3 18 0 15 Z M0 17 C4 26 12 30 11 22 C10 17 3 17 0 17 Z" fill="url(#w)" opacity=".92"/>
    <circle cx="-7" cy="11" r="1.6" fill="#fff" opacity=".6"/><circle cx="7" cy="11" r="1.6" fill="#fff" opacity=".6"/>
    <path d="M-8 22 Q-6 20 -4 21 M8 22 Q6 20 4 21" stroke="#fff" stroke-opacity=".4" stroke-width="1" fill="none"/>
  </g></g>
  <path d="M16 9 L16 25" stroke="${body}" stroke-width="2" stroke-linecap="round"/>
  <path d="M16 9 Q13 5 11 4 M16 9 Q19 5 21 4" stroke="${body}" stroke-width="1" stroke-linecap="round" fill="none"/>
</svg>`;

export const MEADOW_ASSETS = {
  butterflyGold: { ratio: 1, uri: toDataUri(butterfly('#ffe29a', '#ff9f1c', '#163825')) },
  butterflyMint: { ratio: 1, uri: toDataUri(butterfly('#b8ffd9', '#2bb673', '#0b1f14')) },
  // Gliding bird: two wings beat slowly around the body
  bird: { ratio: 40 / 16, uri: toDataUri(`<svg ${NS} viewBox="0 0 40 16">
    <g>${rot(16, 20, 9, 0.9)}<path d="M0 10 Q10 0 20 8 L20 12 Q10 6 0 10 Z" fill="#0b1f14" opacity=".78"/></g>
    <g>${rot(-16, 20, 9, 0.9)}<path d="M20 8 Q30 0 40 10 Q30 6 20 12 Z" fill="#0b1f14" opacity=".78"/></g>
    <ellipse cx="20" cy="10" rx="3" ry="2" fill="#0b1f14" opacity=".85"/>
  </svg>`) },
};
