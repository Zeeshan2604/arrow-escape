# Publishing Arrow Escape on Google Play with ads

Read `docs/BUILD_APK.md` first: it gets you to a signed `.aab`. When you have the AdMob ids in hand, `docs/GO_LIVE.md` lists every code change to make, in order, with the exact code. This file covers the two accounts you need (Google Play Console and AdMob), how the ads in the game are wired, what to replace before release, and the store listing checklist.

---

## 1. How ads are placed in the game (and why it is not spammy)

| Placement | When it shows | Player control |
|---|---|---|
| **Banner** (small, bottom of screen) | Home, level map and during play. The layout reserves space for it, so it never covers the board or buttons. | Always visible, never interrupts. |
| **Interstitial** (full screen) | Only when the player taps **Next** after winning a level, at most **once every 3 wins**, never within **2.5 minutes** of the previous one, and **never before level 6** (the tutorial). Never on a loss, never when leaving to the menu. | Dismiss with the X. |
| **Rewarded video** (opt-in) | Three offers, each as a button next to the coin option: **+5 moves** on the out-of-moves screen, **a free hint** once the 3 free hints are used, **double the daily login reward**. | Only plays if the player taps it. Reward is granted only when the video finishes. |

The caps live at the top of `www/js/ads.js` (`INTERSTITIAL_EVERY`, `INTERSTITIAL_GAP_MS`, `INTERSTITIAL_MIN_LEVEL`). Tune them from AdMob data later; this starting point is on the gentle side of what casual puzzle games do.

The game contains **no test ads**. On the phone, ads stay completely off until your three real AdMob unit ids are pasted into `www/js/ads.js`; after that only your live units are used. If the AdMob plugin is missing or the device is offline, every ad call silently does nothing and the coin options remain. In a plain browser on localhost a clearly labelled **simulated** video stands in for the rewarded and interstitial placements so you can check those flows while developing; the banner is not simulated. The simulator never runs inside the Android app (switch it off with `SIMULATE_IN_BROWSER = false` if you prefer).

---

## 2. AdMob account and ad units

1. Go to https://admob.google.com and sign in with the Google account you will use for Play.
2. **Apps > Add app**: platform Android, "No, the app is not listed yet" (you can link it to the Play listing later), name **Arrow Escape**.
3. Note the **App ID** (looks like `ca-app-pub-1234567890123456~1234567890`).
4. **Ad units > Add ad unit**, create three:
   - **Banner** named `Arrow Escape Banner`
   - **Interstitial** named `Arrow Escape Interstitial`
   - **Rewarded** named `Arrow Escape Rewarded` (reward item `moves`, amount `5` is fine; the game decides the actual reward)
   Each gives an **Ad unit ID** (`ca-app-pub-…/…`).
5. **Payments**: add your address and bank details so earnings can be paid (threshold 100 USD).
6. Optional but recommended: **Privacy & messaging > GDPR**: create the EU consent message. The game already calls Google's consent flow on first launch; without a message configured the call is skipped harmlessly.

### Put the IDs into the project

- `www/js/ads.js`, the `AD_CONFIG` block at the top: your three live **ad unit ids** (banner, interstitial, rewarded) are already filled in. The game checks their format and keeps ads off if any is malformed.
- While developing with live ids, **never tap your own ads** on the device: Google suspends accounts for invalid traffic. Either leave the ids empty on development builds (ads off) or register your phone as a test device in AdMob (**Settings > Test devices**), which makes your live units serve test creatives only on that phone.
- `android/app/src/main/AndroidManifest.xml`: inside `<application>` add

  ```xml
  <meta-data
      android:name="com.google.android.gms.ads.APPLICATION_ID"
      android:value="ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY"/>
  ```

  using your **App ID** (the one with `~`). The app crashes at start if this is missing, so do it before the first native build with ads.

- The plugin itself is already in `package.json`; `npm install` then `npx cap sync android` pull it into the Android project.

### app-ads.txt (required by Google for app ads)

Host a text file at `https://YOURDOMAIN/app-ads.txt` containing the line AdMob shows under **Apps > View all apps > Set up app-ads.txt**, and put that same domain as the **Developer website** in Play Console. If you have no domain yet, a free GitHub Pages site works.

---

## 3. Google Play Console

1. https://play.google.com/console, pay the one-time 25 USD registration, verify identity (can take a day or two).
2. **Create app**: name Arrow Escape, default language, **Game**, **Free**.
3. **Set up your app** checklist (left menu). Everything below is mandatory before you can publish:
   - **App access**: all functionality available without login.
   - **Ads**: Yes, this app contains ads.
   - **Content rating**: fill the questionnaire (puzzle game, no violence) to get an "Everyone" / PEGI 3 rating.
   - **Target audience**: 13+ (choosing "under 13" triggers family-policy requirements that AdMob must then follow). Do not say the app is designed for children unless you intend to meet those rules.
   - **Data safety**: declare that the app collects **Device or other IDs** and **Advertising ID** for advertising (collected by the AdMob SDK), shared with Google, not sold, optional for users (consent). Progress is stored on the device only.
   - **Privacy policy**: a public URL is required because of ads. A short policy that explains what AdMob collects and that game progress stays on the device is enough. Host it on the same site as `app-ads.txt`.
   - **Government apps / Financial features / Health**: No.
4. **Store listing**:
   - Short description (80 chars) and full description. Lead with the hook: tap arrows, clear the board, 200 levels, daily challenge.
   - **App icon** 512x512 PNG: `www/icons/icon-512.png`.
   - **Feature graphic** 1024x500 PNG: make one from the icon and title on the navy background.
   - **Phone screenshots**: at least 2, ideally 6 to 8, 1080x1920 or similar. Take them from the running game on a phone (the themes and chapters give variety). Avoid text overlays that promise things the game does not do.
5. **Release**: **Testing > Internal testing** first: upload `app-release.aab`, add your own email as a tester, install from the Play link and play for an hour. Then **Production > Create new release**, upload the same bundle, write release notes, **Review release > Start rollout**.

Review takes anywhere from a few hours to a week for a new account.

---

## 4. Pre-release checklist

- [ ] Your three AdMob unit ids pasted in `ads.js`
- [ ] Your AdMob App ID in `AndroidManifest.xml`
- [ ] `versionCode` / `versionName` bumped in `android/app/build.gradle`
- [ ] Portrait lock set in the manifest (see `docs/BUILD_APK.md`)
- [ ] App icon generated through Image Asset
- [ ] Signed `.aab` built with your own keystore (never the debug key)
- [ ] Privacy policy URL live and pasted into Play Console
- [ ] `app-ads.txt` live on the developer website
- [ ] Played through the first 10 levels, the daily, a loss with each recovery option, and a theme purchase on the installed build

---

## 5. Policies that get puzzle games rejected or demonetised

- Do not place a banner where a tap could land by accident (ours sits below the action buttons).
- Never show an interstitial on app open, on a loss, or in the middle of a level. Ours only runs on **Next** after a win with caps.
- Rewards must be delivered exactly as promised; the game grants them only on the AdMob "reward earned" callback.
- Never click or ask others to click your own ads. Register your own phone as a test device in AdMob so your taps never count.
- If you later add real-money purchases (for example "Remove ads"), use Google Play Billing; it is the only payment method allowed for digital goods.

---

## 6. After launch

- AdMob **Reports** show eCPM per placement. Rewarded video pays the most per impression, so keep the rewarded offers visible; interstitial caps can be loosened slightly if retention holds.
- Play Console **Statistics > Retention** tells you whether the ads hurt day-1 / day-7 retention. If day-1 drops after loosening interstitials, revert.
- Update flow: change `www/`, bump the version, `npx cap sync android`, build a new `.aab`, upload to Production.
