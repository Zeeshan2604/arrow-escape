// Plain JSON save system backed by localStorage.
// No cryptography: the save is a single JSON document under STORAGE_KEY,
// merged over defaults() on load so older saves pick up new fields.

const STORAGE_KEY = 'arrow-escape-save-v2';
const LEGACY_KEY = 'arrow-escape-save-v1';
// Keys written by an unshipped encrypted build; purged once and never read.
const DEAD_KEYS = ['arrow_escape_secure_v2', 'arrow_escape_dev_seed'];
export const START_COINS = 200;

const defaults = () => ({
  stars: {},
  scores: {},
  best: 1,
  sound: true,
  music: true,
  haptics: true,
  intros: {},
  daily: {},
  coins: START_COINS,
  adFree: false,              // one-time premium unlock status
  loginStreak: 0,
  bestLoginStreak: 0,
  lastLogin: null,
  claimed: {},
  winStreak: 0,
  bestWinStreak: 0,
  ach: {},
  stats: { levels: 0, perfect: 0, dailies: 0, playMs: 0, maxCombo: 0 },
  seenObstacles: {},         // first-time guides already shown (arrow types, boss core, power-ups)
  theme: 'classic',
  themes: { classic: true, ocean: true },
  unlockedPowerups: { hammer: false, swapper: false, ghost: false },
  powerups: { hammer: 0, swapper: 0, ghost: 0 },
  starVault: {},
  activeTrail: 'default',
  unlockedTrails: { default: true },
  _seq: 1,                    // save counter (informational)
  _ts: Date.now(),
});

let state = null;
const tamperListeners = [];

// ---------- localStorage helpers (tolerate blocked storage) ----------
function readKey(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}
function writeKey(key, value) {
  try { localStorage.setItem(key, value); return true; } catch (e) { return false; }
}
function removeKey(key) {
  try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
}
function isObject(v) {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}
function parseJson(raw) {
  if (typeof raw !== 'string' || !raw) return null;
  try {
    const v = JSON.parse(raw);
    return isObject(v) ? v : null;
  } catch (e) {
    return null;
  }
}

// Merge a saved object over defaults. Nested plain objects in the defaults
// (stats, themes, powerups, ...) are merged one level deep so that new keys
// appear for old saves; everything else is taken from the save as-is.
function mergeOverDefaults(saved) {
  const d = defaults();
  const out = { ...d, ...saved };
  Object.keys(d).forEach(k => {
    if (isObject(d[k])) {
      out[k] = { ...d[k], ...(isObject(saved[k]) ? saved[k] : {}) };
    }
  });
  return out;
}

// Bring legacy field names up to date and guarantee required shapes.
function normalize(s, saved) {
  if (!isObject(saved.powerups)) {
    // Save predates the power-up inventory: grant one of each (as before).
    s.powerups = { hammer: 1, swapper: 1, ghost: 1 };
  } else if (saved.powerups.ghost === undefined && typeof saved.powerups.compass === 'number') {
    // Older saves called the ghost power-up "compass".
    s.powerups.ghost = saved.powerups.compass;
  }
  delete s.powerups.compass;
  if (s.unlockedPowerups.compass) s.unlockedPowerups.ghost = true;
  delete s.unlockedPowerups.compass;
  if (!isObject(s.starVault)) s.starVault = {};
  if (!isObject(s.unlockedTrails)) s.unlockedTrails = { default: true };
  s.unlockedTrails.default = true;
  if (!s.activeTrail) s.activeTrail = 'default';
  if (typeof s.coins !== 'number' || isNaN(s.coins)) s.coins = START_COINS;
  if (typeof s._seq !== 'number') s._seq = 1;
  if (typeof s._ts !== 'number') s._ts = Date.now();
  return s;
}

// ---------- load / persist (synchronous) ----------
function load() {
  if (state) return state;

  DEAD_KEYS.forEach(removeKey);

  let saved = parseJson(readKey(STORAGE_KEY));
  let migrated = false;

  if (!saved) {
    // First run on this version: migrate the older plain-JSON save if present.
    const legacy = parseJson(readKey(LEGACY_KEY));
    if (legacy) {
      saved = legacy;
      migrated = true;
    }
  }

  state = saved ? normalize(mergeOverDefaults(saved), saved) : defaults();

  // Write the v2 key straight away on a fresh install or after a migration.
  if ((!saved || migrated) && persist() && migrated) removeKey(LEGACY_KEY);
  return state;
}

function persist() {
  if (!state) return false;
  state._seq = (state._seq || 0) + 1;
  state._ts = Date.now();
  let json;
  try {
    json = JSON.stringify(state);
  } catch (e) {
    return false;
  }
  return writeKey(STORAGE_KEY, json);
}

export function shiftDate(key, days) {
  const d = new Date(key + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const Save = {
  // Promise-shaped for callers that `await Save.init()`; the load itself is synchronous.
  init() {
    return Promise.resolve(load());
  },

  get() { return load(); },
  commit() { return persist(); },

  // Listener is retained for API compatibility but never invoked: a plain JSON
  // save has no integrity check that could fail.
  onTamper(listener) {
    if (typeof listener === 'function') tamperListeners.push(listener);
  },

  verifyIntegrity() { return true; },

  // ----- ad-free premium status -----
  isAdFree() { return !!load().adFree; },
  setAdFree(val = true) {
    const s = load();
    s.adFree = !!val;
    persist();
  },

  // ----- gameplay progress -----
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
    persist();
    return newBest;
  },

  setSound(v) { load().sound = v; persist(); },
  setMusic(v) { load().music = v; persist(); },
  setHaptics(v) { load().haptics = v; persist(); },
  seenIntro(chapter) { return !!load().intros[chapter]; },
  markIntro(chapter) { load().intros[chapter] = true; persist(); },
  reset() { state = defaults(); persist(); },
  // Tester mode (hidden: tap the Settings title 7 times, or __arrow.dev.unlockAll()):
  // 10,000 coins, every theme and trail, every power-up with charges, all levels open.
  devUnlockAll({ themes = [], trails = [], total = 200 } = {}) {
    const s = load();
    s.coins = Math.max(s.coins, 10000);
    themes.forEach(id => { s.themes[id] = true; });
    s.unlockedTrails = s.unlockedTrails || { default: true };
    trails.forEach(id => { s.unlockedTrails[id] = true; });
    s.unlockedPowerups = { hammer: true, swapper: true, ghost: true };
    s.powerups = { hammer: Math.max(s.powerups.hammer || 0, 25), swapper: Math.max(s.powerups.swapper || 0, 25), ghost: Math.max(s.powerups.ghost || 0, 25) };
    s.best = Math.max(s.best, total);
    s.tester = true;
    persist();
  },

  // ----- themes -----
  theme() { return load().theme || 'classic'; },
  ownsTheme(id) { return !!load().themes[id]; },
  setTheme(id) { load().theme = id; persist(); },
  buyTheme(id, price) {
    const s = load();
    if (s.themes[id]) return true;
    if (s.coins < price) return false;
    s.coins -= price;
    s.themes[id] = true;
    persist();
    return true;
  },

  // ----- coins -----
  coins() { return load().coins; },
  addCoins(n) { load().coins += n; persist(); },
  spendCoins(n) {
    const s = load();
    if (s.coins < n) return false;
    s.coins -= n;
    persist();
    return true;
  },

  // ----- daily challenge -----
  dailyResult(key) { return load().daily[key] || null; },
  recordDaily(key, stars, score) {
    const s = load();
    const prev = s.daily[key] || { stars: 0, score: 0 };
    const newBest = score > prev.score;
    s.daily[key] = { stars: Math.max(prev.stars, stars), score: Math.max(prev.score, score) };
    persist();
    return newBest;
  },
  dailyStreak(todayKey) {
    const d = load().daily;
    let k = d[todayKey] ? todayKey : shiftDate(todayKey, -1);
    let n = 0;
    while (d[k]) { n++; k = shiftDate(k, -1); }
    return n;
  },

  // ----- login streak (7-day escalating ladder) -----
  touchLogin(todayKey) {
    const s = load();
    if (s.lastLogin !== todayKey) {
      s.loginStreak = s.lastLogin === shiftDate(todayKey, -1) ? s.loginStreak + 1 : 1;
      s.bestLoginStreak = Math.max(s.bestLoginStreak, s.loginStreak);
      s.lastLogin = todayKey;
      persist();
    }
    return !s.claimed[todayKey];
  },
  loginStreakDay() {
    const streak = load().loginStreak || 1;
    return ((streak - 1) % 7) + 1; // 1..7 loop
  },
  claimDailyStreak(todayKey, reward) {
    const s = load();
    s.claimed[todayKey] = true;
    if (reward.coins) s.coins += reward.coins;
    if (reward.hammer) s.powerups.hammer = (s.powerups.hammer || 0) + reward.hammer;
    if (reward.swapper) s.powerups.swapper = (s.powerups.swapper || 0) + reward.swapper;
    if (reward.ghost) s.powerups.ghost = (s.powerups.ghost || 0) + reward.ghost;
    if (reward.compass) s.powerups.ghost = (s.powerups.ghost || 0) + reward.compass;
    persist();
  },

  // ----- power-ups (Hammer, Swapper, Ghost) -----
  powerups() {
    const p = load().powerups || {};
    return {
      hammer: typeof p.hammer === 'number' ? p.hammer : 1,
      swapper: typeof p.swapper === 'number' ? p.swapper : 1,
      ghost: typeof p.ghost === 'number' ? p.ghost : (typeof p.compass === 'number' ? p.compass : 1),
    };
  },
  addPowerup(type, n = 1) {
    const s = load();
    s.powerups = s.powerups || { hammer: 0, swapper: 0, ghost: 0 };
    s.powerups[type] = (s.powerups[type] || 0) + n;
    persist();
  },
  usePowerup(type) {
    const s = load();
    s.powerups = s.powerups || { hammer: 0, swapper: 0, ghost: 0 };
    if ((s.powerups[type] || 0) <= 0) return false;
    s.powerups[type]--;
    persist();
    return true;
  },
  buyPowerup(type, price, count = 1) {
    const s = load();
    if (s.coins < price) return false;
    s.coins -= price;
    s.powerups = s.powerups || { hammer: 0, swapper: 0, ghost: 0 };
    s.powerups[type] = (s.powerups[type] || 0) + count;
    persist();
    return true;
  },

  // ----- custom arrow trails & impact VFX -----
  trailState() {
    const s = load();
    return {
      active: s.activeTrail || 'default',
      unlocked: s.unlockedTrails || { default: true },
    };
  },
  setTrail(id) {
    const s = load();
    s.activeTrail = id;
    persist();
  },
  buyTrail(id, price) {
    const s = load();
    s.unlockedTrails = s.unlockedTrails || { default: true };
    if (s.unlockedTrails[id]) return true;
    if (s.coins < price) return false;
    s.coins -= price;
    s.unlockedTrails[id] = true;
    s.activeTrail = id;
    persist();
    return true;
  },

  vfxState() {
    const s = load();
    return {
      active: s.activeVfx || 'default',
      unlocked: s.unlockedVfx || { default: true },
    };
  },
  setVfx(id) {
    const s = load();
    s.activeVfx = id;
    persist();
  },
  buyVfx(id, price) {
    const s = load();
    s.unlockedVfx = s.unlockedVfx || { default: true };
    if (s.unlockedVfx[id]) return true;
    if (s.coins < price) return false;
    s.coins -= price;
    s.unlockedVfx[id] = true;
    s.activeVfx = id;
    persist();
    return true;
  },

  isPowerupUnlocked(type) {
    const s = load();
    if (!s.unlockedPowerups) {
      const vault = s.starVault || {};
      s.unlockedPowerups = {
        hammer: !!vault[15],
        swapper: !!vault[35],
        ghost: !!vault[60],
      };
    }
    if (type === 'compass') return !!(s.unlockedPowerups.ghost || s.unlockedPowerups.compass);
    return !!s.unlockedPowerups[type];
  },
  unlockPowerup(type) {
    const s = load();
    s.unlockedPowerups = s.unlockedPowerups || {};
    s.unlockedPowerups[type] = true;
    persist();
  },

  // ----- star vault milestones -----
  vaultClaimed(milestone) {
    const vault = load().starVault;
    return !!(vault && vault[milestone]);
  },
  claimVault(milestone, reward) {
    const s = load();
    s.starVault = s.starVault || {};
    s.starVault[milestone] = true;
    s.unlockedPowerups = s.unlockedPowerups || {};
    if (reward.unlockPowerup) {
      const uKey = reward.unlockPowerup === 'compass' ? 'ghost' : reward.unlockPowerup;
      s.unlockedPowerups[uKey] = true;
    }
    if (reward.coins) s.coins += reward.coins;
    if (reward.hammer) s.powerups.hammer = (s.powerups.hammer || 0) + reward.hammer;
    if (reward.swapper) s.powerups.swapper = (s.powerups.swapper || 0) + reward.swapper;
    if (reward.ghost) s.powerups.ghost = (s.powerups.ghost || 0) + reward.ghost;
    if (reward.compass) s.powerups.ghost = (s.powerups.ghost || 0) + reward.compass;
    if (reward.trail) {
      s.unlockedTrails = s.unlockedTrails || { default: true };
      s.unlockedTrails[reward.trail] = true;
    }
    persist();
  },
};
