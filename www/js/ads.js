// Ads: Google AdMob through the @capacitor-community/admob plugin on Android,
// and a visible simulator when the game runs in a plain browser so every
// placement can be tested on localhost.
//
// Placements (deliberately light):
//   banner       - small adaptive banner at the bottom of the menus and board
//   interstitial - only when the player taps Next after a win, at most every
//                  INTERSTITIAL_EVERY wins, never within INTERSTITIAL_GAP_MS of
//                  the last one, and never before level INTERSTITIAL_MIN_LEVEL
//   rewarded     - always the player's choice: +5 moves, a free hint, or
//                  doubling the daily login reward

// ---- YOUR ADMOB IDS ----------------------------------------------------
// Paste the three ad unit ids from your AdMob account here (PUBLISHING.md,
// section 2). Until all three are filled in, ads stay OFF on the phone: no
// test ads are ever shown. The App ID (the one with "~") goes into
// android/app/src/main/AndroidManifest.xml, not here.
export const AD_CONFIG = {
  banner: '',        // e.g. 'ca-app-pub-1234567890123456/1111111111'
  interstitial: '',  // e.g. 'ca-app-pub-1234567890123456/2222222222'
  rewarded: '',      // e.g. 'ca-app-pub-1234567890123456/3333333333'
};
// Your own phones, so that YOUR taps never count as real ad traffic (Google
// suspends accounts for that). Paste the hashed device id that AdMob prints in
// Logcat on first launch, e.g. 'A1B2C3D4E5F6...'. Other players are unaffected.
export const TEST_DEVICES = [];
// Browser-only simulator (labelled fake ads) so the placements can be checked on
// localhost. It never runs inside the Android app. Set to false to switch it off.
const SIMULATE_IN_BROWSER = true;
const isUnitId = (s) => /^ca-app-pub-\d{16}\/\d{10}$/.test(s || '');
const configured = () => isUnitId(AD_CONFIG.banner) && isUnitId(AD_CONFIG.interstitial) && isUnitId(AD_CONFIG.rewarded);

const INTERSTITIAL_EVERY = 3;
const INTERSTITIAL_GAP_MS = 150000;
const INTERSTITIAL_MIN_LEVEL = 6;

const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const isLocalDev = () => /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

let plugin = null;
let ready = false;          // native AdMob ready
let simulated = false;      // browser simulator active
let winsSinceAd = 0;
let lastInterstitialAt = 0;
let interstitialLoaded = false;
let rewardedLoaded = false;
let onBannerHeight = () => {};

// ---------- native helpers ----------
async function prepareInterstitial() {
  if (!ready) return;
  try { await plugin.prepareInterstitial({ adId: AD_CONFIG.interstitial }); interstitialLoaded = true; }
  catch (e) { interstitialLoaded = false; }
}
async function prepareRewarded() {
  if (!ready) return;
  try { await plugin.prepareRewardVideoAd({ adId: AD_CONFIG.rewarded }); rewardedLoaded = true; }
  catch (e) { rewardedLoaded = false; }
}
function once(eventNames, timeoutMs) {
  // Resolve on the first of several plugin events, or after a timeout.
  return new Promise(resolve => {
    let done = false;
    const handles = [];
    const finish = (v) => { if (done) return; done = true; handles.forEach(h => h.then && h.then(x => x.remove && x.remove())); resolve(v); };
    for (const name of eventNames) {
      try { handles.push(plugin.addListener(name, (data) => finish({ name, data }))); } catch (e) { /* ignore */ }
    }
    setTimeout(() => finish(null), timeoutMs);
  });
}

// ---------- browser simulator ----------
function simOverlay(kind, seconds) {
  // A clearly labelled fake ad so flows can be tested without the plugin.
  return new Promise(resolve => {
    let el = document.getElementById('sim-ad');
    if (!el) { el = document.createElement('div'); el.id = 'sim-ad'; el.className = 'sim-ad'; document.body.appendChild(el); }
    let left = seconds;
    const render = () => {
      el.innerHTML = `<div class="sim-ad-box"><div class="sim-ad-tag">TEST AD · ${kind}</div><div class="sim-ad-body">This is where an AdMob ${kind} would play.<br>On the phone the real ad shows here.</div><button class="btn btn-ghost sim-ad-btn" ${left > 0 ? 'disabled' : ''}>${left > 0 ? (kind === 'rewarded video' ? `Reward in ${left}s` : `Close in ${left}s`) : (kind === 'rewarded video' ? 'Collect reward' : 'Close')}</button></div>`;
      el.querySelector('.sim-ad-btn').onclick = () => { el.remove(); resolve(true); };
    };
    el.style.display = 'flex';
    render();
    const t = setInterval(() => { left--; render(); if (left <= 0) clearInterval(t); }, 1000);
  });
}
// The banner is not simulated in the browser: nothing is drawn and the layout
// keeps its full height. The real adaptive banner only exists on the phone.
function simBanner() { onBannerHeight(0); }

// ---------- public API ----------
export const Ads = {
  async init(opts = {}) {
    onBannerHeight = opts.onBannerHeight || onBannerHeight;
    if (!isNative()) { simulated = SIMULATE_IN_BROWSER && isLocalDev(); return; }
    if (!configured()) { ready = false; return; }   // real ids not pasted yet: no ads at all
    try {
      plugin = window.Capacitor.registerPlugin('AdMob');
      await plugin.initialize({ testingDevices: TEST_DEVICES });
      // EU/UK consent (Google UMP). Harmless elsewhere.
      try {
        const info = await plugin.requestConsentInfo({});
        if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') await plugin.showConsentForm();
      } catch (e) { /* consent not configured yet */ }
      try { plugin.addListener('bannerAdSizeChanged', s => onBannerHeight((s && s.height) || 0)); } catch (e) { /* ignore */ }
      ready = true;
      prepareInterstitial();
      prepareRewarded();
    } catch (e) {
      ready = false;   // plugin missing: the game simply runs without ads
    }
  },

  available() { return ready || simulated; },
  rewardedAvailable() { return (ready && rewardedLoaded) || simulated; },

  async showBanner() {
    if (simulated) { simBanner(); return; }
    if (!ready) return;
    try { await plugin.showBanner({ adId: AD_CONFIG.banner, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0 }); }
    catch (e) { onBannerHeight(0); }
  },
  async hideBanner() {
    if (simulated) { simBanner(); return; }
    if (!ready) return;
    try { await plugin.hideBanner(); } catch (e) { /* ignore */ }
    onBannerHeight(0);
  },
  async resumeBanner() {
    if (simulated) return;
    if (!ready) return;
    try { await plugin.resumeBanner(); } catch (e) { /* ignore */ }
  },

  // Call after every campaign win. Returns true when an interstitial should run on Next.
  shouldInterstitial(level) {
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
    if (simulated) { await simOverlay('interstitial', 2); return; }
    if (!ready || !interstitialLoaded) { prepareInterstitial(); return; }
    try {
      const dismissed = once(['interstitialAdDismissed', 'interstitialAdFailedToShow'], 60000);
      await plugin.showInterstitial();
      await dismissed;
    } catch (e) { /* failed to show: carry on */ }
    interstitialLoaded = false;
    prepareInterstitial();
  },
  // Rewarded video. Resolves true only when the player earned the reward.
  async rewarded() {
    if (simulated) return simOverlay('rewarded video', 3);
    if (!ready) return false;
    if (!rewardedLoaded) { await prepareRewarded(); if (!rewardedLoaded) return false; }
    let earned = false;
    try {
      const handle = plugin.addListener('onRewardedVideoAdReward', () => { earned = true; });
      const dismissed = once(['onRewardedVideoAdDismissed', 'onRewardedVideoAdFailedToShow'], 120000);
      const item = await plugin.showRewardVideoAd();
      if (item && typeof item.amount === 'number' && item.amount > 0) earned = true;
      await dismissed;
      try { (await handle).remove(); } catch (e) { /* ignore */ }
    } catch (e) { /* failed to show */ }
    rewardedLoaded = false;
    prepareRewarded();
    return earned;
  },
};
