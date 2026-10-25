const KEY = 'arrow-escape-save-v1';
export const START_COINS = 200;

const defaults = () => ({
  stars: {}, scores: {}, best: 1,
  sound: true, music: true, haptics: true,
  intros: {}, daily: {},
  coins: START_COINS,
  loginStreak: 0, bestLoginStreak: 0, lastLogin: null, claimed: {},
  winStreak: 0, bestWinStreak: 0,
  ach: {},
  stats: { levels: 0, perfect: 0, dailies: 0, playMs: 0, maxCombo: 0 },
  theme: 'classic', themes: { classic: true, ocean: true },   // free themes; the rest are bought
});

let state = null;

function load() {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    const d = defaults();
    state = raw ? { ...d, ...JSON.parse(raw) } : d;
    state.stats = { ...d.stats, ...(state.stats || {}) };
    state.themes = { classic: true, ocean: true, ...(state.themes || {}) };
    if (typeof state.coins !== 'number') state.coins = START_COINS;
  } catch (e) {
    state = defaults();
  }
  return state;
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage blocked */ }
}

export function shiftDate(key, days) {
  const d = new Date(key + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const Save = {
  get() { return load(); },
  commit() { save(); },
  starsFor(level) { return load().stars[level] || 0; },
  bestScore(level) { return load().scores[level] || 0; },
  totalStars() { return Object.values(load().stars).reduce((a, b) => a + b, 0); },
  completed() { return Object.keys(load().stars).length; },
  countStars(n) { return Object.values(load().stars).filter(s => s >= n).length; },
  unlocked() { return load().best; },
  recordWin(level, stars, score) {
    const s = load();
    s.stars[level] = Math.max(s.stars[level] || 0, stars);
    const newBest = score > (s.scores[level] || 0);
    if (newBest) s.scores[level] = score;
    s.best = Math.max(s.best, level + 1);
    save();
    return newBest;
  },
  setSound(v) { load().sound = v; save(); },
  setMusic(v) { load().music = v; save(); },
  setHaptics(v) { load().haptics = v; save(); },
  seenIntro(chapter) { return !!load().intros[chapter]; },
  markIntro(chapter) { load().intros[chapter] = true; save(); },
  reset() { state = defaults(); save(); },

  // ----- themes -----
  theme() { return load().theme || 'classic'; },
  ownsTheme(id) { return !!load().themes[id]; },
  setTheme(id) { load().theme = id; save(); },
  buyTheme(id, price) { const s = load(); if (s.themes[id]) return true; if (s.coins < price) return false; s.coins -= price; s.themes[id] = true; save(); return true; },

  // ----- coins -----
  coins() { return load().coins; },
  addCoins(n) { load().coins += n; save(); },
  spendCoins(n) { const s = load(); if (s.coins < n) return false; s.coins -= n; save(); return true; },

  // ----- daily challenge -----
  dailyResult(key) { return load().daily[key] || null; },
  recordDaily(key, stars, score) {
    const s = load();
    const prev = s.daily[key] || { stars: 0, score: 0 };
    const newBest = score > prev.score;
    s.daily[key] = { stars: Math.max(prev.stars, stars), score: Math.max(prev.score, score) };
    save();
    return newBest;
  },
  // Consecutive daily challenges completed, ending today or yesterday.
  dailyStreak(todayKey) {
    const d = load().daily;
    let k = d[todayKey] ? todayKey : shiftDate(todayKey, -1);
    let n = 0;
    while (d[k]) { n++; k = shiftDate(k, -1); }
    return n;
  },

  // ----- login streak -----
  touchLogin(todayKey) {
    const s = load();
    if (s.lastLogin !== todayKey) {
      s.loginStreak = s.lastLogin === shiftDate(todayKey, -1) ? s.loginStreak + 1 : 1;
      s.bestLoginStreak = Math.max(s.bestLoginStreak, s.loginStreak);
      s.lastLogin = todayKey;
      save();
    }
    return !s.claimed[todayKey];
  },
  claimLogin(todayKey, amount) { const s = load(); s.claimed[todayKey] = true; s.coins += amount; save(); },
};
