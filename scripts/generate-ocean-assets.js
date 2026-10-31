import fs from 'fs';
import path from 'path';

const publicDir = path.resolve('public/assets/aistudio');

const goldfishSvg = fs.readFileSync(path.join(publicDir, 'gold-fish-svg_b4f41544.svg'), 'utf8').trim();
const clownfishSvg = fs.readFileSync(path.join(publicDir, 'clownfish-svg_24eaf70b.svg'), 'utf8').trim();
const blueTangSvg = fs.readFileSync(path.join(publicDir, 'blue-tang-svg_a21adbb6.svg'), 'utf8').trim();
const pinkFishSvg = fs.readFileSync(path.join(publicDir, 'pink-tropical-fish-svg_4fbe8823.svg'), 'utf8').trim();

const oceanAssetsContent = `export const RAW = {
  goldfish: String.raw\`${goldfishSvg.replace(/`/g, '\\`').replace(/\${/g, '\\${')}\`,
  clownfish: String.raw\`${clownfishSvg.replace(/`/g, '\\`').replace(/\${/g, '\\${')}\`,
  bluetang: String.raw\`${blueTangSvg.replace(/`/g, '\\`').replace(/\${/g, '\\${')}\`,
  pinkfish: String.raw\`${pinkFishSvg.replace(/`/g, '\\`').replace(/\${/g, '\\${')}\`,
};

// Cropped viewBoxes (removes empty margins, keeps room for the bobbing animation)
const VIEWBOX: Record<keyof typeof RAW, string> = {
  goldfish: '30 50 440 380',
  clownfish: '40 100 540 460',
  bluetang: '20 0 280 240',
  pinkfish: '0 -2 270 226',
};

const toUri = (svg: string) =>
  \`data:image/svg+xml;charset=utf-8,\${encodeURIComponent(svg.trim())}\`;

const build = (key: keyof typeof RAW) => {
  const vb = VIEWBOX[key];
  const [, , w, h] = vb.split(' ').map(Number);
  const svg = RAW[key].replace(/viewBox="[^"]*"/, \`viewBox="\${vb}"\`);
  return { uri: toUri(svg), ratio: w / h };
};

export const ASSETS = {
  goldfish: build('goldfish'),
  clownfish: build('clownfish'),
  bluetang: build('bluetang'),
  pinkfish: build('pinkfish'),
};

// Single bubble (extracted from the sprite sheet)
const BUBBLE_SVG = \`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208">
<defs>
<filter id="g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5" result="b"/><feComposite in="SourceGraphic" in2="b" operator="over"/></filter>
<radialGradient id="s" cx="38%" cy="32%" r="68%"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".4" stop-color="#e0f2fe" stop-opacity=".1"/><stop offset=".75" stop-color="#38bdf8" stop-opacity=".14"/><stop offset=".9" stop-color="#c084fc" stop-opacity=".18"/><stop offset="1" stop-color="#2dd4bf" stop-opacity=".22"/></radialGradient>
<radialGradient id="r" cx="50%" cy="50%" r="50%"><stop offset=".7" stop-color="#fff" stop-opacity="0"/><stop offset=".88" stop-color="#2dd4bf" stop-opacity=".45"/><stop offset=".96" stop-color="#e0f2fe" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity=".95"/></radialGradient>
<radialGradient id="i" cx="35%" cy="35%" r="65%"><stop offset=".72" stop-color="#1e1035" stop-opacity="0"/><stop offset=".92" stop-color="#3b1f6e" stop-opacity=".22"/><stop offset="1" stop-color="#1a0b2e" stop-opacity=".45"/></radialGradient>
<linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8fc7" stop-opacity="0"/><stop offset=".6" stop-color="#ff8fc7" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity=".75"/></linearGradient>
</defs>
<circle r="100" fill="url(#s)"/><circle r="100" fill="url(#i)"/><circle r="100" fill="url(#r)"/>
<circle r="99" fill="none" stroke="#e0f7fa" stroke-width="1.8" opacity=".6"/>
<path d="M25,68C45,62 68,42 75,20C72,48 50,75 25,78Z" fill="url(#b)" opacity=".85"/>
<ellipse cx="48" cy="48" rx="20" ry="6" transform="rotate(-40 48 48)" fill="#fff" opacity=".4" filter="url(#g)"/>
<path d="M-72,-20C-72,-58 -45,-78 -10,-82C-40,-78 -64,-50 -58,-12C-56,-4 -68,-6 -72,-20Z" fill="#fff" opacity=".95" filter="url(#g)"/>
<ellipse cx="-44" cy="-56" rx="22" ry="9" transform="rotate(-42 -44 -56)" fill="#fff" opacity=".85"/>
<circle cx="-16" cy="-68" r="5" fill="#fff" opacity=".9"/><circle cx="-62" cy="-24" r="3.5" fill="#fff" opacity=".75"/>
</svg>\`;
export const BUBBLE_URI = toUri(BUBBLE_SVG);
`;

const oceanAssetsJs = `export const RAW = {
  goldfish: String.raw\`${goldfishSvg.replace(/`/g, '\\`').replace(/\${/g, '\\${')}\`,
  clownfish: String.raw\`${clownfishSvg.replace(/`/g, '\\`').replace(/\${/g, '\\${')}\`,
  bluetang: String.raw\`${blueTangSvg.replace(/`/g, '\\`').replace(/\${/g, '\\${')}\`,
  pinkfish: String.raw\`${pinkFishSvg.replace(/`/g, '\\`').replace(/\${/g, '\\${')}\`,
};

// Cropped viewBoxes (removes empty margins, keeps room for the bobbing animation)
const VIEWBOX = {
  goldfish: '30 50 440 380',
  clownfish: '40 100 540 460',
  bluetang: '20 0 280 240',
  pinkfish: '0 -2 270 226',
};

const toUri = (svg) =>
  \`data:image/svg+xml;charset=utf-8,\${encodeURIComponent(svg.trim())}\`;

const build = (key) => {
  const vb = VIEWBOX[key];
  const [, , w, h] = vb.split(' ').map(Number);
  const svg = RAW[key].replace(/viewBox="[^"]*"/, \`viewBox="\${vb}"\`);
  return { uri: toUri(svg), ratio: w / h };
};

export const ASSETS = {
  goldfish: build('goldfish'),
  clownfish: build('clownfish'),
  bluetang: build('bluetang'),
  pinkfish: build('pinkfish'),
};

// Single bubble (extracted from the sprite sheet)
const BUBBLE_SVG = \`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208">
<defs>
<filter id="g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5" result="b"/><feComposite in="SourceGraphic" in2="b" operator="over"/></filter>
<radialGradient id="s" cx="38%" cy="32%" r="68%"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".4" stop-color="#e0f2fe" stop-opacity=".1"/><stop offset=".75" stop-color="#38bdf8" stop-opacity=".14"/><stop offset=".9" stop-color="#c084fc" stop-opacity=".18"/><stop offset="1" stop-color="#2dd4bf" stop-opacity=".22"/></radialGradient>
<radialGradient id="r" cx="50%" cy="50%" r="50%"><stop offset=".7" stop-color="#fff" stop-opacity="0"/><stop offset=".88" stop-color="#2dd4bf" stop-opacity=".45"/><stop offset=".96" stop-color="#e0f2fe" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity=".95"/></radialGradient>
<radialGradient id="i" cx="35%" cy="35%" r="65%"><stop offset=".72" stop-color="#1e1035" stop-opacity="0"/><stop offset=".92" stop-color="#3b1f6e" stop-opacity=".22"/><stop offset="1" stop-color="#1a0b2e" stop-opacity=".45"/></radialGradient>
<linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8fc7" stop-opacity="0"/><stop offset=".6" stop-color="#ff8fc7" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity=".75"/></linearGradient>
</defs>
<circle r="100" fill="url(#s)"/><circle r="100" fill="url(#i)"/><circle r="100" fill="url(#r)"/>
<circle r="99" fill="none" stroke="#e0f7fa" stroke-width="1.8" opacity=".6"/>
<path d="M25,68C45,62 68,42 75,20C72,48 50,75 25,78Z" fill="url(#b)" opacity=".85"/>
<ellipse cx="48" cy="48" rx="20" ry="6" transform="rotate(-40 48 48)" fill="#fff" opacity=".4" filter="url(#g)"/>
<path d="M-72,-20C-72,-58 -45,-78 -10,-82C-40,-78 -64,-50 -58,-12C-56,-4 -68,-6 -72,-20Z" fill="#fff" opacity=".95" filter="url(#g)"/>
<ellipse cx="-44" cy="-56" rx="22" ry="9" transform="rotate(-42 -44 -56)" fill="#fff" opacity=".85"/>
<circle cx="-16" cy="-68" r="5" fill="#fff" opacity=".9"/><circle cx="-62" cy="-24" r="3.5" fill="#fff" opacity=".75"/>
</svg>\`;
export const BUBBLE_URI = toUri(BUBBLE_SVG);
`;

fs.writeFileSync('oceanAssets.ts', oceanAssetsContent, 'utf8');
if (!fs.existsSync('src')) fs.mkdirSync('src');
fs.writeFileSync('src/oceanAssets.ts', oceanAssetsContent, 'utf8');
fs.writeFileSync('www/js/oceanAssets.js', oceanAssetsJs, 'utf8');

console.log('oceanAssets generated successfully');
