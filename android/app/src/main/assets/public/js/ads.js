// Ads: Google AdMob through the @capacitor-community/admob plugin on Android.
//
// Placements (deliberately light):
//   banner       - adaptive banner at the bottom of the menus and board
//   interstitial - only when the player taps Next after a win, at most every
//                  INTERSTITIAL_EVERY wins, never within INTERSTITIAL_GAP_MS of
//                  the last one, and never before level INTERSTITIAL_MIN_LEVEL
//   rewarded     - always the player's choice: +5 moves, a free hint, or
//                  doubling the daily login reward
//
// There are NO test ads in this file. In a plain browser (no Capacitor) the
// rewarded flows simply grant their reward so the game can be developed.

import { Save } from './storage.js';

// ---- YOUR ADMOB AD UNIT IDS (live) ----------------------------------------
export const AD_CONFIG = {
  banner: 'ca-app-pub-2045017572246251/9441146752',
  interstitial: 'ca-app-pub-2045017572246251/9309199096',
  rewarded: 'ca-app-pub-2045017572246251/8922272000',
};
// Your own phones, so that YOUR taps never count as real ad traffic (Google
// suspends accounts for that). Paste the hashed device id that AdMob prints in
// Logcat on first launch. Other players are unaffected.
export const TEST_DEVICES = [];

const INTERSTITIAL_EVERY = 3;
const INTERSTITIAL_GAP_MS = 150000;
const INTERSTITIAL_MIN_LEVEL = 6;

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
let lastError = null;

function errText(err) {
  if (!err) return 'unknown';
  if (typeof err === 'string') return err;
  if (err.message) return err.message;
  try { return JSON.stringify(err); } catch (e) { return String(err); }
}

async function prepareInterstitial() {
  if (!nativeReady || !plugin) return;
  try { await plugin.prepareInterstitial({ adId: AD_CONFIG.interstitial }); interstitialLoaded = true; }
  catch (e) { interstitialLoaded = false; lastError = 'interstitial: ' + errText(e); }
}
async function prepareRewarded() {
  if (!nativeReady || !plugin) return;
  try { await plugin.prepareRewardVideoAd({ adId: AD_CONFIG.rewarded }); rewardedLoaded = true; }
  catch (e) { rewardedLoaded = false; lastError = 'rewarded: ' + errText(e); }
}
function once(eventNames, timeoutMs) {
  // Resolve on the first of several plugin events, or after a timeout.
  return new Promise(resolve => {
    let done = false;
    const handles = [];
    const finish = (v) => { if (done) return; done = true; handles.forEach(h => h && h.then && h.then(x => x && x.remove && x.remove())); resolve(v); };
    for (const name of eventNames) {
      try { handles.push(plugin.addListener(name, (data) => finish({ name, data }))); } catch (e) { /* ignore */ }
    }
    setTimeout(() => finish(null), timeoutMs);
  });
}

export const Ads = {
  async init(opts = {}) {
    onBannerHeight = opts.onBannerHeight || onBannerHeight;
    if (!isNative()) return;                       // browser: no ads, rewards are granted directly
    if (!configured()) { nativeReady = false; lastError = 'ad unit ids not configured'; return; }
    try {
      plugin = window.Capacitor.registerPlugin('AdMob');
      await plugin.initialize({ testingDevices: TEST_DEVICES });
      // EU/UK consent (Google UMP). Harmless elsewhere.
      try {
        const info = await plugin.requestConsentInfo({});
        if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') await plugin.showConsentForm();
      } catch (e) { /* consent not configured yet */ }
      try {
        plugin.addListener('bannerAdSizeChanged', s => onBannerHeight((s && s.height) || 0));
        plugin.addListener('bannerAdLoaded', () => { bannerVisible = true; });
        plugin.addListener('bannerAdFailedToLoad', err => { lastError = 'banner: ' + errText(err); });
        plugin.addListener('interstitialAdLoaded', () => { interstitialLoaded = true; });
        plugin.addListener('interstitialAdFailedToLoad', err => { interstitialLoaded = false; lastError = 'interstitial: ' + errText(err); });
        plugin.addListener('onRewardedVideoAdLoaded', () => { rewardedLoaded = true; });
        plugin.addListener('onRewardedVideoAdFailedToLoad', err => { rewardedLoaded = false; lastError = 'rewarded: ' + errText(err); });
      } catch (e) { /* ignore */ }
      nativeReady = true;
      prepareInterstitial();
      prepareRewarded();
    } catch (e) {
      nativeReady = false;   // plugin missing: the game simply runs without ads
      lastError = 'init: ' + errText(e);
    }
  },

  // Called when the connection comes back: reload anything that failed.
  async onNetworkRestored() {
    if (!isNative() || !nativeReady) return;
    if (!interstitialLoaded) prepareInterstitial();
    if (!rewardedLoaded) prepareRewarded();
    if (!bannerVisible && !Save.isAdFree()) this.showBanner();
  },

  available() { return isNative() ? nativeReady : true; },
  rewardedAvailable() { return isNative() ? (nativeReady && rewardedLoaded) : true; },
  isAdFree() { return Save.isAdFree(); },
  getDiagnostics() { return { isNative: isNative(), nativeReady, interstitialLoaded, rewardedLoaded, bannerVisible, lastError }; },

  async showBanner() {
    if (Save.isAdFree()) { await this.hideBanner(); return; }
    if (!isNative() || !nativeReady || !plugin) { onBannerHeight(0); return; }
    try {
      await plugin.showBanner({ adId: AD_CONFIG.banner, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0 });
      bannerVisible = true;
    } catch (e) { lastError = 'banner: ' + errText(e); onBannerHeight(0); }
  },
  async hideBanner() {
    if (!isNative() || !nativeReady || !plugin) { onBannerHeight(0); return; }
    try { await plugin.hideBanner(); bannerVisible = false; } catch (e) { /* ignore */ }
    onBannerHeight(0);
  },
  async resumeBanner() {
    if (Save.isAdFree() || !isNative() || !nativeReady || !plugin) return;
    try { await plugin.resumeBanner(); } catch (e) { /* ignore */ }
  },

  // Call after every campaign win. Returns true when an interstitial should run on Next.
  shouldInterstitial(level) {
    if (Save.isAdFree()) return false;
    if (!this.available() || level < INTERSTITIAL_MIN_LEVEL) return false;
    winsSinceAd++;
    if (winsSinceAd < INTERSTITIAL_EVERY) return false;
    if (Date.now() - lastInterstitialAt < INTERSTITIAL_GAP_MS) return false;
    return true;
  },
  // Shows the interstitial and resolves when it is dismissed (or at once if none is ready).
  async interstitial() {
    winsSinceAd = 0;
    lastInterstitialAt = Date.now();
    if (!isNative()) return;
    if (!nativeReady || !interstitialLoaded || !plugin) { prepareInterstitial(); return; }
    try {
      const dismissed = once(['interstitialAdDismissed', 'interstitialAdFailedToShow'], 60000);
      await plugin.showInterstitial();
      await dismissed;
    } catch (e) { lastError = 'interstitial: ' + errText(e); }
    interstitialLoaded = false;
    prepareInterstitial();
  },
  // Rewarded video. Resolves true only when the player earned the reward.
  async rewarded() {
    if (!isNative()) return true;                  // browser: grant directly (development)
    if (!nativeReady || !plugin) return false;
    if (!rewardedLoaded) { await prepareRewarded(); if (!rewardedLoaded) return false; }
    let earned = false;
    try {
      const handle = plugin.addListener('onRewardedVideoAdReward', () => { earned = true; });
      const dismissed = once(['onRewardedVideoAdDismissed', 'onRewardedVideoAdFailedToShow'], 120000);
      const item = await plugin.showRewardVideoAd();
      if (item && typeof item.amount === 'number' && item.amount > 0) earned = true;
      await dismissed;
      try { (await handle).remove(); } catch (e) { /* ignore */ }
    } catch (e) { lastError = 'rewarded: ' + errText(e); }
    rewardedLoaded = false;
    prepareRewarded();
    return earned;
  },
};
