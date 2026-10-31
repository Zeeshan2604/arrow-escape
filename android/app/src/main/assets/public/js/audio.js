// Synthesized audio: sound effects + procedural background music.
// No audio files, instant load, works offline. Same approach as the water-sort game.

let ctx = null;
let sfxOn = true;
let musicOn = true;

function getCtx() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
const ac = () => (sfxOn ? getCtx() : null);

// ---------- sound effect primitives ----------
function tone({ freq = 440, to = null, type = 'sine', dur = 0.12, gain = 0.25, delay = 0 }) {
  const a = ac(); if (!a) return;
  try {
    const t0 = a.currentTime + delay;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(a.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  } catch (e) { /* no audio */ }
}

function noise(dur = 0.15, gain = 0.12, hp = 1200, delay = 0) {
  const a = ac(); if (!a) return;
  try {
    const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = a.createBufferSource(); s.buffer = buf;
    const g = a.createGain(); g.gain.value = gain;
    const f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + delay);
  } catch (e) { /* no audio */ }
}

export const Sound = {
  setEnabled(v) { sfxOn = v; },
  isEnabled() { return sfxOn; },
  unlock() { getCtx(); },

  // UI
  tap() { tone({ freq: 620, type: 'square', dur: 0.04, gain: 0.06 }); tone({ freq: 880, type: 'square', dur: 0.04, gain: 0.04, delay: 0.03 }); },
  swoosh() { tone({ freq: 300, to: 900, type: 'triangle', dur: 0.14, gain: 0.05 }); },

  // gameplay
  fly(combo = 1) {
    const base = 520 * Math.pow(1.06, Math.min(12, combo - 1));
    tone({ freq: base, to: base * 2.2, type: 'triangle', dur: 0.16, gain: 0.22 });
    tone({ freq: base * 2, to: base * 3, type: 'sine', dur: 0.1, gain: 0.06, delay: 0.02 });
    noise(0.09, 0.06, 2500);
  },
  link() { tone({ freq: 900, to: 1500, type: 'sine', dur: 0.12, gain: 0.14, delay: 0.05 }); },
  blocked() { tone({ freq: 160, to: 90, type: 'square', dur: 0.18, gain: 0.18 }); tone({ freq: 120, type: 'sawtooth', dur: 0.16, gain: 0.07, delay: 0.02 }); },
  locked() { tone({ freq: 220, type: 'square', dur: 0.06, gain: 0.1 }); tone({ freq: 220, type: 'square', dur: 0.06, gain: 0.1, delay: 0.09 }); },
  unlockAll() { [660, 880, 1320].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.18, gain: 0.18, delay: i * 0.07 })); },
  spin() { tone({ freq: 300, to: 700, type: 'sawtooth', dur: 0.14, gain: 0.08 }); noise(0.1, 0.04, 800); },
  reveal() { tone({ freq: 1200, to: 1800, type: 'sine', dur: 0.14, gain: 0.1 }); },
  ice() { noise(0.12, 0.14); tone({ freq: 1800, to: 900, type: 'sine', dur: 0.1, gain: 0.12 }); },
  portal() {
    tone({ freq: 440, to: 880, type: 'sine', dur: 0.16, gain: 0.18 });
    tone({ freq: 880, to: 1760, type: 'triangle', dur: 0.18, gain: 0.15, delay: 0.08 });
  },
  boom() {
    tone({ freq: 170, to: 32, type: 'sawtooth', dur: 0.38, gain: 0.35 });
    tone({ freq: 85, to: 24, type: 'sine', dur: 0.48, gain: 0.42 });
    noise(0.32, 0.28, 380);
  },
  rockBreak() {
    noise(0.24, 0.26, 600);
    tone({ freq: 260, to: 80, type: 'square', dur: 0.18, gain: 0.2, delay: 0.02 });
    noise(0.16, 0.18, 1200, 0.05);
  },
  shatter() {
    noise(0.2, 0.22, 1000);
    tone({ freq: 480, to: 140, type: 'sawtooth', dur: 0.16, gain: 0.18, delay: 0.02 });
  },
  // ice next to a bomb melts: a soft hiss sliding down with a few drips
  melt() {
    noise(0.34, 0.14, 2600);
    tone({ freq: 1500, to: 300, type: 'sine', dur: 0.3, gain: 0.1 });
    [0.12, 0.2, 0.27].forEach((d, i) => tone({ freq: 1900 - i * 300, to: 1200 - i * 200, type: 'sine', dur: 0.05, gain: 0.07, delay: d }));
  },
  // a padlock blown open
  lockPop() {
    tone({ freq: 520, to: 260, type: 'square', dur: 0.07, gain: 0.14 });
    tone({ freq: 1040, to: 1560, type: 'triangle', dur: 0.12, gain: 0.1, delay: 0.06 });
  },
  // coming out of the second portal: the mirror of portal() (rising, brighter)
  portalOut() {
    tone({ freq: 1760, to: 880, type: 'triangle', dur: 0.14, gain: 0.12 });
    tone({ freq: 660, to: 1320, type: 'sine', dur: 0.2, gain: 0.16, delay: 0.06 });
    noise(0.08, 0.05, 3000, 0.04);
  },
  milestone() { [784, 988, 1175, 1568].forEach((f, i) => tone({ freq: f, type: 'square', dur: 0.1, gain: 0.08, delay: i * 0.05 })); },
  win() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => {
      tone({ freq: f, type: 'triangle', dur: 0.24, gain: 0.17, delay: i * 0.1 });
      tone({ freq: f / 2, type: 'sine', dur: 0.24, gain: 0.06, delay: i * 0.1 });
    });
  },
  lose() { [330, 262, 196].forEach((f, i) => tone({ freq: f, type: 'sawtooth', dur: 0.25, gain: 0.12, delay: i * 0.14 })); },
  star(i) { tone({ freq: 880 + i * 220, type: 'triangle', dur: 0.18, gain: 0.14 }); tone({ freq: 1760 + i * 440, type: 'sine', dur: 0.1, gain: 0.05, delay: 0.02 }); },
  coin(k = 0) { tone({ freq: 1400 + (k % 3) * 120, type: 'square', dur: 0.05, gain: 0.04 }); },
  trophy() { [660, 880, 1100, 1320].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.2, gain: 0.14, delay: i * 0.08 })); },
  buy() { tone({ freq: 900, to: 1400, type: 'sine', dur: 0.1, gain: 0.12 }); tone({ freq: 1400, type: 'square', dur: 0.05, gain: 0.04, delay: 0.1 }); },
};

// ---------- procedural background music ----------
// One short "song" per chapter, played by a tiny synth band: a pad, a bass, a
// lead playing a four-bar phrase (A A B A') and light percussion, all through
// a soft delay and a compressor. Each song picks a key, a scale, a chord
// progression, instruments and patterns that fit the chapter's world.
//
// Patterns are strings, one character per 16th note of a 4-beat bar:
//   perc  'x' hit, '.' rest        lead/bass: a digit is a scale degree offset
//   lead  '0'..'9' scale degree,  '-' rest, '=' hold (no new note)
//   bass  'r' root, '5' fifth, 'o' root an octave up, '.' rest
const NOTE = { C: 130.81, D: 146.83, E: 164.81, F: 174.61, G: 196.00, A: 220.00 };
const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11], pentMaj: [0, 2, 4, 7, 9], pentMin: [0, 3, 5, 7, 10], wholeish: [0, 2, 4, 6, 8, 10],
};
// chord: scale degrees (0-based) stacked from a root degree
const TRIAD = [0, 2, 4], SEVENTH = [0, 2, 4, 6], SUS = [0, 3, 4];

const SONGS = [
  // 0 Meadow: sunny marimba over a soft triangle pad, skipping along
  { key: NOTE.C, scale: 'major', bar: 2.4, prog: [0, 5, 3, 4], chord: TRIAD,
    pad: { type: 'triangle', level: 0.07, cutoff: 900 }, lead: { inst: 'marimba', level: 0.11, oct: 2 },
    phrase: ['0-2-4-7-4-2-0-==', '0-2-4-7-9-7-4-==', '4-5-7-9-7-5-4-2-', '7-4-2-0-==2-0-=='],
    bass: { type: 'triangle', level: 0.09, pattern: 'r...r...5...r...' },
    perc: { kick: '....', hat: '..x...x...x...x.', shaker: 'x.x.x.x.x.x.x.x.', level: 0.5 }, delay: { time: 0.3, fb: 0.22 } },
  // 1 Ocean: slow lydian swell, bell arpeggios with a long echo, no drums
  { key: NOTE.F, scale: 'lydian', bar: 3.0, prog: [0, 1, 4, 0], chord: SEVENTH,
    pad: { type: 'sine', level: 0.1, cutoff: 700 }, lead: { inst: 'bell', level: 0.07, oct: 2 },
    phrase: ['0=2=4=6=7=6=4=2=', '0=2=4=7=9=7=4=2=', '2=4=6=9=7=6=4=0=', '4=2=0=----------'],
    bass: { type: 'sine', level: 0.09, pattern: 'r.......5.......' },
    perc: { kick: '', hat: '', shaker: 'x.......x.......', level: 0.3 }, delay: { time: 0.42, fb: 0.4 } },
  // 2 Frost: glassy bells, sparse, lots of air
  { key: NOTE.D, scale: 'minor', bar: 2.7, prog: [0, 5, 2, 6], chord: TRIAD,
    pad: { type: 'triangle', level: 0.05, cutoff: 1400 }, lead: { inst: 'glass', level: 0.08, oct: 3 },
    phrase: ['0---4---7---4---', '2---5---9---5---', '0---2---4---7---', '9---7---4---2---'],
    bass: { type: 'sine', level: 0.07, pattern: 'r.......r.......' },
    perc: { kick: '', hat: '....x.......x...', shaker: '', level: 0.35 }, delay: { time: 0.36, fb: 0.35 } },
  // 3 Canyon: dusty plucked guitar in dorian, walking bass, a slow stomp
  { key: NOTE.E, scale: 'dorian', bar: 2.6, prog: [0, 3, 0, 6], chord: SUS,
    pad: { type: 'sawtooth', level: 0.03, cutoff: 500 }, lead: { inst: 'pluck', level: 0.1, oct: 1 },
    phrase: ['0-2-3-0-5-3-2-0-', '0-2-3-5-7-5-3-2-', '5-3-2-0-2-3-5-7-', '0-==3-==2-==0-=='],
    bass: { type: 'triangle', level: 0.1, pattern: 'r...5...o...5...' },
    perc: { kick: 'x.......x.......', hat: '', shaker: '..x...x...x...x.', level: 0.5 }, delay: { time: 0.26, fb: 0.18 } },
  // 4 Candy: bouncy chiptune, fast, major, lots of hats
  { key: NOTE.G, scale: 'major', bar: 2.0, prog: [0, 5, 3, 4], chord: TRIAD,
    pad: { type: 'square', level: 0.025, cutoff: 1200 }, lead: { inst: 'chip', level: 0.07, oct: 2 },
    phrase: ['0247-4-20247-4-2', '0247-9-70247-9-7', '4579-7-54579-7-5', '7420-==-2420-==-'],
    bass: { type: 'square', level: 0.05, pattern: 'r.o.r.o.5.o.5.o.' },
    perc: { kick: 'x...x...x...x...', hat: 'x.x.x.x.x.x.x.x.', shaker: '', level: 0.55 }, delay: { time: 0.25, fb: 0.15 } },
  // 5 Jungle: syncopated marimba over hand percussion, minor pentatonic
  { key: NOTE.A, scale: 'pentMin', bar: 2.3, prog: [0, 0, 3, 0], chord: TRIAD,
    pad: { type: 'triangle', level: 0.04, cutoff: 800 }, lead: { inst: 'marimba', level: 0.1, oct: 2 },
    phrase: ['0-2--3-0--4-3-2-', '0-2--3-0--5-4-3-', '3-4--5-3--2-0---', '0---2-0-==------'],
    bass: { type: 'triangle', level: 0.1, pattern: 'r..r..5.r..r..o.' },
    perc: { kick: 'x..x..x.x..x..x.', hat: '..x...x...x...x.', shaker: 'x.xxx.xxx.xxx.xx', level: 0.6 }, delay: { time: 0.23, fb: 0.2 } },
  // 6 Lava: low pulsing saw, heavy stomp, a rare brooding lead
  { key: NOTE.C, scale: 'minor', bar: 2.4, prog: [0, 0, 5, 6], chord: TRIAD,
    pad: { type: 'sawtooth', level: 0.045, cutoff: 420 }, lead: { inst: 'pluck', level: 0.08, oct: 1 },
    phrase: ['0---------------', '0---2---3---2---', '5---4---3---2---', '0-------0-=-----'],
    bass: { type: 'sawtooth', level: 0.07, pattern: 'r.r.r.r.r.r.r.r.' },
    perc: { kick: 'x...x...x...x.x.', hat: '', shaker: '', level: 0.65 }, delay: { time: 0.3, fb: 0.2 } },
  // 7 Night: music-box lullaby, very soft, no drums
  { key: NOTE.E, scale: 'minor', bar: 3.1, prog: [0, 5, 2, 4], chord: SEVENTH,
    pad: { type: 'sine', level: 0.06, cutoff: 600 }, lead: { inst: 'glass', level: 0.07, oct: 3 },
    phrase: ['0=2=4===2=0=----', '0=2=4===7=6=----', '4=6=7===6=4=2=--', '0=======--------'],
    bass: { type: 'sine', level: 0.07, pattern: 'r...............' },
    perc: { kick: '', hat: '', shaker: '', level: 0 }, delay: { time: 0.45, fb: 0.42 } },
  // 8 Neon: synthwave, square 16th arps, saw pad, four-on-the-floor
  { key: NOTE.A, scale: 'minor', bar: 2.0, prog: [0, 5, 3, 6], chord: TRIAD,
    pad: { type: 'sawtooth', level: 0.04, cutoff: 900 }, lead: { inst: 'chip', level: 0.06, oct: 2 },
    phrase: ['0247024702470247', '0247024702470247', '2579257925792579', '0247-7-4-2-0----'],
    bass: { type: 'square', level: 0.06, pattern: 'r.r.r.r.r.r.r.r.' },
    perc: { kick: 'x...x...x...x...', hat: '..x...x...x...x.', shaker: '', level: 0.6 }, delay: { time: 0.25, fb: 0.3 } },
  // 9 Galaxy: wide detuned lydian pads, a slow singing lead, shimmer
  { key: NOTE.C, scale: 'lydian', bar: 3.4, prog: [0, 1, 4, 3], chord: SEVENTH,
    pad: { type: 'triangle', level: 0.09, cutoff: 1000, detune: 7 }, lead: { inst: 'voice', level: 0.07, oct: 2 },
    phrase: ['0=======4=======', '2=======6=======', '7=======6===4===', '2=======0======='],
    bass: { type: 'sine', level: 0.08, pattern: 'r.......r.......' },
    perc: { kick: '', hat: '......x.......x.', shaker: '', level: 0.3 }, delay: { time: 0.5, fb: 0.45 } },
];

let bus = null, delaySend = null, timer = null, nextBar = 0, barIx = 0, song = SONGS[0], playing = false;

function degreeHz(s, degree, oct = 0) {
  const sc = SCALES[s.scale];
  const o = Math.floor(degree / sc.length), d = ((degree % sc.length) + sc.length) % sc.length;
  return s.key * Math.pow(2, (sc[d] + 12 * (o + oct)) / 12);
}

// a single synth voice with a few timbres
function voice(inst, f, t, dur, level) {
  const c = getCtx();
  const g = c.createGain(); g.connect(bus); g.connect(delaySend);
  const o = c.createOscillator();
  let type = 'sine', attack = 0.01, release = dur, partial = 0, partialLvl = 0, vib = 0;
  if (inst === 'marimba') { type = 'sine'; release = Math.min(dur, 0.45); partial = 4; partialLvl = 0.25; }
  else if (inst === 'bell') { type = 'sine'; release = Math.min(dur * 1.6, 1.4); partial = 2.76; partialLvl = 0.3; }
  else if (inst === 'glass') { type = 'sine'; release = Math.min(dur * 1.8, 1.6); partial = 3; partialLvl = 0.18; }
  else if (inst === 'pluck') { type = 'sawtooth'; release = Math.min(dur, 0.5); }
  else if (inst === 'chip') { type = 'square'; release = Math.min(dur, 0.18); }
  else if (inst === 'voice') { type = 'sine'; attack = 0.35; release = dur; vib = 1; }
  o.type = type; o.frequency.value = f;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = inst === 'pluck' ? 1800 : inst === 'chip' ? 2600 : 5000;
  if (inst === 'pluck') lp.frequency.exponentialRampToValueAtTime(500, t + release);
  o.connect(lp).connect(g);
  if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5; lg.gain.value = f * 0.012; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur + 0.1); }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(level, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + release);
  o.start(t); o.stop(t + attack + release + 0.05);
  if (partial) {
    const p = c.createOscillator(), pg = c.createGain();
    p.type = 'sine'; p.frequency.value = f * partial; p.connect(pg).connect(g);
    pg.gain.setValueAtTime(partialLvl, t); pg.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(release, 0.25));
    p.start(t); p.stop(t + 0.3);
  }
}

function playPad(s, chordRoot, t) {
  const c = getCtx();
  const g = c.createGain(); g.connect(bus);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(s.pad.level, t + 0.6);
  g.gain.linearRampToValueAtTime(0.0001, t + s.bar + 0.2);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass';
  lp.frequency.setValueAtTime(s.pad.cutoff * 0.7, t); lp.frequency.linearRampToValueAtTime(s.pad.cutoff, t + s.bar / 2); lp.frequency.linearRampToValueAtTime(s.pad.cutoff * 0.7, t + s.bar);
  lp.connect(g);
  s.chord.forEach((iv, k) => {
    const f = degreeHz(s, chordRoot + iv, 1);
    [-1, 1].forEach(side => {
      const o = c.createOscillator(); o.type = s.pad.type; o.frequency.value = f; o.detune.value = side * (s.pad.detune || 3) + k;
      o.connect(lp); o.start(t); o.stop(t + s.bar + 0.3);
    });
  });
}

function playBass(s, chordRoot, t) {
  const step = s.bar / 16;
  for (let i = 0; i < 16; i++) {
    const ch = s.bass.pattern[i];
    if (!ch || ch === '.') continue;
    const deg = ch === '5' ? chordRoot + 4 : chordRoot;
    const f = degreeHz(s, deg, ch === 'o' ? 0 : -1);
    const c = getCtx(), o = c.createOscillator(), g = c.createGain();
    o.type = s.bass.type; o.frequency.value = f;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
    o.connect(lp).connect(g).connect(bus);
    const tt = t + i * step, dur = Math.min(step * 3, 0.5);
    g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(s.bass.level, tt + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, tt + dur);
    o.start(tt); o.stop(tt + dur + 0.05);
  }
}

function playLead(s, chordRoot, t) {
  const pat = s.phrase[barIx % s.phrase.length];
  const step = s.bar / 16;
  for (let i = 0; i < 16; i++) {
    const ch = pat[i];
    if (!ch || ch === '-' || ch === '=') continue;
    let len = 1; while (pat[i + len] === '=') len++;
    const deg = chordRoot + parseInt(ch, 10);
    voice(s.lead.inst, degreeHz(s, deg, s.lead.oct), t + i * step, step * len * 0.95, s.lead.level);
  }
}

function hitNoise(t, dur, hp, level) {
  const c = getCtx();
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / d.length, 2);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
  const g = c.createGain(); g.gain.value = level;
  src.connect(f).connect(g).connect(bus); src.start(t);
}
function playPerc(s, t) {
  const step = s.bar / 16, lv = s.perc.level;
  if (!lv) return;
  const c = getCtx();
  for (let i = 0; i < 16; i++) {
    const tt = t + i * step;
    if (s.perc.kick[i] === 'x') {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(150, tt); o.frequency.exponentialRampToValueAtTime(45, tt + 0.14);
      g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(0.16 * lv, tt + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.22);
      o.connect(g).connect(bus); o.start(tt); o.stop(tt + 0.25);
    }
    if (s.perc.hat[i] === 'x') hitNoise(tt, 0.05, 7000, 0.03 * lv);
    if (s.perc.shaker[i] === 'x') hitNoise(tt, 0.08, 4500, (i % 4 === 0 ? 0.028 : 0.016) * lv);
  }
}

function scheduler() {
  const c = getCtx();
  if (!c || !musicOn || !playing) { timer = null; return; }
  while (nextBar < c.currentTime + 0.7) {
    const s = song;
    const chordRoot = s.prog[barIx % s.prog.length];
    playPad(s, chordRoot, nextBar);
    playBass(s, chordRoot, nextBar);
    playLead(s, chordRoot, nextBar);
    playPerc(s, nextBar);
    barIx++; nextBar += s.bar;
  }
  timer = setTimeout(scheduler, 150);
}

function ensureBus() {
  const c = getCtx(); if (!c) return null;
  if (!bus) {
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 18; comp.ratio.value = 4; comp.attack.value = 0.01; comp.release.value = 0.25;
    bus = c.createGain(); bus.connect(comp).connect(c.destination);
    // soft echo, fed by the lead voices only
    delaySend = c.createGain(); delaySend.gain.value = 0.35;
    const dl = c.createDelay(1.0), fb = c.createGain(), tone = c.createBiquadFilter();
    dl.delayTime.value = 0.3; fb.gain.value = 0.25; tone.type = 'lowpass'; tone.frequency.value = 2200;
    delaySend.connect(dl); dl.connect(tone); tone.connect(fb); fb.connect(dl); tone.connect(bus);
    bus._delay = dl; bus._fb = fb;
  }
  return c;
}

export const Music = {
  setEnabled(v) { musicOn = v; if (!v) Music.stop(); },
  isEnabled() { return musicOn; },
  isPlaying() { return playing; },
  // one song per chapter (0..9)
  start(songIndex = 0) {
    const next = SONGS[Math.max(0, Math.min(SONGS.length - 1, songIndex))];
    const c = ensureBus(); if (!c || !musicOn) return;
    if (next !== song) { song = next; barIx = 0; nextBar = 0; }
    bus._delay.delayTime.setTargetAtTime(song.delay.time, c.currentTime, 0.2);
    bus._fb.gain.setTargetAtTime(song.delay.fb, c.currentTime, 0.2);
    playing = true;
    bus.gain.cancelScheduledValues(c.currentTime);
    bus.gain.setTargetAtTime(0.5, c.currentTime, 0.6);
    if (nextBar < c.currentTime) nextBar = c.currentTime + 0.1;
    if (!timer) scheduler();
  },
  stop() {
    playing = false;
    if (bus && ctx) bus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3);
    if (timer) { clearTimeout(timer); timer = null; }
  },
  // Lower the music briefly so a jingle can be heard.
  duck(seconds = 2) {
    if (!bus || !ctx || !playing) return;
    const t = ctx.currentTime;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setTargetAtTime(0.14, t, 0.1);
    bus.gain.setTargetAtTime(0.5, t + seconds, 0.8);
  },
};
