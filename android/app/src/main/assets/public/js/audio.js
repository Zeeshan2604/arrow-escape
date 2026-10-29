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
// Each mood: chord progression (Hz), bar length, arpeggio scale and energy.
const MOODS = [
  { name: 'calm',   bar: 2.6, chords: [[220.00, 261.63, 329.63], [174.61, 220.00, 261.63], [261.63, 329.63, 392.00], [196.00, 246.94, 293.66]], scale: [0, 3, 5, 7, 10, 12], notes: 4, shaker: false, pad: 0.1 },
  { name: 'cool',   bar: 2.5, chords: [[146.83, 174.61, 220.00], [116.54, 146.83, 174.61], [174.61, 220.00, 261.63], [130.81, 164.81, 196.00]], scale: [0, 2, 3, 7, 10, 12], notes: 4, shaker: false, pad: 0.1 },
  { name: 'bright', bar: 2.2, chords: [[261.63, 329.63, 392.00], [196.00, 246.94, 293.66], [220.00, 261.63, 329.63], [174.61, 220.00, 261.63]], scale: [0, 2, 4, 7, 9, 12], notes: 8, shaker: true,  pad: 0.09 },
  { name: 'dark',   bar: 2.4, chords: [[164.81, 196.00, 246.94], [130.81, 164.81, 196.00], [196.00, 246.94, 293.66], [146.83, 185.00, 220.00]], scale: [0, 3, 5, 6, 7, 10], notes: 8, shaker: true,  pad: 0.11 },
  { name: 'space',  bar: 2.8, chords: [[174.61, 207.65, 261.63], [138.59, 174.61, 207.65], [207.65, 261.63, 311.13], [155.56, 196.00, 233.08]], scale: [0, 2, 3, 7, 8, 12], notes: 4, shaker: true,  pad: 0.12 },
];

let bus = null, timer = null, nextBar = 0, barIx = 0, mood = MOODS[0], playing = false;

function pad(chord, t, dur, level) {
  const c = getCtx();
  const g = c.createGain(); g.connect(bus);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(level, t + 0.7);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  chord.forEach(f => {
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100;
    o.connect(lp).connect(g); o.start(t); o.stop(t + dur + 0.1);
  });
  // soft bass an octave below the root
  const b = c.createOscillator(), bg = c.createGain();
  b.type = 'sine'; b.frequency.value = chord[0] / 2; b.connect(bg).connect(bus);
  bg.gain.setValueAtTime(0.0001, t); bg.gain.linearRampToValueAtTime(0.08, t + 0.1);
  bg.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.9); b.start(t); b.stop(t + dur);
}

function arp(root, t, m) {
  const c = getCtx();
  for (let i = 0; i < m.notes; i++) {
    const step = m.scale[(barIx * 2 + i) % m.scale.length];
    const f = root * 2 * Math.pow(2, step / 12);
    const tt = t + i * (m.bar / m.notes);
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; o.frequency.value = f; o.connect(g).connect(bus);
    g.gain.setValueAtTime(0.0001, tt);
    g.gain.linearRampToValueAtTime(m.notes === 8 ? 0.04 : 0.05, tt + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.5);
    o.start(tt); o.stop(tt + 0.55);
  }
}

function shaker(t, m) {
  const c = getCtx();
  const n = 8, len = 0.05;
  for (let i = 0; i < n; i++) {
    const tt = t + i * (m.bar / n);
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * len), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / d.length);
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6000;
    const g = c.createGain(); g.gain.value = i % 2 ? 0.012 : 0.022;
    s.connect(f).connect(g).connect(bus); s.start(tt);
  }
}

function scheduler() {
  const c = getCtx();
  if (!c || !musicOn || !playing) { timer = null; return; }
  while (nextBar < c.currentTime + 0.6) {
    const m = mood;
    const chord = m.chords[barIx % m.chords.length];
    pad(chord, nextBar, m.bar, m.pad);
    arp(chord[0], nextBar, m);
    if (m.shaker) shaker(nextBar, m);
    barIx++; nextBar += m.bar;
  }
  timer = setTimeout(scheduler, 130);
}

export const Music = {
  setEnabled(v) { musicOn = v; if (!v) Music.stop(); },
  isEnabled() { return musicOn; },
  isPlaying() { return playing; },
  // moodIndex 0..4; chapters map to moods in main.js
  start(moodIndex = 0) {
    mood = MOODS[Math.max(0, Math.min(MOODS.length - 1, moodIndex))];
    const c = getCtx(); if (!c || !musicOn) return;
    if (!bus) { bus = c.createGain(); bus.connect(c.destination); }
    playing = true;
    bus.gain.cancelScheduledValues(c.currentTime);
    bus.gain.setTargetAtTime(0.42, c.currentTime, 0.6);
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
    bus.gain.setTargetAtTime(0.12, t, 0.1);
    bus.gain.setTargetAtTime(0.42, t + seconds, 0.8);
  },
};
