// Ads: Unified monetization engine supporting Google AdMob for native mobile
// apps (Android/iOS via Capacitor) and web ad partners (Google AdSense H5,
// GameDistribution, CrazyGames, or custom web ad adapters).
//
// Placements (designed to be player-friendly and non-spammy):
//   banner       - optional adaptive banner at screen bottom (native only)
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
// Paste your AdMob ad unit IDs here for Android/iOS releases.
// On mobile, ads remain off until valid IDs are provided.
// The App ID (with '~') goes in android/app/src/main/AndroidManifest.xml.
export const AD_CONFIG = {
  banner: 'ca-app-pub-2045017572246251/9441146752',        // e.g. 'ca-app-pub-1234567890123456/1111111111'
  interstitial: 'ca-app-pub-2045017572246251/9309199096',  // e.g. 'ca-app-pub-1234567890123456/2222222222'
  rewarded: 'ca-app-pub-2045017572246251/8922272000',      // e.g. 'ca-app-pub-1234567890123456/3333333333'
};

// Test device IDs (paste your device's hashed ID from Logcat to prevent invalid traffic penalties):
export const TEST_DEVICES = [];

// ---- 2. WEB AD PARTNER CONFIGURATION (BROWSER) -------------------------
// If publishing to the web or HTML5 game portals, configure provider details:
export const WEB_AD_CONFIG = {
  enabled: false,           // Set to true when embedding live web ad tags
  provider: 'generic',      // 'generic' | 'adsense' | 'gamedistribution' | 'crazygames'
  gameId: '',               // Partner game identifier if required by portal
};

// Non-spammy guardrails for interstitials:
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
let onBannerHeight = () => {};

// ---------- native helpers ----------
async function prepareInterstitial() {
  if (!nativeReady) return;
  try {
    await plugin.prepareInterstitial({ adId: AD_CONFIG.interstitial });
    interstitialLoaded = true;
  } catch (e) {
    interstitialLoaded = false;
  }
}

async function prepareRewarded() {
  if (!nativeReady) return;
  try {
    await plugin.prepareRewardVideoAd({ adId: AD_CONFIG.rewarded });
    rewardedLoaded = true;
  } catch (e) {
    rewardedLoaded = false;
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
      // Running on web browser: check if a web ad partner SDK hook is present
      if (window.aiStudioWebAds && typeof window.aiStudioWebAds.init === 'function') {
        try { await window.aiStudioWebAds.init(WEB_AD_CONFIG); } catch (e) { /* ignore */ }
      }
      return;
    }

    if (!configured()) {
      nativeReady = false;
      return; // Real IDs not pasted yet: native ads remain cleanly disabled
    }

    try {
      plugin = window.Capacitor.registerPlugin('AdMob');
      await plugin.initialize({ testingDevices: TEST_DEVICES });

      // Handle GDPR / UMP Consent if required
      try {
        const info = await plugin.requestConsentInfo({});
        if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') {
          await plugin.showConsentForm();
        }
      } catch (e) { /* consent optional / unconfigured */ }

      try {
        plugin.addListener('bannerAdSizeChanged', s => onBannerHeight((s && s.height) || 0));
      } catch (e) { /* ignore */ }

      nativeReady = true;
      prepareInterstitial();
      prepareRewarded();
    } catch (e) {
      nativeReady = false;
    }
  },

  // Whether ads can be served on current platform
  available() {
    if (isNative()) return nativeReady;
    return true; // Web is always capable (falls back smoothly to instant grant)
  },

  // Whether rewarded ads can be offered
  rewardedAvailable() {
    if (isNative()) return nativeReady && rewardedLoaded;
    return true; // Web always offers the rewarded option
  },

  isAdFree() {
    return Save.isAdFree();
  },

  async showBanner() {
    if (Save.isAdFree()) {
      await this.hideBanner();
      onBannerHeight(0);
      return;
    }
    if (!isNative() || !nativeReady) {
      onBannerHeight(0);
      return;
    }
    try {
      await plugin.showBanner({
        adId: AD_CONFIG.banner,
        adSize: 'ADAPTIVE_BANNER',
        position: 'BOTTOM_CENTER',
        margin: 0,
      });
    } catch (e) {
      onBannerHeight(0);
    }
  },

  async hideBanner() {
    if (!isNative() || !nativeReady) {
      onBannerHeight(0);
      return;
    }
    try { await plugin.hideBanner(); } catch (e) { /* ignore */ }
    onBannerHeight(0);
  },

  async resumeBanner() {
    if (Save.isAdFree() || !isNative() || !nativeReady) return;
    try { await plugin.resumeBanner(); } catch (e) { /* ignore */ }
  },

  // Called after winning a level to determine if an interstitial should be triggered
  shouldInterstitial(level) {
    if (Save.isAdFree()) return false;
    if (!this.available() || level < INTERSTITIAL_MIN_LEVEL) return false;
    winsSinceAd++;
    if (winsSinceAd < INTERSTITIAL_EVERY) return false;
    if (Date.now() - lastInterstitialAt < INTERSTITIAL_GAP_MS) return false;
    return true;
  },

  // Displays a spaced interstitial ad
  async interstitial() {
    winsSinceAd = 0;
    lastInterstitialAt = Date.now();

    // 1. Web partner hook (if integrated)
    if (!isNative()) {
      if (WEB_AD_CONFIG.enabled && window.aiStudioWebAds && typeof window.aiStudioWebAds.showInterstitial === 'function') {
        try { await window.aiStudioWebAds.showInterstitial(); } catch (e) { /* continue */ }
      }
      return; // In browser dev, resolves immediately without mock screens
    }

    // 2. Native AdMob
    if (!nativeReady || !interstitialLoaded) {
      prepareInterstitial();
      return;
    }

    try {
      const dismissed = once(['interstitialAdDismissed', 'interstitialAdFailedToShow'], 60000);
      await plugin.showInterstitial();
      await dismissed;
    } catch (e) {
      /* failed to show: continue smoothly without stalling user */
    }

    interstitialLoaded = false;
    prepareInterstitial();
  },

  // Rewarded ad. Resolves true only when the player earned the reward.
  async rewarded() {
    // 1. Web partner hook or instant browser fulfillment (no mock screens)
    if (!isNative()) {
      if (WEB_AD_CONFIG.enabled && window.aiStudioWebAds && typeof window.aiStudioWebAds.showRewarded === 'function') {
        try {
          const ok = await window.aiStudioWebAds.showRewarded();
          return !!ok;
        } catch (e) {
          return true; // Fallback to grant perk
        }
      }
      // Instant fulfillment in web mode without obstructive popup
      return true;
    }

    // 2. Native AdMob
    if (!nativeReady) return false;
    if (!rewardedLoaded) {
      await prepareRewarded();
      if (!rewardedLoaded) return false;
    }

    let earned = false;
    try {
      const handle = plugin.addListener('onRewardedVideoAdReward', () => { earned = true; });
      const dismissed = once(['onRewardedVideoAdDismissed', 'onRewardedVideoAdFailedToShow'], 120000);
      const item = await plugin.showRewardVideoAd();
      if (item && typeof item.amount === 'number' && item.amount > 0) earned = true;
      await dismissed;
      try { (await handle).remove(); } catch (e) { /* ignore */ }
    } catch (e) {
      /* failed to show */
    }

    rewardedLoaded = false;
    prepareRewarded();
    return earned;
  },
};
