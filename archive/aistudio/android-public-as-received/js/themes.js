// Visual themes. Classic and Deep Ocean are free; the rest are locked until
// bought with coins (price > 0). Each one restyles the whole app:
//   vars   - CSS custom properties for backgrounds, buttons and accents
//   tile   - arrow tile gradient (null = keep the per-chapter colours)
//   chev   - chevron colour on tiles
//   board  - slab colour (null = per-chapter)
//   drift  - symbol that floats up behind the home screen
//   blobs  - the two soft glow colours on the home screen
export const THEMES = [
  {
    id: 'classic', name: 'Classic', price: 0, icon: 'play', desc: 'The original look: colours change with every chapter.',
    vars: { '--bg': '#0f1630', '--bg2': '#1a2350', '--primary': '#4f7cff', '--primary2': '#7c5cff', '--primary-side': '#2a45a8', '--accent': '#ffb703', '--accent2': '#ff6b6b', '--star': '#ffd166', '--card1': '#27336b', '--card2': '#141b3d' },
    cardBorder: '#5ee29a', // light green
    tile: null, chev: '#ffffff', board: null, drift: 'play', blobs: ['#4f7cff', '#ff6b6b'], preview: ['#5ee29a', '#2bb673', '#16213f'],
  },
  {
    id: 'halloween', name: 'Halloween', price: 1100, icon: 'pumpkin', desc: 'Pumpkin tiles, haunted purple boards and bats in the night sky.',
    vars: { '--bg': '#0d0612', '--bg2': '#2a0f3a', '--primary': '#8a3cff', '--primary2': '#5b1fb3', '--primary-side': '#3a1278', '--accent': '#ff7a00', '--accent2': '#9dff3c', '--star': '#ffb347', '--card1': '#3a1452', '--card2': '#1a0a2a' },
    cardBorder: '#ff7a00', // orange
    tile: ['#ffb347', '#ff6a00'], chev: '#2b0d3a', board: '#1b0f2e', drift: 'bat', blobs: ['#ff7a00', '#8a3cff'], preview: ['#ffb347', '#ff6a00', '#1b0f2e'],
  },
  {
    id: 'ocean', name: 'Deep Ocean', price: 0, icon: 'bubble', desc: 'Cool aqua tiles on a midnight-blue seabed with rising bubbles.',
    vars: { '--bg': '#04101f', '--bg2': '#0b2a4a', '--primary': '#1e90ff', '--primary2': '#0f5fc2', '--primary-side': '#0a3f80', '--accent': '#5ad1ff', '--accent2': '#ff6b6b', '--star': '#9fe3ff', '--card1': '#123b66', '--card2': '#081e38' },
    cardBorder: '#5ad1ff', // aqua
    tile: ['#7fe0ff', '#1c7fe0'], chev: '#ffffff', board: '#06233f', drift: 'bubble', blobs: ['#1e90ff', '#2ef0c6'], preview: ['#7fe0ff', '#1c7fe0', '#06233f'],
  },
  {
    id: 'candy', name: 'Candy Pop', price: 750, icon: 'heart', desc: 'Bubblegum pinks, grape purples and floating hearts.',
    vars: { '--bg': '#22092f', '--bg2': '#4a1a62', '--primary': '#ff5aa5', '--primary2': '#c93d8a', '--primary-side': '#8a2460', '--accent': '#ffd166', '--accent2': '#7bffea', '--star': '#ffe08a', '--card1': '#4b1d66', '--card2': '#2a0f3a' },
    cardBorder: '#ff6ba8', // vibrant pink
    tile: ['#ffa6dc', '#ff4fa3'], chev: '#ffffff', board: '#3a1452', drift: 'heart', blobs: ['#ff5aa5', '#7c5cff'], preview: ['#ffa6dc', '#ff4fa3', '#3a1452'],
  },
  {
    id: 'neon', name: 'Neon Night', price: 850, icon: 'bolt', desc: 'Black tiles with glowing cyan arrows. Pure arcade.',
    vars: { '--bg': '#000000', '--bg2': '#0a0f24', '--primary': '#ff2bd6', '--primary2': '#9b1fff', '--primary-side': '#5a0f8a', '--accent': '#2ef0c6', '--accent2': '#ff2bd6', '--star': '#2ef0c6', '--card1': '#141a3a', '--card2': '#05060f' },
    cardBorder: '#2ef0c6', // teal
    tile: ['#262c4d', '#0d1024'], chev: '#2ef0c6', board: '#05060f', drift: 'bolt', blobs: ['#ff2bd6', '#2ef0c6'], preview: ['#262c4d', '#0d1024', '#05060f'],
  },
  {
    id: 'gold', name: 'Golden Luxe', price: 980, icon: 'gem', desc: 'Gold tiles on burgundy velvet. For players who have everything.',
    vars: { '--bg': '#120608', '--bg2': '#2a0f14', '--primary': '#c9941a', '--primary2': '#8a5e0a', '--primary-side': '#5a3a00', '--accent': '#ffd166', '--accent2': '#ff6b6b', '--star': '#ffe08a', '--card1': '#3a1a22', '--card2': '#1a080c' },
    cardBorder: '#ffd166', // golden
    tile: ['#ffe08a', '#c9941a'], chev: '#3a2300', board: '#2a0f14', drift: 'gem', blobs: ['#c9941a', '#ff6b6b'], preview: ['#ffe08a', '#c9941a', '#2a0f14'],
  },
];

export function themeById(id) {
  return THEMES.find(t => t.id === id) || THEMES[0];
}
