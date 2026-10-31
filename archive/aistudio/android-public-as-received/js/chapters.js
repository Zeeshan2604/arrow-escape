// 10 chapters x 20 levels. Each chapter introduces one idea and a fresh palette.
export const LEVELS_PER_CHAPTER = 20;

// Mechanic rates are probabilities per eligible arrow.
//   ice   - frozen arrow, first tap cracks the ice
//   stone - fixed obstacles (count)
//   lock  - locked arrows; a golden key arrow unlocks them all
//   link  - linked pairs; firing one fires its partner for free
//   spin  - spinner arrows rotate 90° when tapped while blocked
//   fog   - hidden arrows reveal when a neighbour flies
export const CHAPTERS = [
  { name: 'Meadow', intro: 'Tap an arrow with a clear path.', colors: ['#5ee29a', '#2bb673'], board: '#16213f', bg: '#1a2a4a',
    baseBg: '#0b1f14', depthBg: '#163825', glow1: 'rgba(94,226,154,0.25)', glow2: 'rgba(255,209,102,0.18)',
    size: [3, 5], density: [0.35, 0.70], slack: 0, bias: 0.85 },
  { name: 'Ocean', intro: 'Bigger boards, tighter moves.', colors: ['#5ad1ff', '#2a7fff'], board: '#13224a', bg: '#13305e',
    baseBg: '#051628', depthBg: '#0e2f50', glow1: 'rgba(90,209,255,0.26)', glow2: 'rgba(42,127,255,0.20)',
    size: [5, 6], density: [0.60, 0.74], slack: 0, bias: 1.0,
    mech: { icon: 'wave', title: 'Welcome to Ocean', text: 'Boards get bigger and spare moves get fewer. Look for arrows pointing straight off the edge.' } },
  { name: 'Frost', intro: 'Frozen arrows take two taps.', colors: ['#b9e6ff', '#7cc3ff'], board: '#15264f', bg: '#1d3a66',
    baseBg: '#091c2e', depthBg: '#153655', glow1: 'rgba(185,230,255,0.24)', glow2: 'rgba(124,195,255,0.18)',
    size: [6, 7], density: [0.65, 0.75], slack: 0, bias: 1.1, ice: 0.18,
    mech: { icon: 'snow', title: 'Frozen Arrows', text: 'Icy arrows need two taps: the first cracks the ice, the second fires the arrow. Cracking ice costs a move but is never a mistake.' } },
  { name: 'Canyon', intro: 'Stones never move. Plan around them.', colors: ['#ffb36b', '#ff7f3f'], board: '#2a1d3a', bg: '#3a2446',
    baseBg: '#210e14', depthBg: '#3d1822', glow1: 'rgba(255,179,107,0.24)', glow2: 'rgba(255,127,63,0.18)',
    size: [7, 7], density: [0.62, 0.74], slack: 0, bias: 1.2, ice: 0.12, stone: 2,
    mech: { icon: 'rock', title: 'Stones', text: 'Stones block arrows and can never be removed. Any arrow pointing at a stone is stuck for good, so clear around them.' } },
  { name: 'Candy', intro: 'Locked arrows need a key.', colors: ['#ff8fd0', '#ff5aa5'], board: '#2b1840', bg: '#3b1f52',
    baseBg: '#220828', depthBg: '#44114f', glow1: 'rgba(255,143,208,0.24)', glow2: 'rgba(255,90,165,0.18)',
    size: [7, 8], density: [0.64, 0.76], slack: 0, bias: 1.4, ice: 0.12, stone: 2, lock: 0.22,
    mech: { icon: 'key', title: 'Keys & Locks', text: 'Locked arrows cannot be tapped. Fire the golden key arrow and every lock on the board opens.' } },
  { name: 'Jungle', intro: 'Linked arrows fly together.', colors: ['#a8ff6b', '#5ec93d'], board: '#12301f', bg: '#17402a',
    baseBg: '#081c10', depthBg: '#13391f', glow1: 'rgba(168,255,107,0.24)', glow2: 'rgba(94,201,61,0.18)',
    size: [8, 8], density: [0.68, 0.78], slack: 0, bias: 1.6, ice: 0.12, stone: 2, lock: 0.12, link: 0.16,
    mech: { icon: 'link', title: 'Linked Arrows', text: 'Arrows with the same number are linked. Fire one and its partner fires too, for free, if its path is clear.' } },
  { name: 'Lava', intro: 'Spinners turn when blocked.', colors: ['#ff6b6b', '#ff3d3d'], board: '#331117', bg: '#4a1820',
    baseBg: '#220609', depthBg: '#460d13', glow1: 'rgba(255,107,107,0.26)', glow2: 'rgba(255,61,61,0.20)',
    size: [8, 8], density: [0.7, 0.8], slack: 0, bias: 1.8, ice: 0.12, stone: 3, lock: 0.1, link: 0.1, spin: 0.16,
    mech: { icon: 'rotate', title: 'Spinners', text: 'A spinner that is blocked rotates a quarter turn instead of bouncing. It costs a move but not a star. Use it to find a way out.' } },
  { name: 'Night', intro: 'Hidden arrows reveal when a neighbour flies.', colors: ['#c3b5ff', '#8f7bff'], board: '#0d1030', bg: '#171a45',
    baseBg: '#090a21', depthBg: '#151640', glow1: 'rgba(195,181,255,0.24)', glow2: 'rgba(143,123,255,0.18)',
    size: [8, 8], density: [0.72, 0.82], slack: 0, bias: 2.0, ice: 0.12, stone: 3, lock: 0.1, link: 0.1, spin: 0.1, fog: 0.22,
    mech: { icon: 'question', title: 'Hidden Arrows', text: 'Some arrows are hidden in the dark. Fire an arrow next to them to reveal which way they point. Tapping blind is a gamble.' } },
  { name: 'Neon', intro: 'Everything at once. Every tap counts.', colors: ['#7bffea', '#2ef0c6'], board: '#0a1f2a', bg: '#0f2f3a',
    baseBg: '#031016', depthBg: '#09212b', glow1: 'rgba(123,255,234,0.26)', glow2: 'rgba(46,240,198,0.20)',
    size: [8, 8], density: [0.76, 0.85], slack: 0, bias: 2.2, ice: 0.14, stone: 4, lock: 0.12, link: 0.12, spin: 0.12, fog: 0.16,
    mech: { icon: 'bolt', title: 'Neon', text: 'All mechanics together and strictly minimal moves. Take your time: there is no timer, only your taps.' } },
  { name: 'Galaxy', intro: 'The final frontier.', colors: ['#ffd166', '#ff9f1c'], board: '#161033', bg: '#231744',
    baseBg: '#110922', depthBg: '#29134d', glow1: 'rgba(255,209,102,0.24)', glow2: 'rgba(255,159,28,0.20)',
    size: [8, 8], density: [0.8, 0.88], slack: 0, bias: 2.5, ice: 0.16, stone: 5, lock: 0.14, link: 0.14, spin: 0.14, fog: 0.2,
    mech: { icon: 'planet', title: 'Galaxy', text: 'Full boards, minimal moves. Clear all twenty to finish the game. Good luck, pilot.' } },
];

export const TOTAL_LEVELS = CHAPTERS.length * LEVELS_PER_CHAPTER;

export function chapterOf(level) {
  return Math.min(CHAPTERS.length - 1, Math.floor((level - 1) / LEVELS_PER_CHAPTER));
}
export function indexInChapter(level) {
  return (level - 1) % LEVELS_PER_CHAPTER;
}
