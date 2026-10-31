import fs from 'fs';
import path from 'path';

const publicDir = path.resolve('public/assets/aistudio');

const clownfishSvg = fs.readFileSync(path.join(publicDir, 'clownfish-svg_24eaf70b.svg'), 'utf8').trim();
const blueTangSvg = fs.readFileSync(path.join(publicDir, 'blue-tang-svg_a21adbb6.svg'), 'utf8').trim();
const goldfishSvg = fs.readFileSync(path.join(publicDir, 'gold-fish-svg_b4f41544.svg'), 'utf8').trim();
const pinkFishSvg = fs.readFileSync(path.join(publicDir, 'pink-tropical-fish-svg_4fbe8823.svg'), 'utf8').trim();
const bubblesSvg = fs.readFileSync(path.join(publicDir, 'bubbles-svg_c65e1fa8.svg'), 'utf8').trim();

const seaweedSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 160" width="100%" height="100%">
  <defs>
    <linearGradient id="seaweedGrad" x1="0%" y1="100%" x2="0%" y2="0%">
      <stop offset="0%" stop-color="#0f766e"/>
      <stop offset="50%" stop-color="#14b8a6"/>
      <stop offset="100%" stop-color="#2dd4bf"/>
    </linearGradient>
  </defs>
  <path d="M20,160 Q8,120 28,80 Q36,40 18,10 Q14,2 20,0" stroke="url(#seaweedGrad)" stroke-width="12" fill="none" stroke-linecap="round"/>
</svg>`;

const coralBranchSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 54 64" width="100%" height="100%">
  <defs>
    <radialGradient id="coralGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fda4af"/>
      <stop offset="70%" stop-color="#f43f5e"/>
      <stop offset="100%" stop-color="#be123c"/>
    </radialGradient>
  </defs>
  <path d="M26,64 L26,42 Q26,32 16,28 L10,26 Q6,24 8,20 Q10,16 14,18 L22,22 Q26,24 28,16 L29,8 Q30,2 34,4 Q38,6 36,12 L33,24 Q36,26 44,22 L48,20 Q52,18 53,22 Q54,26 49,28 L40,32 Q34,35 34,46 L34,64 Z" fill="url(#coralGrad)"/>
  <circle cx="8" cy="19" r="3.5" fill="#fecdd3"/>
  <circle cx="34" cy="4" r="3.6" fill="#fbcfe8"/>
  <circle cx="51" cy="22" r="3.5" fill="#fecdd3"/>
</svg>`;

const coralFanSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 58 54" width="100%" height="100%">
  <defs>
    <radialGradient id="fanGrad" cx="50%" cy="40%" r="60%">
      <stop offset="0%" stop-color="#f472b6" stop-opacity="0.6"/>
      <stop offset="75%" stop-color="#ec4899" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="#db2777" stop-opacity="0.2"/>
    </radialGradient>
  </defs>
  <path d="M29,54 Q14,35 6,24 Q0,16 8,10 Q16,4 24,14 Q29,20 34,14 Q42,4 50,10 Q58,16 52,24 Q44,35 29,54 Z" fill="url(#fanGrad)" stroke="#ec4899" stroke-width="2"/>
  <path d="M29,54 Q20,32 12,18 M29,54 Q25,28 22,12 M29,54 L29,10 M29,54 Q33,28 36,12 M29,54 Q38,32 46,18" stroke="#f472b6" stroke-width="1.4" fill="none" opacity="0.85"/>
</svg>`;

const starfishSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="100%" height="100%">
  <defs>
    <radialGradient id="starGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fda4af"/>
      <stop offset="60%" stop-color="#fb7185"/>
      <stop offset="100%" stop-color="#e11d48"/>
    </radialGradient>
  </defs>
  <path d="M16,2 L19,11 L29,12 L21,18 L24,28 L16,22 L8,28 L11,18 L3,12 L13,11 Z" fill="url(#starGrad)"/>
  <circle cx="16" cy="16" r="3.5" fill="#fecdd3"/>
  <circle cx="16" cy="6" r="1.2" fill="#ffffff" opacity="0.9"/>
  <circle cx="25" cy="14" r="1.2" fill="#ffffff" opacity="0.9"/>
  <circle cx="21" cy="24" r="1.2" fill="#ffffff" opacity="0.9"/>
  <circle cx="11" cy="24" r="1.2" fill="#ffffff" opacity="0.9"/>
  <circle cx="7" cy="14" r="1.2" fill="#ffffff" opacity="0.9"/>
</svg>`;

const shellClamSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 24" width="100%" height="100%">
  <defs>
    <radialGradient id="clamGrad" cx="50%" cy="40%" r="60%">
      <stop offset="0%" stop-color="#f5f3ff"/>
      <stop offset="60%" stop-color="#e9d5ff"/>
      <stop offset="100%" stop-color="#c084fc"/>
    </radialGradient>
  </defs>
  <path d="M14,23 C4,23 2,16 2,12 C2,6 7,2 14,2 C21,2 26,6 26,12 C26,16 24,23 14,23 Z" fill="url(#clamGrad)" stroke="#a855f7" stroke-width="1.4"/>
  <path d="M14,23 L6,8 M14,23 L10,4 M14,23 L14,2 M14,23 L18,4 M14,23 L22,8" stroke="#a855f7" stroke-width="1" fill="none" opacity="0.6"/>
  <circle cx="14" cy="15" r="3.6" fill="#ffffff"/>
  <circle cx="13" cy="14" r="1" fill="#ffffff"/>
</svg>`;

const seaUrchinSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="100%" height="100%">
  <circle cx="14" cy="14" r="6.5" fill="#3b0764"/>
  <path d="M14,2 L14,26 M2,14 L26,14 M5,5 L23,23 M23,5 L5,23 M8,3 L20,25 M20,3 L8,25 M3,8 L25,20 M3,20 L25,8" stroke="#7c3aed" stroke-width="1.8" stroke-linecap="round"/>
  <circle cx="14" cy="14" r="2.8" fill="#2dd4bf"/>
</svg>`;

const treasureChestSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 28" width="100%" height="100%">
  <rect x="4" y="11" width="28" height="15" rx="3" fill="#4a154b" stroke="#701a75" stroke-width="1.4"/>
  <path d="M3,11 Q18,3 33,11" stroke="#f59e0b" stroke-width="3.2" fill="#581c87" stroke-linecap="round"/>
  <path d="M5,10 Q18,4 31,10" stroke="#ffd166" stroke-width="1.2" fill="none"/>
  <rect x="15" y="11" width="6" height="7" rx="1.5" fill="#ffd166" stroke="#b45309" stroke-width="0.9"/>
  <circle cx="18" cy="14" r="1.2" fill="#451a03"/>
</svg>`;

const crabSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 46 32" width="100%" height="100%">
  <path d="M10,22 Q6,28 3,29 M12,24 Q9,30 8,32 M15,25 Q13,31 14,32" stroke="#e11d48" stroke-width="2" stroke-linecap="round" fill="none"/>
  <path d="M36,22 Q40,28 43,29 M34,24 Q37,30 38,32 M31,25 Q33,31 32,32" stroke="#e11d48" stroke-width="2" stroke-linecap="round" fill="none"/>
  <ellipse cx="23" cy="20" rx="13" ry="9" fill="#f43f5e"/>
  <ellipse cx="23" cy="19" rx="11" ry="7" fill="#fb7185"/>
  <path d="M13,16 Q7,12 8,6 Q12,6 14,10" stroke="#f43f5e" stroke-width="3.2" stroke-linecap="round" fill="none"/>
  <circle cx="7" cy="6" r="3.5" fill="#f43f5e"/>
  <path d="M4,4 Q7,2 10,5 Q7,8 4,4 Z" fill="#fb7185"/>
  <path d="M33,16 Q39,12 38,6 Q34,6 32,10" stroke="#f43f5e" stroke-width="3.2" stroke-linecap="round" fill="none"/>
  <circle cx="39" cy="6" r="3.5" fill="#f43f5e"/>
  <path d="M42,4 Q39,2 36,5 Q39,8 42,4 Z" fill="#fb7185"/>
  <circle cx="18" cy="11" r="3" fill="#ffffff"/><circle cx="18" cy="11" r="1.6" fill="#1e1b4b"/><circle cx="17.4" cy="10.4" r="0.7" fill="#ffffff"/>
  <circle cx="28" cy="11" r="3" fill="#ffffff"/><circle cx="28" cy="11" r="1.6" fill="#1e1b4b"/><circle cx="27.4" cy="10.4" r="0.7" fill="#ffffff"/>
  <path d="M20,22 Q23,25 26,22" stroke="#881337" stroke-width="1.2" stroke-linecap="round" fill="none"/>
</svg>`;

function makeBubbleSvg(scale = 1, rotation = 0, id = 1) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-105 -105 210 210" width="100%" height="100%">
  <defs>
    <radialGradient id="bubbleSpherical_${id}" cx="38%" cy="32%" r="68%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22" />
      <stop offset="40%" stop-color="#e0f2fe" stop-opacity="0.10" />
      <stop offset="75%" stop-color="#38bdf8" stop-opacity="0.14" />
      <stop offset="90%" stop-color="#c084fc" stop-opacity="0.18" />
      <stop offset="100%" stop-color="#2dd4bf" stop-opacity="0.22" />
    </radialGradient>
    <radialGradient id="bubbleRimGlow_${id}" cx="50%" cy="50%" r="50%">
      <stop offset="70%" stop-color="#ffffff" stop-opacity="0" />
      <stop offset="88%" stop-color="#2dd4bf" stop-opacity="0.45" />
      <stop offset="96%" stop-color="#e0f2fe" stop-opacity="0.85" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.95" />
    </radialGradient>
    <radialGradient id="bubbleInnerShadow_${id}" cx="35%" cy="35%" r="65%">
      <stop offset="72%" stop-color="#1e1035" stop-opacity="0" />
      <stop offset="92%" stop-color="#3b1f6e" stop-opacity="0.22" />
      <stop offset="100%" stop-color="#1a0b2e" stop-opacity="0.45" />
    </radialGradient>
    <linearGradient id="bottomShimmer_${id}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ff8fc7" stop-opacity="0" />
      <stop offset="60%" stop-color="#ff8fc7" stop-opacity="0.35" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.75" />
    </linearGradient>
  </defs>
  <g transform="rotate(${rotation}) scale(${scale})">
    <circle cx="0" cy="0" r="100" fill="url(#bubbleSpherical_${id})" />
    <circle cx="0" cy="0" r="100" fill="url(#bubbleInnerShadow_${id})" />
    <circle cx="0" cy="0" r="100" fill="url(#bubbleRimGlow_${id})" />
    <circle cx="0" cy="0" r="99" fill="none" stroke="#e0f7fa" stroke-width="1.8" opacity="0.6" />
    <path d="M 25,68 C 45,62 68,42 75,20 C 72,48 50,75 25,78 Z" fill="url(#bottomShimmer_${id})" opacity="0.85" />
    <ellipse cx="48" cy="48" rx="20" ry="6" transform="rotate(-40 48 48)" fill="#ffffff" opacity="0.4" />
    <path d="M -72,-20 C -72,-58 -45,-78 -10,-82 C -40,-78 -64,-50 -58,-12 C -56,-4 -68,-6 -72,-20 Z" fill="#ffffff" opacity="0.95" />
    <ellipse cx="-44" cy="-56" rx="22" ry="9" transform="rotate(-42 -44 -56)" fill="#ffffff" opacity="0.85" />
    <circle cx="-16" cy="-68" r="5" fill="#ffffff" opacity="0.9" />
    <circle cx="-62" cy="-24" r="3.5" fill="#ffffff" opacity="0.75" />
  </g>
</svg>`;
}

const bubble1Svg = makeBubbleSvg(1.0, 0, 1);
const bubble2Svg = makeBubbleSvg(0.95, -6, 2);
const bubble3Svg = makeBubbleSvg(1.0, 8, 3);
const bubble4Svg = makeBubbleSvg(0.92, 12, 4);
const bubble5Svg = makeBubbleSvg(1.0, -10, 5);
const bubble6Svg = makeBubbleSvg(0.96, 5, 6);
const bubble7Svg = makeBubbleSvg(0.98, -8, 7);
const bubble8Svg = makeBubbleSvg(0.94, 15, 8);

const b64 = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

function makeFileContent(isTs) {
  return `/**
 * Ocean Assets - Standalone vector illustrations & Data URIs for Chapter 2 (Ocean).
 * 
 * Auto-encoded as standard base64 Data URIs (RFC 2397) so every decorative <img> maintains
 * self-contained SVG styling and keyframe animations without ID collisions or URI parser errors.
 */

export const toDataUri = (svg${isTs ? ': string' : ''})${isTs ? ': string' : ''} => {
  if (typeof btoa === 'function') {
    try {
      return \`data:image/svg+xml;base64,\${btoa(unescape(encodeURIComponent(svg)))}\`;
    } catch (e) {}
  }
  return \`data:image/svg+xml;charset=utf-8,\${encodeURIComponent(svg)}\`;
};

// Raw SVG template literals
export const goldfishSvg = ${JSON.stringify(goldfishSvg)};
export const clownfishSvg = ${JSON.stringify(clownfishSvg)};
export const blueTangSvg = ${JSON.stringify(blueTangSvg)};
export const pinkFishSvg = ${JSON.stringify(pinkFishSvg)};
export const bubblesSvg = ${JSON.stringify(bubblesSvg)};
export const seaweedSvg = ${JSON.stringify(seaweedSvg)};
export const coralBranchSvg = ${JSON.stringify(coralBranchSvg)};
export const coralFanSvg = ${JSON.stringify(coralFanSvg)};
export const starfishSvg = ${JSON.stringify(starfishSvg)};
export const shellClamSvg = ${JSON.stringify(shellClamSvg)};
export const seaUrchinSvg = ${JSON.stringify(seaUrchinSvg)};
export const treasureChestSvg = ${JSON.stringify(treasureChestSvg)};
export const crabSvg = ${JSON.stringify(crabSvg)};

// 8 Individual standalone bubble SVGs split from the sprite sheet
export const bubble1Svg = ${JSON.stringify(bubble1Svg)};
export const bubble2Svg = ${JSON.stringify(bubble2Svg)};
export const bubble3Svg = ${JSON.stringify(bubble3Svg)};
export const bubble4Svg = ${JSON.stringify(bubble4Svg)};
export const bubble5Svg = ${JSON.stringify(bubble5Svg)};
export const bubble6Svg = ${JSON.stringify(bubble6Svg)};
export const bubble7Svg = ${JSON.stringify(bubble7Svg)};
export const bubble8Svg = ${JSON.stringify(bubble8Svg)};

export const singleBubbleSvgs = [
  bubble1Svg, bubble2Svg, bubble3Svg, bubble4Svg,
  bubble5Svg, bubble6Svg, bubble7Svg, bubble8Svg
];

// Pre-computed Base64 Data URIs (guaranteed 100% browser/webview compatibility)
export const goldfishUri = ${JSON.stringify(b64(goldfishSvg))};
export const clownfishUri = ${JSON.stringify(b64(clownfishSvg))};
export const blueTangUri = ${JSON.stringify(b64(blueTangSvg))};
export const pinkFishUri = ${JSON.stringify(b64(pinkFishSvg))};
export const bubblesUri = ${JSON.stringify(b64(bubblesSvg))};
export const seaweedUri = ${JSON.stringify(b64(seaweedSvg))};
export const coralBranchUri = ${JSON.stringify(b64(coralBranchSvg))};
export const coralFanUri = ${JSON.stringify(b64(coralFanSvg))};
export const starfishUri = ${JSON.stringify(b64(starfishSvg))};
export const shellClamUri = ${JSON.stringify(b64(shellClamSvg))};
export const seaUrchinUri = ${JSON.stringify(b64(seaUrchinSvg))};
export const treasureChestUri = ${JSON.stringify(b64(treasureChestSvg))};
export const crabUri = ${JSON.stringify(b64(crabSvg))};

export const bubble1Uri = ${JSON.stringify(b64(bubble1Svg))};
export const bubble2Uri = ${JSON.stringify(b64(bubble2Svg))};
export const bubble3Uri = ${JSON.stringify(b64(bubble3Svg))};
export const bubble4Uri = ${JSON.stringify(b64(bubble4Svg))};
export const bubble5Uri = ${JSON.stringify(b64(bubble5Svg))};
export const bubble6Uri = ${JSON.stringify(b64(bubble6Svg))};
export const bubble7Uri = ${JSON.stringify(b64(bubble7Svg))};
export const bubble8Uri = ${JSON.stringify(b64(bubble8Svg))};

export const bubbleUris = [
  bubble1Uri, bubble2Uri, bubble3Uri, bubble4Uri,
  bubble5Uri, bubble6Uri, bubble7Uri, bubble8Uri
];

// Uppercase aliases for convenience
export const GOLDFISH_URI = goldfishUri;
export const CLOWNFISH_URI = clownfishUri;
export const BLUE_TANG_URI = blueTangUri;
export const PINK_FISH_URI = pinkFishUri;
export const BUBBLES_URI = bubblesUri;
export const BUBBLE_URI = bubble1Uri;
export const BUBBLE_URIS = bubbleUris;
export const SEAWEED_URI = seaweedUri;
export const CORAL_BRANCH_URI = coralBranchUri;
export const CORAL_FAN_URI = coralFanUri;
export const STARFISH_URI = starfishUri;
export const SHELL_CLAM_URI = shellClamUri;
export const SEA_URCHIN_URI = seaUrchinUri;
export const TREASURE_CHEST_URI = treasureChestUri;
export const CRAB_URI = crabUri;
`;
}

fs.writeFileSync('oceanAssets.ts', makeFileContent(true), 'utf8');
if (!fs.existsSync('src')) fs.mkdirSync('src');
fs.writeFileSync('src/oceanAssets.ts', makeFileContent(true), 'utf8');
fs.writeFileSync('www/js/ocean-assets.js', makeFileContent(false), 'utf8');

// Also save physical SVG files to www/assets/ocean/ and public/assets/ocean/
const oceanDir = 'www/assets/ocean';
if (!fs.existsSync('www/assets')) fs.mkdirSync('www/assets');
if (!fs.existsSync(oceanDir)) fs.mkdirSync(oceanDir);
fs.writeFileSync(path.join(oceanDir, 'goldfish.svg'), goldfishSvg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'clownfish.svg'), clownfishSvg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'blue-tang.svg'), blueTangSvg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'pink-fish.svg'), pinkFishSvg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'bubbles.svg'), bubblesSvg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'seaweed.svg'), seaweedSvg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'coral-branch.svg'), coralBranchSvg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'coral-fan.svg'), coralFanSvg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'starfish.svg'), starfishSvg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'shell-clam.svg'), shellClamSvg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'sea-urchin.svg'), seaUrchinSvg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'treasure-chest.svg'), treasureChestSvg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'crab.svg'), crabSvg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'bubble-1.svg'), bubble1Svg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'bubble-2.svg'), bubble2Svg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'bubble-3.svg'), bubble3Svg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'bubble-4.svg'), bubble4Svg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'bubble-5.svg'), bubble5Svg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'bubble-6.svg'), bubble6Svg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'bubble-7.svg'), bubble7Svg, 'utf8');
fs.writeFileSync(path.join(oceanDir, 'bubble-8.svg'), bubble8Svg, 'utf8');

console.log('Successfully written oceanAssets.ts, src/oceanAssets.ts, www/js/ocean-assets.js and physical SVGs');
