// Ads: Unified monetization engine supporting Google AdMob for native mobile
// apps (Android/iOS via Capacitor) and web ad partners (Google AdSense H5,
// GameDistribution, CrazyGames, or custom web ad adapters).
//
// Placements (designed to be player-friendly and non-spammy):
//   banner       - adaptive banner at screen bottom (native only)
//   interstitial - only when the player taps Next after a win, at most every
//                  INTERSTITIAL_EVERY wins, never within INTERSTITIAL_GAP_MS of
//                  the last one, and never before level INTERSTITIAL_MIN_LEVEL
//   rewarded     - 100% opt-in: +5 moves when stuck, a free hint, or doubling
//                  the daily login streak reward.
//
// In web preview / development without an active external ad tag, rewarded
// actions fulfill immediately without disruptive mock overlays.

import { Save } from './storage.js';

// ---- 1. GOOGLE ADMOB CONFIGURATION (MOBILE) ----------------------------
// Live production AdMob ad unit IDs (from user's AdMob console):
export const LIVE_AD_CONFIG = {
  banner: 'ca-app-pub-2045017572246251/9441146752',
  interstitial: 'ca-app-pub-2045017572246251/9309199096',
  rewarded: 'ca-app-pub-2045017572246251/8922272000',
};

// Official Google sample test ad unit IDs (guaranteed 100% fill for emulators and registered test devices):
// https://developers.google.com/admob/android/test-ads#sample_ad_units
export const SAMPLE_TEST_AD_CONFIG = {
  banner: 'ca-app-pub-3940256099942544/6300978111',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
  rewarded: 'ca-app-pub-3940256099942544/5224354917',
};

const STORAGE_TEST_DEVICES_KEY = 'ae_admob_test_devices';
const STORAGE_AD_MODE_KEY = 'ae_admob_ad_mode'; // 'auto' | 'test' | 'live'

// Get registered test device IDs from local storage (or default empty list)
export function getRegisteredTestDevices() {
  try {
    const raw = localStorage.getItem(STORAGE_TEST_DEVICES_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.map(s => String(s).trim()).filter(Boolean) : [];
  } catch (e) {
    return [];
  }
}

export function saveRegisteredTestDevices(devices) {
  try {
    const clean = Array.from(new Set(devices.map(s => String(s).trim()).filter(Boolean)));
    localStorage.setItem(STORAGE_TEST_DEVICES_KEY, JSON.stringify(clean));
    return clean;
  } catch (e) {
    return [];
  }
}

export function getAdMode() {
  try {
    return localStorage.getItem(STORAGE_AD_MODE_KEY) || 'auto';
  } catch (e) {
    return 'auto';
  }
}

export function setAdMode(mode) {
  try {
    localStorage.setItem(STORAGE_AD_MODE_KEY, mode);
  } catch (e) { /* ignore */ }
}

export function isEmulator() {
  const ua = (navigator.userAgent || '').toLowerCase();
  return (
    ua.includes('sdk_gphone') ||
    ua.includes('emulator') ||
    ua.includes('google_sdk') ||
    ua.includes('x86') ||
    ua.includes('vbox86p') ||
    ua.includes('generic_x86') ||
    ua.includes('goldfish') ||
    ua.includes('ranchu')
  );
}

export function isTestModeActive() {
  const mode = getAdMode();
  if (mode === 'test') return true;
  if (mode === 'live') return false;
  // 'auto' mode: active if running in emulator or if any test devices are registered
  return isEmulator() || getRegisteredTestDevices().length > 0;
}

export function getActiveAdConfig() {
  const mode = getAdMode();
  if (mode === 'live') return LIVE_AD_CONFIG;
  if (mode === 'test') return SAMPLE_TEST_AD_CONFIG;
  // 'auto': test IDs if in emulator or has registered test device, otherwise sample test IDs during testing
  return isTestModeActive() ? SAMPLE_TEST_AD_CONFIG : LIVE_AD_CONFIG;
}

export const AD_CONFIG = {
  get banner() { return getActiveAdConfig().banner; },
  get interstitial() { return getActiveAdConfig().interstitial; },
  get rewarded() { return getActiveAdConfig().rewarded; },
};

// ---- 2. WEB AD PARTNER CONFIGURATION (BROWSER) -------------------------
export const WEB_AD_CONFIG = {
  enabled: false,
  provider: 'generic',
  gameId: '',
};

// Guardrails for interstitials:
const INTERSTITIAL_EVERY = 3;       // At most once every 3 level wins
const INTERSTITIAL_GAP_MS = 150000; // Minimum 2.5 minutes between interstitials
const INTERSTITIAL_MIN_LEVEL = 6;   // Never show before level 6 (protect tutorial)

const isUnitId = (s) => /^ca-app-pub-\d{16}\/\d{10}$/.test(s || '');
const configured = () => isUnitId(AD_CONFIG.banner) && isUnitId(AD_CONFIG.interstitial) && isUnitId(AD_CONFIG.rewarded);
const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

let plugin = null;
let nativeReady = false;
let winsSinceAd = 0;
let lastInterstitialAt = 0;
let interstitialLoaded = false;
let rewardedLoaded = false;
let bannerVisible = false;
let onBannerHeight = () => {};

// Diagnostics tracking for in-game developer settings & troubleshooting
const diagnostics = {
  initialized: false,
  initError: null,
  bannerState: 'idle',       // 'idle' | 'loading' | 'loaded' | 'failed'
  bannerError: null,
  interstitialState: 'idle', // 'idle' | 'loading' | 'loaded' | 'failed'
  interstitialError: null,
  rewardedState: 'idle',     // 'idle' | 'loading' | 'loaded' | 'failed'
  rewardedError: null,
  lastEvent: 'None',
  lastEventTime: 0,
};

function formatAdmobError(err) {
  if (!err) return 'Unknown error';
  if (typeof err === 'string') return err;
  if (err.message) return err.message;
  if (typeof err.code !== 'undefined') {
    const codes = {
      0: 'ERROR_CODE_INTERNAL_ERROR (0)',
      1: 'ERROR_CODE_INVALID_REQUEST (1: Check ad unit ID & App ID)',
      2: 'ERROR_CODE_NETWORK_ERROR (2: Check internet connection)',
      3: 'ERROR_CODE_NO_FILL (3: No ad inventory or unregistered test device)',
    };
    return codes[err.code] || `Error code ${err.code}`;
  }
  return JSON.stringify(err);
}

function recordEvent(name, err = null) {
  diagnostics.lastEvent = name + (err ? `: ${formatAdmobError(err)}` : '');
  diagnostics.lastEventTime = Date.now();
  console.log(`[AdMob Event] ${diagnostics.lastEvent}`);
}

// ---------- native helpers ----------
async function prepareInterstitial() {
  if (!nativeReady || !plugin) return;
  const adId = AD_CONFIG.interstitial;
  try {
    diagnostics.interstitialState = 'loading';
    diagnostics.interstitialError = null;
    console.log('[AdMob] Preloading interstitial with unit ID:', adId);
    await plugin.prepareInterstitial({ adId });
    diagnostics.interstitialState = 'loaded';
    interstitialLoaded = true;
    recordEvent('Interstitial preloaded');
  } catch (e) {
    const msg = formatAdmobError(e);
    diagnostics.interstitialState = 'failed';
    diagnostics.interstitialError = msg;
    interstitialLoaded = false;
    recordEvent('Interstitial preload failed', e);
  }
}

async function prepareRewarded() {
  if (!nativeReady || !plugin) return;
  const adId = AD_CONFIG.rewarded;
  try {
    diagnostics.rewardedState = 'loading';
    diagnostics.rewardedError = null;
    console.log('[AdMob] Preloading rewarded video with unit ID:', adId);
    await plugin.prepareRewardVideoAd({ adId });
    diagnostics.rewardedState = 'loaded';
    rewardedLoaded = true;
    recordEvent('Rewarded video preloaded');
  } catch (e) {
    const msg = formatAdmobError(e);
    diagnostics.rewardedState = 'failed';
    diagnostics.rewardedError = msg;
    rewardedLoaded = false;
    recordEvent('Rewarded preload failed', e);
  }
}

function once(eventNames, timeoutMs) {
  return new Promise(resolve => {
    let done = false;
    const handles = [];
    const finish = (v) => {
      if (done) return;
      done = true;
      handles.forEach(h => h && h.then && h.then(x => x && x.remove && x.remove()));
      resolve(v);
    };
    for (const name of eventNames) {
      try {
        handles.push(plugin.addListener(name, (data) => finish({ name, data })));
      } catch (e) { /* ignore */ }
    }
    setTimeout(() => finish(null), timeoutMs);
  });
}

// ---------- public API ----------
export const Ads = {
  async init(opts = {}) {
    onBannerHeight = opts.onBannerHeight || onBannerHeight;

    if (!isNative()) {
      if (window.aiStudioWebAds && typeof window.aiStudioWebAds.init === 'function') {
        try { await window.aiStudioWebAds.init(WEB_AD_CONFIG); } catch (e) { /* ignore */ }
      }
      return;
    }

    if (!configured()) {
      nativeReady = false;
      diagnostics.initError = 'Ad unit IDs not fully configured';
      console.warn('[AdMob] Ad unit IDs not fully configured');
      return;
    }

    try {
      plugin = window.Capacitor.registerPlugin('AdMob');
      const testActive = isTestModeActive();
      const testDevices = ['EMULATOR', ...getRegisteredTestDevices()];

      console.log(`[AdMob] Initializing plugin (testActive=${testActive}, devices=${testDevices.length})...`);
      
      await plugin.initialize({
        testingDevices: testDevices,
        initializeForTesting: testActive,
      });

      diagnostics.initialized = true;
      diagnostics.initError = null;
      recordEvent('SDK initialized');

      // Handle GDPR / UMP Consent if required
      try {
        const info = await plugin.requestConsentInfo({});
        if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') {
          await plugin.showConsentForm();
        }
      } catch (e) {
        console.warn('[AdMob] Consent check skipped:', e);
      }

      // Set up native event listeners
      try {
        plugin.addListener('bannerAdSizeChanged', s => onBannerHeight((s && s.height) || 0));
        plugin.addListener('bannerAdLoaded', () => {
          diagnostics.bannerState = 'loaded';
          diagnostics.bannerError = null;
          bannerVisible = true;
          recordEvent('Banner loaded');
        });
        plugin.addListener('bannerAdFailedToLoad', err => {
          diagnostics.bannerState = 'failed';
          diagnostics.bannerError = formatAdmobError(err);
          recordEvent('Banner failed to load', err);
        });
        plugin.addListener('interstitialAdLoaded', () => {
          diagnostics.interstitialState = 'loaded';
          diagnostics.interstitialError = null;
          interstitialLoaded = true;
          recordEvent('Interstitial loaded');
        });
        plugin.addListener('interstitialAdFailedToLoad', err => {
          diagnostics.interstitialState = 'failed';
          diagnostics.interstitialError = formatAdmobError(err);
          interstitialLoaded = false;
          recordEvent('Interstitial failed', err);
        });
        plugin.addListener('onRewardedVideoAdLoaded', () => {
          diagnostics.rewardedState = 'loaded';
          diagnostics.rewardedError = null;
          rewardedLoaded = true;
          recordEvent('Rewarded loaded');
        });
        plugin.addListener('onRewardedVideoAdFailedToLoad', err => {
          diagnostics.rewardedState = 'failed';
          diagnostics.rewardedError = formatAdmobError(err);
          rewardedLoaded = false;
          recordEvent('Rewarded failed', err);
        });
      } catch (e) { /* ignore */ }

      nativeReady = true;
      console.log('[AdMob] Native ready! Using banner:', AD_CONFIG.banner);
      prepareInterstitial();
      prepareRewarded();
    } catch (e) {
      console.error('[AdMob] Initialization exception:', e);
      diagnostics.initialized = false;
      diagnostics.initError = formatAdmobError(e);
      nativeReady = false;
    }
  },

  // Called when internet connection is restored to refresh ads
  async onNetworkRestored() {
    console.log('[AdMob] Network restored! Checking ad status...');
    if (!isNative() || !nativeReady) return;

    if (!interstitialLoaded) {
      prepareInterstitial();
    }
    if (!rewardedLoaded) {
      prepareRewarded();
    }
    if (!bannerVisible && !Save.isAdFree()) {
      this.showBanner();
    }
  },

  // Whether ads can be served on current platform
  available() {
    if (isNative()) return nativeReady;
    return true; // Web falls back smoothly to instant grant
  },

  rewardedAvailable() {
    if (isNative()) return nativeReady && rewardedLoaded;
    return true;
  },

  isAdFree() {
    return Save.isAdFree();
  },

  getDiagnostics() {
    return {
      ...diagnostics,
      isNative: isNative(),
      nativeReady,
      isEmulator: isEmulator(),
      isTestMode: isTestModeActive(),
      adMode: getAdMode(),
      testDevices: getRegisteredTestDevices(),
      activeConfig: getActiveAdConfig(),
      interstitialLoaded,
      rewardedLoaded,
      bannerVisible,
    };
  },

  addTestDevice(deviceId) {
    if (!deviceId) return;
    const current = getRegisteredTestDevices();
    const cleanId = String(deviceId).trim().toUpperCase();
    if (!current.includes(cleanId)) {
      current.push(cleanId);
      saveRegisteredTestDevices(current);
      console.log(`[AdMob] Test device added: ${cleanId}. Reinitializing...`);
      this.init({ onBannerHeight });
    }
  },

  removeTestDevice(deviceId) {
    const current = getRegisteredTestDevices().filter(id => id !== deviceId);
    saveRegisteredTestDevices(current);
    console.log(`[AdMob] Test device removed: ${deviceId}. Reinitializing...`);
    this.init({ onBannerHeight });
  },

  setAdMode(mode) {
    setAdMode(mode);
    console.log(`[AdMob] Ad mode changed to: ${mode}. Reinitializing...`);
    this.init({ onBannerHeight });
  },

  async showBanner() {
    if (Save.isAdFree()) {
      await this.hideBanner();
      onBannerHeight(0);
      return;
    }
    if (!isNative() || !nativeReady || !plugin) {
      onBannerHeight(0);
      return;
    }
    const adId = AD_CONFIG.banner;
    try {
      diagnostics.bannerState = 'loading';
      diagnostics.bannerError = null;
      console.log('[AdMob] Showing banner with ID:', adId);
      await plugin.showBanner({
        adId,
        adSize: 'ADAPTIVE_BANNER',
        position: 'BOTTOM_CENTER',
        margin: 0,
      });
      bannerVisible = true;
      recordEvent('Banner show request dispatched');
    } catch (e) {
      const msg = formatAdmobError(e);
      diagnostics.bannerState = 'failed';
      diagnostics.bannerError = msg;
      recordEvent('showBanner failed', e);
      onBannerHeight(0);
    }
  },

  async hideBanner() {
    if (!isNative() || !nativeReady || !plugin) {
      onBannerHeight(0);
      return;
    }
    try {
      await plugin.hideBanner();
      bannerVisible = false;
      diagnostics.bannerState = 'idle';
    } catch (e) { /* ignore */ }
    onBannerHeight(0);
  },

  async resumeBanner() {
    if (Save.isAdFree() || !isNative() || !nativeReady || !plugin) return;
    try { await plugin.resumeBanner(); } catch (e) { /* ignore */ }
  },

  shouldInterstitial(level) {
    if (Save.isAdFree()) return false;
    if (!this.available() || level < INTERSTITIAL_MIN_LEVEL) return false;
    winsSinceAd++;
    if (winsSinceAd < INTERSTITIAL_EVERY) return false;
    if (Date.now() - lastInterstitialAt < INTERSTITIAL_GAP_MS) return false;
    return true;
  },

  async interstitial() {
    winsSinceAd = 0;
    lastInterstitialAt = Date.now();

    if (!isNative()) {
      if (WEB_AD_CONFIG.enabled && window.aiStudioWebAds && typeof window.aiStudioWebAds.showInterstitial === 'function') {
        try { await window.aiStudioWebAds.showInterstitial(); } catch (e) { /* continue */ }
      }
      return;
    }

    if (!nativeReady || !interstitialLoaded || !plugin) {
      prepareInterstitial();
      return;
    }

    try {
      console.log('[AdMob] Showing interstitial...');
      const dismissed = once(['interstitialAdDismissed', 'interstitialAdFailedToShow'], 60000);
      await plugin.showInterstitial();
      const res = await dismissed;
      recordEvent('Interstitial dismissed', res);
    } catch (e) {
      recordEvent('showInterstitial failed', e);
    }

    interstitialLoaded = false;
    diagnostics.interstitialState = 'idle';
    prepareInterstitial();
  },

  async rewarded() {
    if (!isNative()) {
      if (WEB_AD_CONFIG.enabled && window.aiStudioWebAds && typeof window.aiStudioWebAds.showRewarded === 'function') {
        try {
          const ok = await window.aiStudioWebAds.showRewarded();
          return !!ok;
        } catch (e) {
          return true;
        }
      }
      return true;
    }

    if (!nativeReady || !plugin) return false;
    if (!rewardedLoaded) {
      await prepareRewarded();
      if (!rewardedLoaded) return false;
    }

    let earned = false;
    try {
      console.log('[AdMob] Showing rewarded video...');
      const handle = plugin.addListener('onRewardedVideoAdReward', (item) => {
        console.log('[AdMob] Rewarded ad reward earned:', item);
        earned = true;
      });
      const dismissed = once(['onRewardedVideoAdDismissed', 'onRewardedVideoAdFailedToShow'], 120000);
      const item = await plugin.showRewardVideoAd();
      if (item && typeof item.amount === 'number' && item.amount > 0) earned = true;
      await dismissed;
      try { (await handle).remove(); } catch (e) { /* ignore */ }
      recordEvent(`Rewarded video completed (earned=${earned})`);
    } catch (e) {
      recordEvent('showRewardVideoAd failed', e);
    }

    rewardedLoaded = false;
    diagnostics.rewardedState = 'idle';
    prepareRewarded();
    return earned;
  },
};
