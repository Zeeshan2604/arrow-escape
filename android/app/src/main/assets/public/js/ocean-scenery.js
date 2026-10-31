/**
 * OceanScenery - layered aquatic backdrop for Chapter 2 (Ocean).
 *
 * Everything is drawn in the game's own palette (deep navy, blue, cyan, a
 * touch of gold) with soft gloss highlights like the tiles: no cartoon
 * outlines or faces. Creature sprites come from ./scenery-assets.js as data
 * URIs in <img> tags with their movement built in (tails, fins, claws), and
 * every fish also bobs on its track. Kelp fronds are inline SVG with leaves
 * that sway one by one (SMIL) on top of the whole-frond CSS sway.
 *
 * Layers (back to front), mounted into the .ocean-layer-* containers of a screen:
 *  far        light rays, tall kelp silhouettes, a school of tiny fish, two jellyfish
 *  mid        five fish crossing at different depths and speeds, rising bubbles
 *  foreground seabed strip with kelp framing, leafy fronds, coral, shells, a starfish, an anchor, a crab
 */

import {
  ASSETS, BUBBLE_URI, rot,
  CORAL_BRANCH_URI, CORAL_FAN_URI, STARFISH_URI, SHELL_CLAM_URI, SEA_URCHIN_URI, ANCHOR_URI, CRAB_URI,
} from './scenery-assets.js';

export function renderSwimmingFish({ asset, width, top, duration, delay, direction, opacity = 1 }) {
  const a = ASSETS[asset];
  const h = Math.round(width / a.ratio);
  return `
    <div class="swim ${direction}" style="top:${top};opacity:${opacity};width:${width}px;height:${h}px;animation-duration:${duration}s;animation-delay:-${delay}s;">
      <span class="swim-bob" style="animation-delay:-${(delay % 3).toFixed(1)}s;"><img src="${a.uri}" width="${width}" height="${h}" alt="" draggable="false" class="swim-img" style="${direction === 'rtl' ? 'transform:scaleX(-1);' : ''}"/></span>
    </div>
  `;
}

export function renderRisingBubble({ left, size, duration, delay }) {
  return `<img class="bubble" src="${BUBBLE_URI}" alt="" draggable="false" style="left:${left};width:${size}px;height:${size}px;animation-duration:${duration}s;animation-delay:-${delay}s;"/>`;
}

const sprite = (uri, cls, w) => `<img src="${uri}" class="${cls}" width="${w}" alt="" draggable="false" style="width:${w}px;height:auto;"/>`;

// A leafy kelp frond: a wavy stem with alternating leaves that each sway
// around their own base. `grad` is a gradient id from renderDefs.
function kelpFrond(h, grad, leaves, flip = false) {
  const w = 40, cx = 20;
  const dir = flip ? -1 : 1;
  const stem = `M${cx},${h} Q${cx - 6 * dir},${h * 0.72} ${cx + 4 * dir},${h * 0.5} Q${cx + 8 * dir},${h * 0.28} ${cx - 2 * dir},${h * 0.06}`;
  let out = `<path d="${stem}" stroke="url(#${grad})" stroke-width="4.5" stroke-linecap="round" fill="none"/>`;
  for (let k = 0; k < leaves; k++) {
    const t = 0.12 + (k / leaves) * 0.8;                // position along the stem (0 top .. 1 bottom)
    const y = h * t;
    // stem x at this height (follows the two quadratic bends roughly)
    const sx = cx + Math.sin(t * Math.PI * 2) * 5 * dir;
    const side = (k % 2 ? 1 : -1) * dir;
    const len = 12 + (k % 3) * 3, lift = 14 + (k % 2) * 4;
    const tipX = sx + side * len, tipY = y - lift;
    const leaf = `M${sx.toFixed(1)},${y.toFixed(1)} Q${(sx + side * len * 0.9).toFixed(1)},${(y - lift * 0.15).toFixed(1)} ${tipX.toFixed(1)},${tipY.toFixed(1)} Q${(sx + side * len * 0.35).toFixed(1)},${(y - lift * 0.45).toFixed(1)} ${sx.toFixed(1)},${y.toFixed(1)} Z`;
    const vein = `M${sx.toFixed(1)},${y.toFixed(1)} Q${(sx + side * len * 0.6).toFixed(1)},${(y - lift * 0.3).toFixed(1)} ${(tipX - side * 2).toFixed(1)},${(tipY + 2).toFixed(1)}`;
    out += `<g>${rot(side * 7, sx.toFixed(1), y.toFixed(1), 2.2 + (k % 4) * 0.35, -(k * 0.45))}<path d="${leaf}" fill="url(#${grad})"/><path d="${vein}" stroke="#fff" stroke-opacity=".18" stroke-width="1" fill="none"/></g>`;
  }
  return `<svg viewBox="0 0 ${w} ${h}">${out}</svg>`;
}

export const OceanScenery = {
  // Shared gradients and symbols, injected once per document.
  renderDefs() {
    return `
      <svg id="ocean-svg-defs" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden;">
        <defs>
          <linearGradient id="rayGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="rgba(138, 228, 255, 0.18)"/>
            <stop offset="45%" stop-color="rgba(90, 209, 255, 0.08)"/>
            <stop offset="100%" stop-color="rgba(42, 127, 255, 0)"/>
          </linearGradient>
          <linearGradient id="kelpGradFar" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="#061426"/>
            <stop offset="60%" stop-color="#0e2f50"/>
            <stop offset="100%" stop-color="#1b4d7a"/>
          </linearGradient>
          <linearGradient id="kelpGradTeal" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="#0b4f5a"/>
            <stop offset="60%" stop-color="#1fb3a0"/>
            <stop offset="100%" stop-color="#2ef0c6"/>
          </linearGradient>
          <linearGradient id="kelpGradBlue" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="#143c7a"/>
            <stop offset="60%" stop-color="#2a7fff"/>
            <stop offset="100%" stop-color="#5ad1ff"/>
          </linearGradient>
          <linearGradient id="jellyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="rgba(138, 228, 255, 0.7)"/>
            <stop offset="65%" stop-color="rgba(90, 209, 255, 0.45)"/>
            <stop offset="100%" stop-color="rgba(42, 127, 255, 0.15)"/>
          </linearGradient>
          <linearGradient id="sandGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1b4d7a"/>
            <stop offset="25%" stop-color="#0e2f50"/>
            <stop offset="100%" stop-color="#061426"/>
          </linearGradient>
          <symbol id="sym-jellyfish" viewBox="0 0 44 60">
            <path d="M22,2 C9,2 3,14 3,24 C3,28 7,30 11,28 C15,26 19,30 22,28 C25,30 29,26 33,28 C37,30 41,28 41,24 C41,14 35,2 22,2 Z" fill="url(#jellyGrad)"/>
            <path d="M12,12 Q22,5 32,12" stroke="rgba(255,255,255,0.55)" stroke-width="1.8" fill="none" stroke-linecap="round"/>
            <path d="M8,22 Q22,19 36,22" stroke="rgba(255,255,255,0.25)" stroke-width="1" fill="none"/>
            <path class="jelly-tentacle" d="M10,29 Q7,42 12,58" stroke="rgba(138,228,255,0.6)" stroke-width="1.4" fill="none"/>
            <path class="jelly-tentacle" d="M17,30 Q14,45 19,56" stroke="rgba(90,209,255,0.6)" stroke-width="1.6" fill="none"/>
            <path class="jelly-tentacle" d="M27,30 Q30,45 25,56" stroke="rgba(90,209,255,0.6)" stroke-width="1.6" fill="none"/>
            <path class="jelly-tentacle" d="M34,29 Q37,42 32,58" stroke="rgba(138,228,255,0.6)" stroke-width="1.4" fill="none"/>
          </symbol>
          <symbol id="sym-tiny-fish" viewBox="0 0 16 9">
            <path d="M13,4.5 C10,1.5 5,1.5 1,4.5 C5,7.5 10,7.5 13,4.5 Z" fill="rgba(138, 228, 255, 0.45)"/>
            <g>${rot(14, 13, 4.5, 0.5)}<path d="M13,4.5 L16,2 L15,4.5 L16,7 Z" fill="rgba(138, 228, 255, 0.45)"/></g>
          </symbol>
        </defs>
      </svg>
    `;
  },

  renderFarBg() {
    return `
      <div class="ocean-light-rays" aria-hidden="true">
        <svg viewBox="0 0 600 800" preserveAspectRatio="none" style="width:100%;height:100%;opacity:0.85;">
          <polygon points="0,0 80,0 260,800 120,800" fill="url(#rayGrad)"/>
          <polygon points="60,0 160,0 440,800 280,800" fill="url(#rayGrad)" opacity="0.8"/>
          <polygon points="140,0 230,0 580,800 420,800" fill="url(#rayGrad)" opacity="0.6"/>
        </svg>
      </div>
      <div class="ocean-far-kelp" aria-hidden="true">
        <svg class="far-kelp kelp-1" viewBox="0 0 40 400" preserveAspectRatio="none"><path d="M20,400 Q10,320 22,240 Q32,160 18,80 Q10,20 22,0" stroke="url(#kelpGradFar)" stroke-width="12" fill="none" stroke-linecap="round"/></svg>
        <svg class="far-kelp kelp-2" viewBox="0 0 40 400" preserveAspectRatio="none"><path d="M20,400 Q28,310 16,220 Q6,140 24,70 Q30,15 18,0" stroke="url(#kelpGradFar)" stroke-width="10" fill="none" stroke-linecap="round"/></svg>
        <svg class="far-kelp kelp-3" viewBox="0 0 40 400" preserveAspectRatio="none"><path d="M20,400 Q12,300 24,200 Q34,110 18,40 Q12,10 20,0" stroke="url(#kelpGradFar)" stroke-width="11" fill="none" stroke-linecap="round"/></svg>
        <svg class="far-kelp kelp-4" viewBox="0 0 40 400" preserveAspectRatio="none"><path d="M20,400 Q30,320 18,230 Q8,150 26,60 Q32,10 20,0" stroke="url(#kelpGradFar)" stroke-width="14" fill="none" stroke-linecap="round"/></svg>
      </div>
      <div class="ocean-fish-school" aria-hidden="true">
        ${[1, 2, 3, 4, 5, 6, 7].map(i => `<svg class="school-fish sf-${i}"><use href="#sym-tiny-fish"/></svg>`).join('')}
      </div>
      <div class="ocean-jelly-wrap jw-1" aria-hidden="true"><svg class="ocean-jellyfish"><use href="#sym-jellyfish"/></svg></div>
      <div class="ocean-jelly-wrap jw-2" aria-hidden="true"><svg class="ocean-jellyfish"><use href="#sym-jellyfish"/></svg></div>
    `;
  },

  renderMidFish() {
    return `
      <div class="ocean-layer" aria-hidden="true">
        ${renderSwimmingFish({ asset: 'glider', width: 84, top: '18%', duration: 19, delay: 3, direction: 'ltr' })}
        ${renderSwimmingFish({ asset: 'streak', width: 96, top: '71%', duration: 17, delay: 8, direction: 'rtl' })}
        ${renderSwimmingFish({ asset: 'ray', width: 118, top: '30%', duration: 26, delay: 14, direction: 'ltr', opacity: 0.8 })}
        ${renderSwimmingFish({ asset: 'lantern', width: 72, top: '48%', duration: 21, delay: 5, direction: 'rtl' })}
        ${renderSwimmingFish({ asset: 'glider', width: 60, top: '63%', duration: 24, delay: 12, direction: 'ltr', opacity: 0.75 })}
        ${[['8%', 20, 7.5, 1.2], ['16%', 14, 9.2, 4.5], ['24%', 24, 6.8, 2.8], ['32%', 16, 8.5, 5.1], ['40%', 12, 10, 7], ['48%', 22, 7.2, 3.4],
           ['56%', 16, 8.8, 6.2], ['64%', 26, 6.5, 1.9], ['72%', 14, 9, 4], ['80%', 20, 7.8, 6.8], ['88%', 13, 10.2, 2.3], ['94%', 22, 7, 5.5]]
           .map(([left, size, duration, delay]) => renderRisingBubble({ left, size, duration, delay })).join('')}
      </div>
    `;
  },

  renderSeabed() {
    return `
      <div class="ocean-edge-kelp kelp-left" aria-hidden="true">${kelpFrond(180, 'kelpGradFar', 6)}</div>
      <div class="ocean-edge-kelp kelp-right" aria-hidden="true">${kelpFrond(160, 'kelpGradFar', 5, true)}</div>
      <div class="ocean-seabed-container" aria-hidden="true">
        <svg class="seabed-sand-svg" viewBox="0 0 480 68" preserveAspectRatio="none">
          <path d="M0,28 Q80,16 160,26 Q260,36 360,20 Q420,12 480,24 L480,68 L0,68 Z" fill="url(#sandGrad)"/>
          <path d="M0,36 Q90,24 190,34 Q290,44 390,28 Q440,22 480,32 L480,68 L0,68 Z" fill="#061426" opacity="0.8"/>
          <path d="M20,30 Q60,24 100,30 M200,34 Q240,28 280,34 M380,26 Q420,20 460,26" stroke="#8ae4ff" stroke-opacity=".12" stroke-width="1.2" fill="none"/>
          <ellipse cx="65" cy="52" rx="7" ry="4" fill="#1b4d7a"/><ellipse cx="140" cy="56" rx="9" ry="5" fill="#0e2f50"/><ellipse cx="230" cy="53" rx="6" ry="3.5" fill="#1b4d7a"/><ellipse cx="320" cy="57" rx="8" ry="4.5" fill="#143c7a"/><ellipse cx="410" cy="54" rx="7" ry="4" fill="#0e2f50"/>
          <ellipse cx="63" cy="50" rx="3" ry="1.2" fill="#fff" opacity=".12"/><ellipse cx="318" cy="55" rx="3.5" ry="1.4" fill="#fff" opacity=".12"/>
        </svg>
        <div class="reef-cluster cluster-left">
          <span class="swaying-seaweed weed-teal">${kelpFrond(80, 'kelpGradTeal', 5)}</span>
          <span class="swaying-seaweed weed-pink">${kelpFrond(95, 'kelpGradBlue', 6, true)}</span>
          ${sprite(CORAL_BRANCH_URI, 'reef-coral coral-branch', 44)}
          ${sprite(SHELL_CLAM_URI, 'reef-item shell-clam', 26)}
          ${sprite(SEA_URCHIN_URI, 'reef-item sea-urchin', 24)}
        </div>
        <div class="reef-cluster cluster-right">
          ${sprite(CORAL_FAN_URI, 'reef-coral coral-fan', 46)}
          <span class="swaying-seaweed weed-purple">${kelpFrond(90, 'kelpGradFar', 6)}</span>
          <span class="swaying-seaweed weed-teal2">${kelpFrond(75, 'kelpGradTeal', 5, true)}</span>
          ${sprite(STARFISH_URI, 'reef-item sea-starfish', 28)}
          ${sprite(ANCHOR_URI, 'reef-item sea-anchor', 30)}
        </div>
        <div class="ocean-crab-walker">${sprite(CRAB_URI, 'ocean-crab-svg', 44)}</div>
      </div>
    `;
  },

  mount(rootEl) {
    if (!rootEl) return;
    if (!document.getElementById('ocean-svg-defs')) {
      const holder = document.createElement('div');
      holder.innerHTML = this.renderDefs();
      document.body.appendChild(holder.firstElementChild);
    }
    const far = rootEl.querySelector('.ocean-layer-far');
    const mid = rootEl.querySelector('.ocean-layer-mid');
    const fg = rootEl.querySelector('.ocean-layer-foreground');
    if (far) far.innerHTML = this.renderFarBg();
    if (mid) mid.innerHTML = this.renderMidFish();
    if (fg) fg.innerHTML = this.renderSeabed();
    rootEl.classList.add('ocean-scenery-active');
  },

  unmount(rootEl) {
    if (!rootEl || !rootEl.classList.contains('ocean-scenery-active')) return;
    ['.ocean-layer-far', '.ocean-layer-mid', '.ocean-layer-foreground', '.ocean-layer-bubbles'].forEach(sel => {
      const l = rootEl.querySelector(sel);
      if (l) l.innerHTML = '';
    });
    rootEl.classList.remove('ocean-scenery-active');
  },
};
