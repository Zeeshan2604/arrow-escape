// 10 chapters x 20 levels. Chapter 1 teaches every mechanic one at a time
// (see FIRST_LEVEL in levelgen.js); each later chapter has a signature
// mechanic at full strength and mixes in the others.
export const LEVELS_PER_CHAPTER = 20;

// Mechanic rates are probabilities per eligible arrow (see levelgen.js):
//   ice    - frozen arrow, first tap cracks the ice
//   stone  - fixed obstacles (count)
//   lock   - locked arrows; a golden key arrow unlocks them all
//   bomb   - bomb arrows blast the 3x3 around them when they fly
//   spin   - spinner arrows rotate 90° when tapped while blocked
//   fog    - hidden arrows reveal when a neighbour flies
//   portal - a pair of warp gates that arrows fly through
//   bonus  - numbered arrows that refund +1/+2 moves
// The move budget is strict from level 5 on (levelgen.js slackFor): a level
// gives exactly the taps a perfect run needs, so every blocked tap matters.
export const CHAPTERS = [
  { name: 'Meadow', intro: 'Tap an arrow with a clear path.', colors: ['#5ee29a', '#2bb673'], board: '#16213f', bg: '#1a2a4a',
    baseBg: '#0b1f14', depthBg: '#163825', glow1: 'rgba(94,226,154,0.25)', glow2: 'rgba(255,209,102,0.18)',
    size: [3, 6], density: [0.35, 0.62], bias: 0.6 },
  { name: 'Ocean', intro: 'Bigger boards, every tap counts.', colors: ['#5ad1ff', '#2a7fff'], board: '#13224a', bg: '#13305e',
    baseBg: '#051628', depthBg: '#0e2f50', glow1: 'rgba(90,209,255,0.26)', glow2: 'rgba(42,127,255,0.20)',
    size: [5, 6], density: [0.55, 0.68], bias: 1.0, ice: 0.08, stone: 1, bonus: 0.4,
    mech: { icon: 'wave', title: 'Welcome to Ocean', text: 'Boards grow and the move budget stays strict: exactly the taps a perfect run needs. Numbered arrows refund extra taps, so free them early. A little ice drifts in.' } },
  { name: 'Frost', intro: 'Frozen arrows take two taps.', colors: ['#b9e6ff', '#7cc3ff'], board: '#15264f', bg: '#1d3a66',
    baseBg: '#091c2e', depthBg: '#153655', glow1: 'rgba(185,230,255,0.24)', glow2: 'rgba(124,195,255,0.18)',
    size: [5, 6], density: [0.58, 0.70], bias: 1.1, ice: 0.26, stone: 1, bonus: 0.35,
    mech: { icon: 'snow', title: 'Deep Freeze', text: 'A quarter of the board is frozen. Each icy arrow needs two taps and the budget already counts them, so never waste a tap cracking ice you cannot fire yet.' } },
  { name: 'Canyon', intro: 'Stones never move. Plan around them.', colors: ['#ffb36b', '#ff7f3f'], board: '#2a1d3a', bg: '#3a2446',
    baseBg: '#210e14', depthBg: '#3d1822', glow1: 'rgba(255,179,107,0.24)', glow2: 'rgba(255,127,63,0.18)',
    size: [6, 7], density: [0.60, 0.72], bias: 1.2, ice: 0.08, stone: 3, lock: 0.10, bonus: 0.35,
    mech: { icon: 'rock', title: 'Stone Country', text: 'Up to three stones split every board. An arrow pointing at a stone is stuck until a Hammer breaks it, so read the paths before you tap. Keys and locks return.' } },
  { name: 'Candy', intro: 'Locked arrows need a key.', colors: ['#ff8fd0', '#ff5aa5'], board: '#2b1840', bg: '#3b1f52',
    baseBg: '#220828', depthBg: '#44114f', glow1: 'rgba(255,143,208,0.24)', glow2: 'rgba(255,90,165,0.18)',
    size: [6, 7], density: [0.64, 0.75], bias: 1.4, ice: 0.08, stone: 2, lock: 0.26, bomb: 0.10, bonus: 0.35,
    mech: { icon: 'key', title: 'Keys & Locks', text: 'Most boards hide a golden key behind other arrows. Locked arrows cannot be tapped until it flies, so dig the key out first. Watch for the odd bomb.' } },
  { name: 'Jungle', intro: 'Bomb arrows blast their neighbours.', colors: ['#a8ff6b', '#5ec93d'], board: '#12301f', bg: '#17402a',
    baseBg: '#081c10', depthBg: '#13391f', glow1: 'rgba(168,255,107,0.24)', glow2: 'rgba(94,201,61,0.18)',
    size: [7, 7], density: [0.66, 0.76], bias: 1.6, ice: 0.10, stone: 2, lock: 0.10, bomb: 0.30, spin: 0.08, bonus: 0.35,
    mech: { icon: 'bomb', title: 'Bomb Arrows', text: 'Bombs blast the 3x3 around them when they fly: plain arrows are cleared, ice shatters, hidden arrows show and locks pop open. Fired at the right moment a bomb saves you several taps.' } },
  { name: 'Lava', intro: 'Spinners turn when blocked.', colors: ['#ff6b6b', '#ff3d3d'], board: '#331117', bg: '#4a1820',
    baseBg: '#220609', depthBg: '#460d13', glow1: 'rgba(255,107,107,0.26)', glow2: 'rgba(255,61,61,0.20)',
    size: [7, 8], density: [0.70, 0.80], bias: 1.8, ice: 0.10, stone: 3, lock: 0.10, bomb: 0.12, spin: 0.22, fog: 0.06, bonus: 0.3,
    mech: { icon: 'rotate', title: 'Spinner Fields', text: 'Blocked spinners rotate a quarter turn instead of bouncing. A turn still costs a move and the budget is strict, so only spin when it opens a path.' } },
  { name: 'Night', intro: 'Hidden arrows reveal when a neighbour flies.', colors: ['#c3b5ff', '#8f7bff'], board: '#0d1030', bg: '#171a45',
    baseBg: '#090a21', depthBg: '#151640', glow1: 'rgba(195,181,255,0.24)', glow2: 'rgba(143,123,255,0.18)',
    size: [8, 8], density: [0.72, 0.82], bias: 2.0, ice: 0.10, stone: 3, lock: 0.10, bomb: 0.12, spin: 0.10, fog: 0.26, bonus: 0.3,
    mech: { icon: 'question', title: 'Into the Dark', text: 'A quarter of the arrows are hidden. Fire a neighbour to reveal one; tapping blind is a gamble you cannot afford on a strict budget.' } },
  { name: 'Neon', intro: 'Warp portals bend every path.', colors: ['#7bffea', '#2ef0c6'], board: '#0a1f2a', bg: '#0f2f3a',
    baseBg: '#031016', depthBg: '#09212b', glow1: 'rgba(123,255,234,0.26)', glow2: 'rgba(46,240,198,0.20)',
    size: [8, 8], density: [0.76, 0.85], bias: 2.2, ice: 0.12, stone: 3, lock: 0.12, bomb: 0.12, spin: 0.10, fog: 0.14, portal: 1, bonus: 0.3,
    mech: { icon: 'portal', title: 'Warp Grid', text: 'Every board has a portal pair. An arrow flying into one gate comes out of its twin and keeps going, so trace the whole path before you tap.' } },
  { name: 'Galaxy', intro: 'The final frontier.', colors: ['#ffd166', '#ff9f1c'], board: '#161033', bg: '#231744',
    baseBg: '#110922', depthBg: '#29134d', glow1: 'rgba(255,209,102,0.24)', glow2: 'rgba(255,159,28,0.20)',
    size: [8, 8], density: [0.80, 0.88], bias: 2.5, ice: 0.16, stone: 4, lock: 0.14, bomb: 0.16, spin: 0.14, fog: 0.20, portal: 1, bonus: 0.25,
    mech: { icon: 'planet', title: 'Galaxy', text: 'Everything at once, no spare moves, and a boss core every ten levels. Clear all twenty to finish the game. Good luck, pilot.' } },
];

export const TOTAL_LEVELS = CHAPTERS.length * LEVELS_PER_CHAPTER;

export function chapterOf(level) {
  return Math.min(CHAPTERS.length - 1, Math.floor((level - 1) / LEVELS_PER_CHAPTER));
}
export function indexInChapter(level) {
  return (level - 1) % LEVELS_PER_CHAPTER;
}
