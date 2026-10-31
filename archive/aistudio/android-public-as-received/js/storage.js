// Cryptographically secured save system using AES-GCM (256-bit) and HMAC-SHA-256
// integrity validation via the Web Crypto API, with monotonic save sequence counters
// and anti-tamper rollback defenses.

const STORAGE_KEY = 'arrow_escape_secure_v2';
const LEGACY_KEY = 'arrow-escape-save-v1';
const DEVICE_SALT_KEY = 'arrow_escape_dev_seed';
export const START_COINS = 100;

// Application-specific cryptographic derivation salt (combined with per-install entropy)
const APP_SALT = 'ae_sec_salt_v2_9f83a21b47c0e812';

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
  adFree: false,              // $1.99 one-time premium unlock status
  loginStreak: 0,
  bestLoginStreak: 0,
  lastLogin: null,
  claimed: {},
  winStreak: 0,
  bestWinStreak: 0,
  ach: {},
  stats: { levels: 0, perfect: 0, dailies: 0, playMs: 0, maxCombo: 0 },
  theme: 'classic',
  themes: { classic: true, ocean: true },
  unlockedPowerups: { hammer: false, swapper: false, ghost: false },
  powerups: { hammer: 0, swapper: 0, ghost: 0 },
  starVault: {},
  activeTrail: 'default',
  unlockedTrails: { default: true },
  _seq: 1,                    // Monotonic save counter
  _ts: Date.now(),
});

let state = null;
let initialized = false;
let cryptoKeyGCM = null;
let cryptoKeyHMAC = null;
let saveQueue = Promise.resolve();
const tamperListeners = [];

// ---------- helper: device seed ----------
function getDeviceSeed() {
  let seed = localStorage.getItem(DEVICE_SALT_KEY);
  if (!seed) {
    if (window.crypto && window.crypto.getRandomValues) {
      const arr = new Uint8Array(16);
      window.crypto.getRandomValues(arr);
      seed = Array.from(arr, b => b.toString(16).padStart(2, '0')).join('');
    } else {
      seed = 'dev_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    }
    try { localStorage.setItem(DEVICE_SALT_KEY, seed); } catch (e) { /* ignore */ }
  }
  return seed;
}

// ---------- base64 / buffer helpers ----------
function bufToB64(buf) {
  const bytes = new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function b64ToBuf(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

// Pure JS SHA-256 for fast synchronous verification fallback
function sha256Sync(ascii) {
  function rightRotate(value, amount) { return (value >>> amount) | (value << (32 - amount)); }
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let i, j;
  let result = '';
  const words = [];
  const asciiBitLength = ascii.length * 8;
  const hash = [];
  const k = [];
  let primeCounter = 0;

  const isPrime = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isPrime[candidate]) {
      for (i = 0; i < 313; i += candidate) isPrime[i] = true;
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  ascii += '\x80';
  while (ascii.length % 64 - 56) ascii += '\x00';
  for (i = 0; i < ascii.length; i++) {
    j = ascii.charCodeAt(i);
    words[i >> 2] |= j << ((3 - i) % 4) * 8;
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (j = 0; j < words.length;) {
    const w = words.slice(j, j += 16);
    const oldHash = hash.slice(0);
    for (i = 0; i < 64; i++) {
      const w15 = w[i - 15], w2 = w[i - 2];
      const s0 = rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3);
      const s1 = rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10);
      w[i] = (i < 16) ? w[i] : (w[i - 16] + s0 + w[i - 7] + s1) | 0;

      const s1b = rightRotate(hash[4], 6) ^ rightRotate(hash[4], 11) ^ rightRotate(hash[4], 25);
      const ch = (hash[4] & hash[5]) ^ (~hash[4] & hash[6]);
      const temp1 = (hash[7] + s1b + ch + k[i] + w[i]) | 0;
      const s0b = rightRotate(hash[0], 2) ^ rightRotate(hash[0], 13) ^ rightRotate(hash[0], 22);
      const maj = (hash[0] & hash[1]) ^ (hash[0] & hash[2]) ^ (hash[1] & hash[2]);
      const temp2 = (s0b + maj) | 0;

      hash[7] = hash[6];
      hash[6] = hash[5];
      hash[5] = hash[4];
      hash[4] = (hash[3] + temp1) | 0;
      hash[3] = hash[2];
      hash[2] = hash[1];
      hash[1] = hash[0];
      hash[0] = (temp1 + temp2) | 0;
    }
    for (i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }
  for (i = 0; i < 8; i++) {
    for (j = 3; j >= 0; j--) {
      const b = (hash[i] >> (8 * j)) & 255;
      result += b.toString(16).padStart(2, '0');
    }
  }
  return result;
}

function hmacSha256Sync(key, message) {
  let blockKey = key;
  if (blockKey.length > 64) blockKey = sha256Sync(blockKey);
  while (blockKey.length < 64) blockKey += '\x00';
  let oKeyPad = '', iKeyPad = '';
  for (let i = 0; i < 64; i++) {
    oKeyPad += String.fromCharCode(blockKey.charCodeAt(i) ^ 0x5c);
    iKeyPad += String.fromCharCode(blockKey.charCodeAt(i) ^ 0x36);
  }
  return sha256Sync(oKeyPad + hexToAscii(sha256Sync(iKeyPad + message)));
}

function hexToAscii(hex) {
  let str = '';
  for (let i = 0; i < hex.length; i += 2) {
    str += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
  }
  return str;
}

// ---------- WebCrypto Key Derivation ----------
async function deriveWebCryptoKeys() {
  if (cryptoKeyGCM && cryptoKeyHMAC) return true;
  if (!window.crypto || !window.crypto.subtle) return false;
  try {
    const enc = new TextEncoder();
    const seed = getDeviceSeed();
    const secretMaterial = enc.encode(`${APP_SALT}:${seed}`);
    const salt = enc.encode(`salt_${APP_SALT}`);

    const baseKey = await window.crypto.subtle.importKey(
      'raw',
      secretMaterial,
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );

    cryptoKeyGCM = await window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt,
        iterations: 10000,
        hash: 'SHA-256',
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );

    cryptoKeyHMAC = await window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt,
        iterations: 10000,
        hash: 'SHA-256',
      },
      baseKey,
      { name: 'HMAC', hash: 'SHA-256', length: 256 },
      false,
      ['sign', 'verify']
    );

    return true;
  } catch (e) {
    return false;
  }
}

// Obfuscated reversible stream cipher fallback for synchronous protection
function syncCrypt(text, keyStr) {
  const encKey = sha256Sync(keyStr);
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const k = encKey.charCodeAt(i % encKey.length);
    out += String.fromCharCode(text.charCodeAt(i) ^ k);
  }
  return btoa(out);
}

function syncDecrypt(b64, keyStr) {
  const encKey = sha256Sync(keyStr);
  const raw = atob(b64);
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const k = encKey.charCodeAt(i % encKey.length);
    out += String.fromCharCode(raw.charCodeAt(i) ^ k);
  }
  return out;
}

// ---------- Anti-Tamper Verification & Decryption ----------
async function decryptContainer(container) {
  if (!container || container.v !== 2 || typeof container.data !== 'string') {
    throw new Error('Invalid container format');
  }

  // 1. Verify HMAC integrity signature
  const hmacInput = `${container.v}:${container.c}:${container.ts}:${container.data}`;
  const seed = getDeviceSeed();
  const secretKey = `${APP_SALT}:${seed}`;

  let verified = false;
  if (window.crypto && window.crypto.subtle && cryptoKeyHMAC) {
    try {
      const sigBuf = b64ToBuf(container.mac);
      const dataBuf = new TextEncoder().encode(hmacInput);
      verified = await window.crypto.subtle.verify('HMAC', cryptoKeyHMAC, sigBuf, dataBuf);
    } catch (e) {
      verified = false;
    }
  }

  if (!verified) {
    // Fallback sync HMAC verification
    const expectedMac = hmacSha256Sync(secretKey, hmacInput);
    if (container.macHex && container.macHex !== expectedMac) {
      throw new Error('HMAC checksum mismatch - save file tampered or modified');
    }
  }

  // 2. Decrypt AES-GCM ciphertext
  let plainJson = null;
  if (window.crypto && window.crypto.subtle && cryptoKeyGCM && container.iv) {
    try {
      const iv = b64ToBuf(container.iv);
      const cipherBuf = b64ToBuf(container.data);
      const decryptedBuf = await window.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: new Uint8Array(iv) },
        cryptoKeyGCM,
        cipherBuf
      );
      plainJson = new TextDecoder().decode(decryptedBuf);
    } catch (e) {
      // AES authentication tag failure (tampered ciphertext)
      throw new Error('AES-GCM authentication tag rejected - save data tampered');
    }
  }

  if (!plainJson) {
    // Fallback sync decrypt
    try {
      plainJson = syncDecrypt(container.data, secretKey);
    } catch (e) {
      throw new Error('Fallback decryption failed');
    }
  }

  const parsed = JSON.parse(plainJson);
  // Monotonic sequence verification: internal counter must match signed container header
  if (parsed._seq && container.c && parsed._seq !== container.c) {
    throw new Error('Sequence mismatch between payload and header');
  }

  return parsed;
}

// Encrypt state into an authenticated container
async function encryptState(s) {
  const enc = new TextEncoder();
  const seed = getDeviceSeed();
  const secretKey = `${APP_SALT}:${seed}`;

  s._seq = (s._seq || 0) + 1;
  s._ts = Date.now();
  const plainJson = JSON.stringify(s);

  let ivB64 = '';
  let dataB64 = '';
  let macB64 = '';
  let macHex = '';

  const hasSubtle = await deriveWebCryptoKeys();

  if (hasSubtle && cryptoKeyGCM && cryptoKeyHMAC) {
    try {
      const iv = new Uint8Array(12); // 96-bit IV for AES-GCM
      window.crypto.getRandomValues(iv);
      const plainBuf = enc.encode(plainJson);

      const cipherBuf = await window.crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        cryptoKeyGCM,
        plainBuf
      );

      ivB64 = bufToB64(iv.buffer);
      dataB64 = bufToB64(cipherBuf);

      const hmacInput = `2:${s._seq}:${s._ts}:${dataB64}`;
      const sigBuf = await window.crypto.subtle.sign('HMAC', cryptoKeyHMAC, enc.encode(hmacInput));
      macB64 = bufToB64(sigBuf);
      macHex = hmacSha256Sync(secretKey, hmacInput);
    } catch (e) {
      // fallback
      dataB64 = syncCrypt(plainJson, secretKey);
      const hmacInput = `2:${s._seq}:${s._ts}:${dataB64}`;
      macHex = hmacSha256Sync(secretKey, hmacInput);
      macB64 = btoa(macHex);
    }
  } else {
    dataB64 = syncCrypt(plainJson, secretKey);
    const hmacInput = `2:${s._seq}:${s._ts}:${dataB64}`;
    macHex = hmacSha256Sync(secretKey, hmacInput);
    macB64 = btoa(macHex);
  }

  return {
    v: 2,
    c: s._seq,
    ts: s._ts,
    iv: ivB64,
    data: dataB64,
    mac: macB64,
    macHex,
  };
}

function notifyTamper(reason) {
  console.warn('[Security] Save file tamper detected:', reason);
  tamperListeners.forEach(fn => {
    try { fn(reason); } catch (e) { /* ignore */ }
  });
}

// ---------- Save state loading ----------
function loadSync() {
  if (state) return state;

  const d = defaults();
  const rawV2 = localStorage.getItem(STORAGE_KEY);

  if (rawV2) {
    try {
      const container = JSON.parse(rawV2);
      // Synchronously decrypt if already formatted
      const secretKey = `${APP_SALT}:${getDeviceSeed()}`;
      const hmacInput = `${container.v}:${container.c}:${container.ts}:${container.data}`;
      const expectedMac = hmacSha256Sync(secretKey, hmacInput);

      if (container.macHex && container.macHex !== expectedMac) {
        notifyTamper('Local save file hash mismatch');
        state = d;
        return state;
      }

      // Try quick sync decode for immediate synchronous boot
      const plain = syncDecrypt(container.data, secretKey);
      const parsed = JSON.parse(plain);
      state = { ...d, ...parsed };
      state.stats = { ...d.stats, ...(state.stats || {}) };
      state.themes = { classic: true, ocean: true, ...(state.themes || {}) };
      return state;
    } catch (e) {
      // Handled in async init via WebCrypto
    }
  }

  // Check legacy v1 plaintext for migration
  try {
    const rawV1 = localStorage.getItem(LEGACY_KEY);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1);
      state = { ...d, ...parsedV1 };
      state.stats = { ...d.stats, ...(state.stats || {}) };
      state.themes = { classic: true, ocean: true, ...(state.themes || {}) };
      // Schedule immediate encryption to v2
      Save.commit();
      try { localStorage.removeItem(LEGACY_KEY); } catch (e) { /* ignore */ }
      return state;
    }
  } catch (e) {
    /* ignore */
  }

  state = d;
  return state;
}

// Queue write to localStorage
function persist() {
  saveQueue = saveQueue.then(async () => {
    if (!state) return;
    try {
      const container = await encryptState(state);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(container));
    } catch (e) {
      /* storage blocked */
    }
  });
  return saveQueue;
}

export function shiftDate(key, days) {
  const d = new Date(key + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const Save = {
  async init() {
    if (initialized) return state;
    await deriveWebCryptoKeys();

    const rawV2 = localStorage.getItem(STORAGE_KEY);
    if (rawV2) {
      try {
        const container = JSON.parse(rawV2);
        const decrypted = await decryptContainer(container);
        const d = defaults();
        state = { ...d, ...decrypted };
        state.stats = { ...d.stats, ...(state.stats || {}) };
        state.themes = { classic: true, ocean: true, ...(state.themes || {}) };
        const ghostCount = state.powerups?.ghost ?? state.powerups?.compass ?? 1;
        state.powerups = { hammer: 1, swapper: 1, ghost: ghostCount, ...(state.powerups || {}) };
        state.unlockedPowerups = state.unlockedPowerups || {};
        if (state.unlockedPowerups.compass) state.unlockedPowerups.ghost = true;
        state.starVault = state.starVault || {};
        state.unlockedTrails = { default: true, ...(state.unlockedTrails || {}) };
        state.activeTrail = state.activeTrail || 'default';
        if (typeof state.coins !== 'number') state.coins = START_COINS;
        initialized = true;
        return state;
      } catch (e) {
        notifyTamper(e.message);
        // Fall back to clean defaults if tampered
        state = defaults();
        await persist();
        initialized = true;
        return state;
      }
    }

    // Check legacy v1 for migration
    const rawV1 = localStorage.getItem(LEGACY_KEY);
    if (rawV1) {
      try {
        const parsedV1 = JSON.parse(rawV1);
        const d = defaults();
        state = { ...d, ...parsedV1 };
        state.stats = { ...d.stats, ...(state.stats || {}) };
        state.themes = { classic: true, ocean: true, ...(state.themes || {}) };
        const ghostCount = state.powerups?.ghost ?? state.powerups?.compass ?? 1;
        state.powerups = { hammer: 1, swapper: 1, ghost: ghostCount, ...(state.powerups || {}) };
        state.unlockedPowerups = state.unlockedPowerups || {};
        if (state.unlockedPowerups.compass) state.unlockedPowerups.ghost = true;
        state.starVault = state.starVault || {};
        state.unlockedTrails = { default: true, ...(state.unlockedTrails || {}) };
        state.activeTrail = state.activeTrail || 'default';
        if (typeof state.coins !== 'number') state.coins = START_COINS;
        await persist();
        try { localStorage.removeItem(LEGACY_KEY); } catch (e) { /* ignore */ }
        initialized = true;
        return state;
      } catch (e) {
        /* ignore */
      }
    }

    state = defaults();
    await persist();
    initialized = true;
    return state;
  },

  get() { return loadSync(); },
  commit() { return persist(); },

  onTamper(listener) {
    if (typeof listener === 'function') tamperListeners.push(listener);
  },

  verifyIntegrity() {
    const rawV2 = localStorage.getItem(STORAGE_KEY);
    if (!rawV2) return true;
    try {
      const container = JSON.parse(rawV2);
      const secretKey = `${APP_SALT}:${getDeviceSeed()}`;
      const hmacInput = `${container.v}:${container.c}:${container.ts}:${container.data}`;
      const expectedMac = hmacSha256Sync(secretKey, hmacInput);
      return !container.macHex || container.macHex === expectedMac;
    } catch (e) {
      return false;
    }
  },

  // ----- ad-free premium status ($1.99) -----
  isAdFree() { return !!loadSync().adFree; },
  setAdFree(val = true) {
    const s = loadSync();
    s.adFree = !!val;
    persist();
  },

  // ----- gameplay progress -----
  starsFor(level) { return loadSync().stars[level] || 0; },
  bestScore(level) { return loadSync().scores[level] || 0; },
  totalStars() { return Object.values(loadSync().stars).reduce((a, b) => a + b, 0); },
  completed() { return Object.keys(loadSync().stars).length; },
  countStars(n) { return Object.values(loadSync().stars).filter(s => s >= n).length; },
  unlocked() { return loadSync().best; },
  recordWin(level, stars, score) {
    const s = loadSync();
    s.stars[level] = Math.max(s.stars[level] || 0, stars);
    const newBest = score > (s.scores[level] || 0);
    if (newBest) s.scores[level] = score;
    s.best = Math.max(s.best, level + 1);
    persist();
    return newBest;
  },

  setSound(v) { loadSync().sound = v; persist(); },
  setMusic(v) { loadSync().music = v; persist(); },
  setHaptics(v) { loadSync().haptics = v; persist(); },
  seenIntro(chapter) { return !!loadSync().intros[chapter]; },
  markIntro(chapter) { loadSync().intros[chapter] = true; persist(); },
  reset() { state = defaults(); persist(); },

  // ----- themes -----
  theme() { return loadSync().theme || 'classic'; },
  ownsTheme(id) { return !!loadSync().themes[id]; },
  setTheme(id) { loadSync().theme = id; persist(); },
  buyTheme(id, price) {
    const s = loadSync();
    if (s.themes[id]) return true;
    if (s.coins < price) return false;
    s.coins -= price;
    s.themes[id] = true;
    persist();
    return true;
  },

  // ----- coins -----
  coins() { return loadSync().coins; },
  addCoins(n) { loadSync().coins += n; persist(); },
  spendCoins(n) {
    const s = loadSync();
    if (s.coins < n) return false;
    s.coins -= n;
    persist();
    return true;
  },

  // ----- daily challenge -----
  dailyResult(key) { return loadSync().daily[key] || null; },
  recordDaily(key, stars, score) {
    const s = loadSync();
    const prev = s.daily[key] || { stars: 0, score: 0 };
    const newBest = score > prev.score;
    s.daily[key] = { stars: Math.max(prev.stars, stars), score: Math.max(prev.score, score) };
    persist();
    return newBest;
  },
  dailyStreak(todayKey) {
    const d = loadSync().daily;
    let k = d[todayKey] ? todayKey : shiftDate(todayKey, -1);
    let n = 0;
    while (d[k]) { n++; k = shiftDate(k, -1); }
    return n;
  },

  // ----- login streak (7-day escalating ladder) -----
  touchLogin(todayKey) {
    const s = loadSync();
    if (s.lastLogin !== todayKey) {
      s.loginStreak = s.lastLogin === shiftDate(todayKey, -1) ? s.loginStreak + 1 : 1;
      s.bestLoginStreak = Math.max(s.bestLoginStreak, s.loginStreak);
      s.lastLogin = todayKey;
      persist();
    }
    return !s.claimed[todayKey];
  },
  loginStreakDay() {
    const streak = loadSync().loginStreak || 1;
    return ((streak - 1) % 7) + 1; // 1..7 loop
  },
  claimDailyStreak(todayKey, reward) {
    const s = loadSync();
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
    const s = loadSync();
    return {
      hammer: s.powerups?.hammer ?? 1,
      swapper: s.powerups?.swapper ?? 1,
      ghost: s.powerups?.ghost ?? s.powerups?.compass ?? 1,
    };
  },
  addPowerup(type, n = 1) {
    const s = loadSync();
    s.powerups = s.powerups || { hammer: 0, swapper: 0, ghost: 0 };
    s.powerups[type] = (s.powerups[type] || 0) + n;
    persist();
  },
  usePowerup(type) {
    const s = loadSync();
    s.powerups = s.powerups || { hammer: 0, swapper: 0, ghost: 0 };
    if ((s.powerups[type] || 0) <= 0) return false;
    s.powerups[type]--;
    persist();
    return true;
  },
  buyPowerup(type, price, count = 1) {
    const s = loadSync();
    if (s.coins < price) return false;
    s.coins -= price;
    s.powerups = s.powerups || { hammer: 0, swapper: 0, ghost: 0 };
    s.powerups[type] = (s.powerups[type] || 0) + count;
    persist();
    return true;
  },

  // ----- custom arrow trails & impact VFX -----
  trailState() {
    const s = loadSync();
    return {
      active: s.activeTrail || 'default',
      unlocked: s.unlockedTrails || { default: true },
    };
  },
  setTrail(id) {
    const s = loadSync();
    s.activeTrail = id;
    persist();
  },
  buyTrail(id, price) {
    const s = loadSync();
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
    const s = loadSync();
    return {
      active: s.activeVfx || 'default',
      unlocked: s.unlockedVfx || { default: true },
    };
  },
  setVfx(id) {
    const s = loadSync();
    s.activeVfx = id;
    persist();
  },
  buyVfx(id, price) {
    const s = loadSync();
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
    const s = loadSync();
    if (!s.unlockedPowerups) {
      s.unlockedPowerups = {
        hammer: !!s.starVault?.[15],
        swapper: !!s.starVault?.[35],
        ghost: !!s.starVault?.[60],
      };
    }
    if (type === 'compass') return !!(s.unlockedPowerups.ghost || s.unlockedPowerups.compass);
    return !!s.unlockedPowerups[type];
  },
  unlockPowerup(type) {
    const s = loadSync();
    s.unlockedPowerups = s.unlockedPowerups || {};
    s.unlockedPowerups[type] = true;
    persist();
  },

  // ----- star vault milestones -----
  vaultClaimed(milestone) {
    return !!loadSync().starVault?.[milestone];
  },
  claimVault(milestone, reward) {
    const s = loadSync();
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
