/**
 * MeadowScenery - layered backdrop for Chapter 1 (Meadow), in the same style
 * as OceanScenery: mint and green silhouettes, gold accents, soft glows, no
 * cartoon faces. Mounted into the same .ocean-layer-* containers.
 *
 *  far        warm sun glow, three drifting clouds, floating pollen lights
 *  mid        two butterflies (wings beating) and two birds crossing, dandelion seeds rising
 *  foreground grass strip with blades that sway one by one, layered wildflowers that
 *             breathe, clover, a mossy stone, grass framing the edges
 *
 * Small motions are SMIL animations inside the inline SVG (see scenery-assets.js);
 * whole-plant sway is CSS. Both stop under "reduce motion".
 */

import { MEADOW_ASSETS, SEED_URI, rot, breathe } from './scenery-assets.js';

function flyer({ asset, width, top, duration, delay, direction, cls = '', opacity = 1 }) {
  const a = MEADOW_ASSETS[asset];
  const h = Math.round(width / a.ratio);
  return `
    <div class="swim ${direction} ${cls}" style="top:${top};opacity:${opacity};width:${width}px;height:${h}px;animation-duration:${duration}s;animation-delay:-${delay}s;">
      <span class="swim-bob" style="animation-delay:-${(delay % 3).toFixed(1)}s;"><img src="${a.uri}" width="${width}" height="${h}" alt="" draggable="false" class="swim-img" style="${direction === 'rtl' ? 'transform:scaleX(-1);' : ''}"/></span>
    </div>
  `;
}

function seed({ left, size, duration, delay }) {
  return `<img class="bubble md-seed" src="${SEED_URI}" alt="" draggable="false" style="left:${left};width:${size}px;height:${Math.round(size * 28 / 24)}px;animation-duration:${duration}s;animation-delay:-${delay}s;"/>`;
}

// A tuft of grass: n blades fanning out of the bottom centre, each with a
// lighter vein, every third one carrying a seed head. Blades are split into
// three groups that sway at slightly different rhythms.
function grassTuft(w, h, n, color1, color2, seedColor = '#9ff5c8') {
  const groups = ['', '', ''];
  for (let i = 0; i < n; i++) {
    const x = (w / (n + 1)) * (i + 1);
    const lean = (i - (n - 1) / 2) * (w / n) * 0.9;
    const tall = h * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7 + 0.4)));
    const cx = x + lean * 0.3, cy = h - tall * 0.6, tx = x + lean, ty = h - tall;
    const col = i % 2 ? color1 : color2;
    const wdt = 2.4 + (i % 3) * 0.7;
    let blade = `<path d="M${x.toFixed(1)},${h} Q${cx.toFixed(1)},${cy.toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)}" stroke="${col}" stroke-width="${wdt.toFixed(1)}" stroke-linecap="round" fill="none"/>`;
    blade += `<path d="M${x.toFixed(1)},${h} Q${cx.toFixed(1)},${cy.toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)}" stroke="#fff" stroke-opacity=".16" stroke-width="${(wdt * 0.35).toFixed(1)}" stroke-linecap="round" fill="none"/>`;
    if (i % 3 === 1) blade += `<ellipse cx="${tx.toFixed(1)}" cy="${(ty - 3).toFixed(1)}" rx="2.2" ry="4.5" fill="${seedColor}" opacity=".8" transform="rotate(${(lean * 0.6).toFixed(0)} ${tx.toFixed(1)} ${(ty - 3).toFixed(1)})"/>`;
    groups[i % 3] += blade;
  }
  const base = `${h}`;
  return groups.map((g, k) => `<g>${rot(2.6 + k * 0.6, w / 2, base, 2.6 + k * 0.5, -k * 0.9)}${g}</g>`).join('') +
    // clover at the base
    `<g fill="#1f6b43"><circle cx="${(w * 0.28).toFixed(1)}" cy="${h - 4}" r="3"/><circle cx="${(w * 0.28 + 4).toFixed(1)}" cy="${h - 7}" r="3"/><circle cx="${(w * 0.28 - 4).toFixed(1)}" cy="${h - 7}" r="3"/></g>`;
}

// A layered wildflower: 8 outer petals, 5 inner petals, a dotted centre,
// breathing slowly. Drawn at (x, y) with radius r.
function flower(x, y, r, petal, petalLight, centre, phase = 0) {
  const ring = (count, rad, rx, ry, fill, offset) => Array.from({ length: count }, (_, i) => {
    const a = offset + i * 360 / count, t = a * Math.PI / 180;
    const px = (Math.cos(t) * rad).toFixed(1), py = (Math.sin(t) * rad).toFixed(1);
    return `<ellipse cx="${px}" cy="${py}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" transform="rotate(${a} ${px} ${py})" fill="${fill}"/>`;
  }).join('');
  const dots = Array.from({ length: 5 }, (_, i) => { const t = i * 72 * Math.PI / 180; return `<circle cx="${(Math.cos(t) * r * 0.22).toFixed(1)}" cy="${(Math.sin(t) * r * 0.22).toFixed(1)}" r="${(r * 0.08).toFixed(1)}" fill="#163825" opacity=".55"/>`; }).join('');
  return `<g transform="translate(${x} ${y})"><g>${breathe(1.07, 1.07, 3.2, -phase)}
    ${ring(8, r * 0.95, r * 0.62, r * 0.36, petal, 0)}
    ${ring(5, r * 0.5, r * 0.42, r * 0.26, petalLight, 36)}
    <circle r="${(r * 0.4).toFixed(1)}" fill="${centre}"/>${dots}
    <circle cx="${(-r * 0.14).toFixed(1)}" cy="${(-r * 0.16).toFixed(1)}" r="${(r * 0.14).toFixed(1)}" fill="#fff" opacity=".5"/>
  </g></g>`;
}

// A stem with two leaves, from (x, baseY) up to (x2, topY)
function stem(x, baseY, x2, topY) {
  const midY = (baseY + topY) / 2;
  return `<path d="M${x},${baseY} Q${x},${midY} ${x2},${topY}" stroke="#2bb673" stroke-width="2.4" stroke-linecap="round" fill="none"/>
    <path d="M${x},${(midY + 6).toFixed(1)} Q${x - 12},${(midY - 2).toFixed(1)} ${x - 9},${(midY - 10).toFixed(1)} Q${x - 2},${(midY - 4).toFixed(1)} ${x},${(midY + 6).toFixed(1)} Z" fill="#2bb673"/>
    <path d="M${x + 1},${(midY - 2).toFixed(1)} Q${x + 12},${(midY - 10).toFixed(1)} ${x + 10},${(midY - 18).toFixed(1)} Q${x + 3},${(midY - 12).toFixed(1)} ${x + 1},${(midY - 2).toFixed(1)} Z" fill="#1f6b43"/>`;
}

export const MeadowScenery = {
  renderFarBg() {
    const lights = Array.from({ length: 10 }, (_, i) => {
      const left = 4 + (i * 9.7) % 92;
      const top = 8 + (i * 13) % 70;
      const size = 3 + (i % 3) * 1.5;
      const gold = i % 3 === 0;
      return `<span class="md-light" style="left:${left}%;top:${top}%;width:${size}px;height:${size}px;--dur:${6 + (i % 4) * 1.5}s;--delay:${-(i * 0.9)}s;background:${gold ? '#ffd166' : '#9ff5c8'};box-shadow:0 0 ${size * 3}px ${gold ? 'rgba(255,209,102,.8)' : 'rgba(94,226,154,.8)'};"></span>`;
    }).join('');
    const cloud = (cls, w) => `
      <svg class="md-cloud ${cls}" viewBox="0 0 120 44" style="width:${w}px;height:${Math.round(w * 44 / 120)}px;">
        <path d="M18,40 Q4,40 6,28 Q8,18 20,20 Q24,6 40,8 Q54,2 64,14 Q80,8 88,22 Q106,20 108,32 Q112,40 98,40 Z" fill="#fff"/>
      </svg>`;
    return `
      <div class="md-sun" aria-hidden="true"></div>
      ${cloud('md-cloud-1', 150)}${cloud('md-cloud-2', 110)}${cloud('md-cloud-3', 90)}
      <div class="md-lights" aria-hidden="true">${lights}</div>
    `;
  },

  renderMid() {
    return `
      <div class="ocean-layer" aria-hidden="true">
        ${flyer({ asset: 'bird', width: 34, top: '9%', duration: 28, delay: 6, direction: 'ltr', cls: 'md-bird', opacity: 0.7 })}
        ${flyer({ asset: 'bird', width: 24, top: '14%', duration: 34, delay: 20, direction: 'ltr', cls: 'md-bird', opacity: 0.5 })}
        ${flyer({ asset: 'butterflyGold', width: 26, top: '34%', duration: 30, delay: 4, direction: 'rtl', cls: 'md-butterfly' })}
        ${flyer({ asset: 'butterflyMint', width: 22, top: '58%', duration: 36, delay: 17, direction: 'ltr', cls: 'md-butterfly', opacity: 0.9 })}
        ${[['10%', 14, 11, 2], ['26%', 11, 13, 6], ['41%', 16, 10, 4], ['58%', 12, 14, 8], ['73%', 15, 12, 1], ['88%', 11, 13, 9]]
          .map(([left, size, duration, delay]) => seed({ left, size, duration, delay })).join('')}
      </div>
    `;
  },

  renderForeground() {
    return `
      <svg class="md-edge-grass md-edge-left" viewBox="0 0 70 120" preserveAspectRatio="xMinYMax meet" aria-hidden="true">${grassTuft(70, 120, 7, '#2bb673', '#163825', '#5ee29a')}</svg>
      <svg class="md-edge-grass md-edge-right" viewBox="0 0 70 120" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">${grassTuft(70, 120, 7, '#163825', '#2bb673', '#5ee29a')}</svg>
      <div class="md-ground" aria-hidden="true">
        <svg class="md-ground-svg" viewBox="0 0 480 70" preserveAspectRatio="none">
          <defs><linearGradient id="mdGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f6b43"/><stop offset=".35" stop-color="#163825"/><stop offset="1" stop-color="#0b1f14"/></linearGradient></defs>
          <path d="M0,30 Q80,18 160,28 Q260,38 360,22 Q420,14 480,26 L480,70 L0,70 Z" fill="url(#mdGround)"/>
          <path d="M0,40 Q90,28 190,38 Q290,48 390,32 Q440,26 480,36 L480,70 L0,70 Z" fill="#0b1f14" opacity="0.75"/>
          <ellipse cx="300" cy="44" rx="22" ry="9" fill="#1b4a33"/><ellipse cx="294" cy="40" rx="12" ry="4" fill="#5ee29a" opacity=".25"/>
          <path d="M286 36 Q300 30 314 36" stroke="#9ff5c8" stroke-opacity=".35" stroke-width="1.2" fill="none"/>
        </svg>
        <svg class="md-grass md-grass-1" viewBox="0 0 90 60" preserveAspectRatio="xMidYMax meet">${grassTuft(90, 60, 9, '#5ee29a', '#2bb673')}</svg>
        <svg class="md-grass md-grass-2" viewBox="0 0 90 60" preserveAspectRatio="xMidYMax meet">${grassTuft(90, 60, 8, '#2bb673', '#5ee29a')}</svg>
        <svg class="md-grass md-grass-3" viewBox="0 0 90 60" preserveAspectRatio="xMidYMax meet">${grassTuft(90, 60, 9, '#5ee29a', '#1f6b43')}</svg>
        <svg class="md-flowers md-flowers-left" viewBox="0 0 90 70">
          ${stem(20, 70, 22, 34)}${stem(46, 70, 42, 40)}${stem(70, 70, 66, 44)}
          ${flower(22, 32, 7, '#ffd166', '#ffe9b3', '#ff9f1c', 0)}${flower(42, 38, 5.5, '#ffffff', '#fff6d6', '#ffd166', 1.1)}${flower(66, 42, 6, '#b8ffd9', '#e6fff2', '#2bb673', 2.2)}
        </svg>
        <svg class="md-flowers md-flowers-right" viewBox="0 0 90 70">
          ${stem(20, 70, 16, 42)}${stem(48, 70, 54, 30)}${stem(74, 70, 78, 46)}
          ${flower(16, 40, 6, '#ffffff', '#fff6d6', '#ffd166', 0.6)}${flower(54, 28, 7.5, '#ffd166', '#ffe9b3', '#ff9f1c', 1.7)}${flower(78, 44, 5.5, '#9ff5c8', '#e6fff2', '#2bb673', 2.5)}
        </svg>
      </div>
    `;
  },

  mount(rootEl) {
    if (!rootEl) return;
    const far = rootEl.querySelector('.ocean-layer-far');
    const mid = rootEl.querySelector('.ocean-layer-mid');
    const fg = rootEl.querySelector('.ocean-layer-foreground');
    if (far) far.innerHTML = this.renderFarBg();
    if (mid) mid.innerHTML = this.renderMid();
    if (fg) fg.innerHTML = this.renderForeground();
    rootEl.classList.add('meadow-scenery-active');
  },

  unmount(rootEl) {
    if (!rootEl || !rootEl.classList.contains('meadow-scenery-active')) return;
    ['.ocean-layer-far', '.ocean-layer-mid', '.ocean-layer-foreground'].forEach(sel => {
      const l = rootEl.querySelector(sel);
      if (l) l.innerHTML = '';
    });
    rootEl.classList.remove('meadow-scenery-active');
  },
};
