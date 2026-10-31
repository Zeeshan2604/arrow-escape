/**
 * OceanScenery - Multi-layered aquatic environment for Chapter 2 (Ocean).
 * 
 * Uses self-contained SVG Data URIs from ./ocean-assets.js rendered via <img> tags
 * to eliminate broken file-path links, isolate CSS animation namespaces, and prevent
 * ID clashes across sprites.
 * 
 * Layers (back-to-front):
 *  1. Far Background (z 0): soft light rays, tall dark-purple kelp, school of tiny fish, 2 jellyfish.
 *  2. Mid Background (z 1): 4-5 small glossy fish (goldfish, clownfish, blue tang, pink fish).
 *  3. Game Board & Controls (z 10): untouched, always in front of decorations.
 *  4. Foreground (z 2): purple sand seabed, pebbles, shells, starfish, sea urchin, treasure chest,
 *                        branching & fan corals, seaweed clusters, walking crab, edge blurred kelp.
 *  5. Bubbles (z 3): translucent rising bubbles split from the 8-bubble sprite sheet with sideways wobble.
 */

import { ASSETS, BUBBLE_URI } from './oceanAssets.js';
import {
  SEAWEED_URI,
  CORAL_BRANCH_URI,
  CORAL_FAN_URI,
  STARFISH_URI,
  SHELL_CLAM_URI,
  SEA_URCHIN_URI,
  TREASURE_CHEST_URI,
  CRAB_URI
} from './ocean-assets.js';

export function renderSwimmingFish({ asset, width, top, duration, delay, direction, opacity = 1 }) {
  const a = ASSETS[asset];
  const h = Math.round(width / a.ratio);
  return `
    <div
      class="swim ${direction}"
      style="top:${top};opacity:${opacity};width:${width}px;height:${h}px;animation-duration:${duration}s;animation-delay:-${delay}s;"
    >
      <img
        src="${a.uri}" width="${width}" height="${h}" alt="" draggable="false"
        style="display:block;${direction === 'rtl' ? 'transform:scaleX(-1);' : ''}"
      />
    </div>
  `;
}

export function renderRisingBubble({ left, size, duration, delay }) {
  return `
    <img
      class="bubble" src="${BUBBLE_URI}" alt="" draggable="false"
      style="left:${left};width:${size}px;height:${size}px;animation-duration:${duration}s;animation-delay:-${delay}s;"
    />
  `;
}

export const OceanScenery = {
  /**
   * Reusable SVG <symbol> definitions. Included once in the document.
   */
  renderDefs() {
    return `
      <svg id="ocean-svg-defs" class="ocean-defs-svg" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden;">
        <defs>
          <!-- Sunbeam light ray gradient -->
          <linearGradient id="rayGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="rgba(147, 197, 253, 0.16)"/>
            <stop offset="40%" stop-color="rgba(192, 132, 252, 0.09)"/>
            <stop offset="85%" stop-color="rgba(244, 114, 182, 0.02)"/>
            <stop offset="100%" stop-color="transparent"/>
          </linearGradient>

          <!-- Kelp stalk gradient -->
          <linearGradient id="kelpGradFar" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="#2e1065"/>
            <stop offset="60%" stop-color="#3b0764"/>
            <stop offset="100%" stop-color="#581c87"/>
          </linearGradient>

          <linearGradient id="kelpGradTeal" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="#0f766e"/>
            <stop offset="60%" stop-color="#14b8a6"/>
            <stop offset="100%" stop-color="#2dd4bf"/>
          </linearGradient>

          <linearGradient id="kelpGradPink" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="#831843"/>
            <stop offset="60%" stop-color="#db2777"/>
            <stop offset="100%" stop-color="#f472b6"/>
          </linearGradient>

          <linearGradient id="jellyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="rgba(244, 114, 182, 0.75)"/>
            <stop offset="65%" stop-color="rgba(192, 132, 252, 0.6)"/>
            <stop offset="100%" stop-color="rgba(129, 140, 248, 0.25)"/>
          </linearGradient>

          <linearGradient id="sandGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#581c87"/>
            <stop offset="20%" stop-color="#3b0764"/>
            <stop offset="100%" stop-color="#1e0538"/>
          </linearGradient>

          <!-- SYMBOL: Jellyfish -->
          <symbol id="sym-jellyfish" viewBox="0 0 44 60">
            <path d="M22,2 C9,2 3,14 3,24 C3,28 7,30 11,28 C15,26 19,30 22,28 C25,30 29,26 33,28 C37,30 41,28 41,24 C41,14 35,2 22,2 Z" fill="url(#jellyGrad)"/>
            <path d="M12,12 Q22,5 32,12" stroke="rgba(255,255,255,0.6)" stroke-width="1.8" fill="none" stroke-linecap="round"/>
            <path class="jelly-tentacle" d="M10,29 Q7,42 12,58" stroke="rgba(244,114,182,0.65)" stroke-width="1.4" fill="none"/>
            <path class="jelly-tentacle" d="M17,30 Q14,45 19,56" stroke="rgba(192,132,252,0.7)" stroke-width="1.6" fill="none"/>
            <path class="jelly-tentacle" d="M27,30 Q30,45 25,56" stroke="rgba(192,132,252,0.7)" stroke-width="1.6" fill="none"/>
            <path class="jelly-tentacle" d="M34,29 Q37,42 32,58" stroke="rgba(244,114,182,0.65)" stroke-width="1.4" fill="none"/>
          </symbol>

          <!-- SYMBOL: Tiny Schooling Fish Silhouette -->
          <symbol id="sym-tiny-fish" viewBox="0 0 16 9">
            <path d="M13,4.5 C10,1.5 5,1.5 1,4.5 C5,7.5 10,7.5 13,4.5 Z M13,4.5 L16,2 L15,4.5 L16,7 Z" fill="rgba(192, 132, 252, 0.4)"/>
          </symbol>
        </defs>
      </svg>
    `;
  },

  /**
   * Layer 1: Far background (z-index 0)
   * Light rays from top-left, 4 tall blurred dark-purple kelp strands, school of 7 tiny fish silhouettes, 2 jellyfish.
   */
  renderFarBg() {
    return `
      <!-- Soft Sunbeams / Light Rays angled from top-left -->
      <div class="ocean-light-rays" aria-hidden="true">
        <svg viewBox="0 0 600 800" preserveAspectRatio="none" style="width:100%;height:100%;opacity:0.85;">
          <polygon points="0,0 80,0 260,800 120,800" fill="url(#rayGrad)"/>
          <polygon points="60,0 160,0 440,800 280,800" fill="url(#rayGrad)" opacity="0.8"/>
          <polygon points="140,0 230,0 580,800 420,800" fill="url(#rayGrad)" opacity="0.6"/>
        </svg>
      </div>

      <!-- 4 Tall Dark-Purple Kelp Strands (low opacity, slight blur) -->
      <div class="ocean-far-kelp" aria-hidden="true">
        <svg class="far-kelp kelp-1" viewBox="0 0 40 400" preserveAspectRatio="none">
          <path d="M20,400 Q10,320 22,240 Q32,160 18,80 Q10,20 22,0" stroke="url(#kelpGradFar)" stroke-width="12" fill="none" stroke-linecap="round"/>
        </svg>
        <svg class="far-kelp kelp-2" viewBox="0 0 40 400" preserveAspectRatio="none">
          <path d="M20,400 Q28,310 16,220 Q6,140 24,70 Q30,15 18,0" stroke="url(#kelpGradFar)" stroke-width="10" fill="none" stroke-linecap="round"/>
        </svg>
        <svg class="far-kelp kelp-3" viewBox="0 0 40 400" preserveAspectRatio="none">
          <path d="M20,400 Q12,300 24,200 Q34,110 18,40 Q12,10 20,0" stroke="url(#kelpGradFar)" stroke-width="11" fill="none" stroke-linecap="round"/>
        </svg>
        <svg class="far-kelp kelp-4" viewBox="0 0 40 400" preserveAspectRatio="none">
          <path d="M20,400 Q30,320 18,230 Q8,150 26,60 Q32,10 20,0" stroke="url(#kelpGradFar)" stroke-width="14" fill="none" stroke-linecap="round"/>
        </svg>
      </div>

      <!-- School of 7 Tiny Fish Silhouettes swimming slowly left-to-right -->
      <div class="ocean-fish-school" aria-hidden="true">
        <svg class="school-fish sf-1"><use href="#sym-tiny-fish"/></svg>
        <svg class="school-fish sf-2"><use href="#sym-tiny-fish"/></svg>
        <svg class="school-fish sf-3"><use href="#sym-tiny-fish"/></svg>
        <svg class="school-fish sf-4"><use href="#sym-tiny-fish"/></svg>
        <svg class="school-fish sf-5"><use href="#sym-tiny-fish"/></svg>
        <svg class="school-fish sf-6"><use href="#sym-tiny-fish"/></svg>
        <svg class="school-fish sf-7"><use href="#sym-tiny-fish"/></svg>
      </div>

      <!-- 2 Translucent Jellyfish drifting up and down with pulsing bell -->
      <div class="ocean-jelly-wrap jw-1" aria-hidden="true">
        <svg class="ocean-jellyfish"><use href="#sym-jellyfish"/></svg>
      </div>
      <div class="ocean-jelly-wrap jw-2" aria-hidden="true">
        <svg class="ocean-jellyfish"><use href="#sym-jellyfish"/></svg>
      </div>
    `;
  },

  /**
   * Layer 2: Mid background (z-index 1)
   * 4-5 glossy fish swimming across at different depths, speeds, and sine drift.
   * Flips sprite with scaleX(-1) when going left.
   * Uses Data URIs with explicit width/height in px, draggable="false", pointer-events: none, user-select: none.
   */
  renderMidFish() {
    return `
      <div class="ocean-layer" aria-hidden="true">
        ${renderSwimmingFish({ asset: 'goldfish', width: 88, top: '18%', duration: 18, delay: 3, direction: 'ltr' })}
        ${renderSwimmingFish({ asset: 'clownfish', width: 92, top: '71%', duration: 20, delay: 8, direction: 'rtl' })}
        ${renderSwimmingFish({ asset: 'bluetang', width: 96, top: '30%', duration: 22, delay: 14, direction: 'ltr' })}
        ${renderSwimmingFish({ asset: 'pinkfish', width: 84, top: '48%', duration: 19, delay: 5, direction: 'rtl' })}
        ${renderSwimmingFish({ asset: 'goldfish', width: 72, top: '63%', duration: 25, delay: 12, direction: 'ltr', opacity: 0.85 })}

        ${renderRisingBubble({ left: '8%', size: 22, duration: 7.5, delay: 1.2 })}
        ${renderRisingBubble({ left: '16%', size: 16, duration: 9.2, delay: 4.5 })}
        ${renderRisingBubble({ left: '24%', size: 28, duration: 6.8, delay: 2.8 })}
        ${renderRisingBubble({ left: '32%', size: 18, duration: 8.5, delay: 5.1 })}
        ${renderRisingBubble({ left: '40%', size: 14, duration: 10.0, delay: 7.0 })}
        ${renderRisingBubble({ left: '48%', size: 26, duration: 7.2, delay: 3.4 })}
        ${renderRisingBubble({ left: '56%', size: 18, duration: 8.8, delay: 6.2 })}
        ${renderRisingBubble({ left: '64%', size: 30, duration: 6.5, delay: 1.9 })}
        ${renderRisingBubble({ left: '72%', size: 16, duration: 9.0, delay: 4.0 })}
        ${renderRisingBubble({ left: '80%', size: 24, duration: 7.8, delay: 6.8 })}
        ${renderRisingBubble({ left: '88%', size: 15, duration: 10.2, delay: 2.3 })}
        ${renderRisingBubble({ left: '94%', size: 26, duration: 7.0, delay: 5.5 })}
        ${renderRisingBubble({ left: '12%', size: 20, duration: 8.4, delay: 3.9 })}
        ${renderRisingBubble({ left: '60%', size: 22, duration: 9.5, delay: 7.8 })}
      </div>
    `;
  },

  /**
   * Layer 4: Foreground (z-index 2, behind board and HUD)
   * Purple sand seabed strip, pebbles, shells, starfish, sea urchin, treasure chest,
   * corals, seaweed clusters, walking crab, plus 2 blurred kelp leaves at screen edges.
   */
  renderSeabed() {
    return `
      <!-- Blurred Seaweed Framing Leaves at Screen Edges -->
      <div class="ocean-edge-kelp kelp-left" aria-hidden="true">
        <svg viewBox="0 0 35 180" preserveAspectRatio="none" style="width:100%;height:100%;">
          <path d="M0,180 Q25,120 12,60 Q2,20 18,0" stroke="url(#kelpGradFar)" stroke-width="22" fill="none" stroke-linecap="round"/>
        </svg>
      </div>
      <div class="ocean-edge-kelp kelp-right" aria-hidden="true">
        <svg viewBox="0 0 35 160" preserveAspectRatio="none" style="width:100%;height:100%;">
          <path d="M35,160 Q10,105 22,50 Q30,15 16,0" stroke="url(#kelpGradFar)" stroke-width="20" fill="none" stroke-linecap="round"/>
        </svg>
      </div>

      <!-- Purple Sand Seabed Strip along Bottom -->
      <div class="ocean-seabed-container" aria-hidden="true">
        <svg class="seabed-sand-svg" viewBox="0 0 480 68" preserveAspectRatio="none">
          <path d="M0,28 Q80,16 160,26 Q260,36 360,20 Q420,12 480,24 L480,68 L0,68 Z" fill="url(#sandGrad)"/>
          <path d="M0,36 Q90,24 190,34 Q290,44 390,28 Q440,22 480,32 L480,68 L0,68 Z" fill="#18042b" opacity="0.8"/>
          <!-- Smooth seabed pebbles -->
          <ellipse cx="65" cy="52" rx="7" ry="4" fill="#4c1d95"/>
          <ellipse cx="140" cy="56" rx="9" ry="5" fill="#3b0764"/>
          <ellipse cx="230" cy="53" rx="6" ry="3.5" fill="#581c87"/>
          <ellipse cx="320" cy="57" rx="8" ry="4.5" fill="#4c1d95"/>
          <ellipse cx="410" cy="54" rx="7" ry="4" fill="#3b0764"/>
        </svg>

        <!-- Bottom-Left Seaweed & Coral Cluster -->
        <div class="reef-cluster cluster-left">
          <!-- Swaying Seaweed Fronds -->
          <svg class="swaying-seaweed weed-teal" viewBox="0 0 20 80">
            <path d="M10,80 Q2,50 16,25 Q18,8 10,0" stroke="url(#kelpGradTeal)" stroke-width="7" fill="none" stroke-linecap="round"/>
          </svg>
          <svg class="swaying-seaweed weed-pink" viewBox="0 0 22 95">
            <path d="M11,95 Q20,60 4,30 Q2,10 11,0" stroke="url(#kelpGradPink)" stroke-width="6.5" fill="none" stroke-linecap="round"/>
          </svg>
          <!-- Branching Coral -->
          <img src="${CORAL_BRANCH_URI}" class="reef-coral coral-branch" width="44" height="52" draggable="false" style="width:44px;height:auto;pointer-events:none;-webkit-user-select:none;user-select:none;" alt="" />
          <!-- Shell Clam with Pearl -->
          <img src="${SHELL_CLAM_URI}" class="reef-item shell-clam" width="26" height="22" draggable="false" style="width:26px;height:auto;pointer-events:none;-webkit-user-select:none;user-select:none;" alt="" />
          <!-- Sea Urchin -->
          <img src="${SEA_URCHIN_URI}" class="reef-item sea-urchin" width="24" height="24" draggable="false" style="width:24px;height:auto;pointer-events:none;-webkit-user-select:none;user-select:none;" alt="" />
        </div>

        <!-- Bottom-Right Seaweed & Coral Cluster -->
        <div class="reef-cluster cluster-right">
          <!-- Pink Fan Coral -->
          <img src="${CORAL_FAN_URI}" class="reef-coral coral-fan" width="46" height="42" draggable="false" style="width:46px;height:auto;pointer-events:none;-webkit-user-select:none;user-select:none;" alt="" />
          <!-- Swaying Seaweed Fronds -->
          <svg class="swaying-seaweed weed-purple" viewBox="0 0 22 90">
            <path d="M11,90 Q3,55 18,25 Q20,8 11,0" stroke="url(#kelpGradFar)" stroke-width="7" fill="none" stroke-linecap="round"/>
          </svg>
          <svg class="swaying-seaweed weed-teal2" viewBox="0 0 20 75">
            <path d="M10,75 Q18,48 4,22 Q3,8 10,0" stroke="url(#kelpGradTeal)" stroke-width="6" fill="none" stroke-linecap="round"/>
          </svg>
          <!-- Starfish -->
          <img src="${STARFISH_URI}" class="reef-item sea-starfish" width="28" height="28" draggable="false" style="width:28px;height:auto;pointer-events:none;-webkit-user-select:none;user-select:none;" alt="" />
          <!-- Small Treasure Chest -->
          <img src="${TREASURE_CHEST_URI}" class="reef-item treasure-chest" width="34" height="26" draggable="false" style="width:34px;height:auto;pointer-events:none;-webkit-user-select:none;user-select:none;" alt="" />
        </div>

        <!-- Animated Cartoon Crab Walking across bottom seabed -->
        <div class="ocean-crab-walker">
          <img src="${CRAB_URI}" class="ocean-crab-svg" width="44" height="30" draggable="false" style="width:44px;height:auto;pointer-events:none;-webkit-user-select:none;user-select:none;" alt="" />
        </div>
      </div>
    `;
  },

  /**
   * Layer 5: Bubbles (now placed inside ocean-layer alongside fish per specs)
   */
  renderBubbles() {
    return '';
  },

  /**
   * Mounts the 4 scenery depth layers into the specified container or returns HTML fragments.
   */
  mount(rootEl) {
    if (!rootEl) return;
    
    // Inject shared SVG defs once into document if not present
    if (!document.getElementById('ocean-svg-defs')) {
      const defsContainer = document.createElement('div');
      defsContainer.innerHTML = this.renderDefs();
      document.body.appendChild(defsContainer.firstElementChild);
    }

    // Set up or populate the 4 layer containers inside rootEl
    const farLayer = rootEl.querySelector('.ocean-layer-far');
    const midLayer = rootEl.querySelector('.ocean-layer-mid');
    const fgLayer = rootEl.querySelector('.ocean-layer-foreground');
    const bubbleLayer = rootEl.querySelector('.ocean-layer-bubbles');

    if (farLayer) farLayer.innerHTML = this.renderFarBg();
    if (midLayer) midLayer.innerHTML = this.renderMidFish();
    if (fgLayer) fgLayer.innerHTML = this.renderSeabed();
    if (bubbleLayer) bubbleLayer.innerHTML = this.renderBubbles();
    rootEl.classList.add('ocean-scenery-active');
  },

  /**
   * Unmounts / clears ocean scenery layers when navigating to another chapter.
   */
  unmount(rootEl) {
    if (!rootEl) return;
    const farLayer = rootEl.querySelector('.ocean-layer-far');
    const midLayer = rootEl.querySelector('.ocean-layer-mid');
    const fgLayer = rootEl.querySelector('.ocean-layer-foreground');
    const bubbleLayer = rootEl.querySelector('.ocean-layer-bubbles');

    if (farLayer) farLayer.innerHTML = '';
    if (midLayer) midLayer.innerHTML = '';
    if (fgLayer) fgLayer.innerHTML = '';
    if (bubbleLayer) bubbleLayer.innerHTML = '';
    rootEl.classList.remove('ocean-scenery-active');
  }
};
