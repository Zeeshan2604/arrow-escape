# How to Implement & Activate Ads in Arrow Escape

This guide explains how to implement and activate ads in **Arrow Escape** across both **Mobile (Google AdMob)** and **Web (Google AdSense H5, GameDistribution, CrazyGames, or custom web networks)** without annoying players.

---

## 1. Where Ads Are Placed (Non-Spammy Architecture)

To maximize revenue while maintaining high player retention and 5-star ratings, ads are integrated only at natural pause points:

| Placement | Type | Trigger / Context | Player Experience |
|---|---|---|---|
| **Out of Moves Rescue** | Rewarded Video | When moves hit 0 on the puzzle | Player chooses: watch an ad for **+5 free moves**, spend coins, or retry. |
| **Hint Unlock** | Rewarded Video | When free hints are exhausted | Player chooses: watch an ad for **1 free hint** or spend coins. |
| **Daily Reward Booster** | Rewarded Video | Daily streak login card | Player can double daily streak coins (e.g. 50 coins ➔ 100 coins). |
| **Level Clear Interstitial** | Interstitial | Tapping **Next** after a win | Capped to at most **once every 3 wins**, minimum **2.5 minutes** apart, and **never before level 6**. Never shows on a loss. |
| **Bottom Banner** | Adaptive Banner | Bottom of menus & game board | Anchored at the bottom with reserved layout margin; never overlaps touch controls or board tiles. |

---

## 2. Implementing Mobile Ads (Google AdMob for Android & iOS)

### Step 1: Create Your Google AdMob Account & Ad Units
1. Go to [https://admob.google.com](https://admob.google.com) and sign in.
2. Click **Apps > Add App**:
   - Platform: **Android** (or iOS).
   - Is the app listed on an app store?: Select **No** (you can link it after launch).
   - App name: **Arrow Escape**.
3. Note your **AdMob App ID** (format: `ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY`, notice the `~`).
4. Click **Ad Units > Add Ad Unit** and create three ad units:
   - **Banner**: Name it `Arrow Escape Banner` ➔ gives unit ID `ca-app-pub-XXXXXXXXXXXXXXXX/1111111111`
   - **Interstitial**: Name it `Arrow Escape Interstitial` ➔ gives unit ID `ca-app-pub-XXXXXXXXXXXXXXXX/2222222222`
   - **Rewarded**: Name it `Arrow Escape Rewarded` ➔ gives unit ID `ca-app-pub-XXXXXXXXXXXXXXXX/3333333333`

### Step 2: Paste the Ad Unit IDs into `www/js/ads.js`
Open `www/js/ads.js` and paste your three ad unit IDs into `AD_CONFIG`:

```javascript
export const AD_CONFIG = {
  banner: 'ca-app-pub-2045017572246251/9441146752',
  interstitial: 'ca-app-pub-2045017572246251/9309199096',
  rewarded: 'ca-app-pub-2045017572246251/8922272000',
};
```
> **Note**: These are now configured in `www/js/ads.js`.

### Step 3: Add Your AdMob App ID to `AndroidManifest.xml`
In your Android project (`android/app/src/main/AndroidManifest.xml`), inside the `<application ...>` tag, the App ID has been added:

```xml
<meta-data
    android:name="com.google.android.gms.ads.APPLICATION_ID"
    android:value="ca-app-pub-2045017572246251~8003856281"/>
```

### Step 4: Register Your Test Device (Prevent Invalid Traffic Penalties)
When testing live AdMob ads on your personal smartphone, Google requires registering your device so your test taps do not count as invalid traffic:
1. Run the app on your phone once.
2. In Android Studio's **Logcat** window, search for `AdMob` or `RequestConfiguration`.
3. Copy the 32-character test device ID string and paste it into `TEST_DEVICES` in `www/js/ads.js`:
```javascript
export const TEST_DEVICES = ['33BE2250B43518CCDA7DE426D04EE231'];
```

### Step 5: Sync & Build
Run in your terminal:
```bash
npm install
npx cap sync android
```
Then build your debug APK or signed `.aab` in Android Studio.

---

## 3. Implementing Web Ads (Google AdSense H5, GameDistribution, CrazyGames)

Arrow Escape is pre-wired with an ad adapter hook (`window.aiStudioWebAds`) for web publishing:

### Option A: Google AdSense for Games (H5 Game Ads)
1. In Google AdSense, request access to **AdSense for Games (H5 Ads)**.
2. Add the AdSense script tag to the `<head>` of `www/index.html`:
```html
<script async
  data-ad-client="ca-pub-XXXXXXXXXXXXXXXX"
  data-ad-frequency-hint="150s"
  src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js">
</script>
```
3. Set `WEB_AD_CONFIG.enabled = true` in `www/js/ads.js`:
```javascript
export const WEB_AD_CONFIG = {
  enabled: true,
  provider: 'adsense',
  gameId: 'ca-pub-XXXXXXXXXXXXXXXX',
};
```
4. Define the web bridge in `www/index.html` or a lightweight helper:
```javascript
window.aiStudioWebAds = {
  showInterstitial: () => new Promise(resolve => {
    if (window.adBreak) window.adBreak({ type: 'next', name: 'level_win', afterAd: resolve });
    else resolve();
  }),
  showRewarded: () => new Promise(resolve => {
    if (window.adBreak) {
      window.adBreak({
        type: 'reward',
        name: 'rewarded_perk',
        beforeReward: (showAdFn) => showAdFn(),
        adDismissed: () => resolve(false),
        adViewed: () => resolve(true),
      });
    } else resolve(true);
  })
};
```

### Option B: HTML5 Game Portals (GameDistribution / CrazyGames / Poki)
If distributing through game portals:
1. Include the portal's SDK in `www/index.html`.
2. Connect their SDK methods to `window.aiStudioWebAds`:
   - Interstitial ➔ `gdsdk.showAd()` or `CrazyGames.SDK.ad.requestAd('midgame')`
   - Rewarded ➔ `CrazyGames.SDK.ad.requestAd('rewarded')`

---

## 4. Browser Preview & Local Testing

- **No Test Screens**: The annoying test ad popup overlays (`.sim-ad`) have been removed.
- **Instant Reward Fulfillment**: While running in a desktop browser or development server without live web ad tags, clicking a rewarded ad (like +5 moves or free hints) immediately unlocks the reward, allowing smooth testing of all gameplay loops without artificial delays.
