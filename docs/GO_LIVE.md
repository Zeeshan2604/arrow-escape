# Go live: every code change once you have the AdMob ids and a Play Console account

Do these in order on the personal computer, in the cloned project. Each step says the file, the exact code, and how to check it. Prerequisite: `docs/BUILD_APK.md` steps 1 to 3 are done (the `android\` folder exists).

What you need in hand:

| Item | Where it comes from | Looks like |
|---|---|---|
| AdMob **App ID** | AdMob > Apps > Arrow Escape > App settings | `ca-app-pub-1234567890123456~1234567890` (tilde) |
| **Banner** ad unit id | AdMob > Apps > Arrow Escape > Ad units | `ca-app-pub-1234567890123456/1111111111` (slash) |
| **Interstitial** ad unit id | same | `ca-app-pub-1234567890123456/2222222222` |
| **Rewarded** ad unit id | same | `ca-app-pub-1234567890123456/3333333333` |
| Your phone's test device id | Logcat after the first launch (step 4) | 32 hex characters |
| Privacy policy URL | a page you host (step 7) | `https://yourname.github.io/arrow-escape/privacy` |

---

## 1. Ad unit ids in the game

File: `www\js\ads.js`, the block at the top. Your three live unit ids are already in place; confirm they match your AdMob console:

```js
export const AD_CONFIG = {
  banner: 'ca-app-pub-1234567890123456/1111111111',
  interstitial: 'ca-app-pub-1234567890123456/2222222222',
  rewarded: 'ca-app-pub-1234567890123456/3333333333',
};
```

Keep the quotes. The game validates the format (`ca-app-pub-` + 16 digits + `/` + 10 digits); if any of the three is wrong, ads stay silently off, so a typo shows up as "no ads", not as a crash.

Check: open the game in a browser, press F12, run in the console:

```js
(await import('/js/ads.js')).AD_CONFIG
```

All three strings should print.

---

## 2. App ID in the Android manifest

File: `android\app\src\main\AndroidManifest.xml`. Inside the `<application ...>` element (next to the existing `<activity>`), add:

```xml
<meta-data
    android:name="com.google.android.gms.ads.APPLICATION_ID"
    android:value="ca-app-pub-1234567890123456~1234567890" />
```

Use the id with the **tilde**. Without this line the app crashes on launch once the AdMob SDK is present.

While the file is open, lock portrait: add to the `<activity` tag that has `android:name=".MainActivity"`:

```xml
android:screenOrientation="portrait"
```

---

## 3. Version numbers

File: `android\app\build.gradle`, inside `defaultConfig { ... }`:

```groovy
versionCode 1
versionName "1.0"
```

For every later upload, raise `versionCode` by one and set a new `versionName`. Google Play rejects a bundle whose `versionCode` is not higher than the last one.

---

## 4. Register your own phone as a test device

This keeps your own taps from counting as invalid traffic. It shows test creatives **only on the listed phones**; every other player sees real ads.

1. Build and install the app (step 6 below, or a debug build), run it, then in Android Studio open **Logcat** and filter for `Ads`. You will see a line like:

   `Use RequestConfiguration.Builder().setTestDeviceIds(Arrays.asList("ABCDEF0123456789ABCDEF0123456789"))`

2. File: `www\js\ads.js`, paste the id:

```js
export const TEST_DEVICES = ['ABCDEF0123456789ABCDEF0123456789'];
```

3. Rebuild. Add more ids to the array for other phones you test on.

---

## 5. Release signing

Once, create the keystore (keep the file and both passwords forever; losing it means you can never update the app):

```powershell
& "$env:JAVA_HOME\bin\keytool.exe" -genkeypair -v -keystore C:\Keys\arrow-escape.jks -alias arrowescape -keyalg RSA -keysize 2048 -validity 10000
```

File: `android\key.properties` (new file, already git-ignored):

```
storeFile=C:/Keys/arrow-escape.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=arrowescape
keyPassword=YOUR_KEY_PASSWORD
```

File: `android\app\build.gradle`. Above the `android {` line add:

```groovy
def keystoreProperties = new Properties()
def keystorePropertiesFile = rootProject.file("key.properties")
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}
```

Inside `android { ... }` add:

```groovy
signingConfigs {
    release {
        storeFile file(keystoreProperties['storeFile'])
        storePassword keystoreProperties['storePassword']
        keyAlias keystoreProperties['keyAlias']
        keyPassword keystoreProperties['keyPassword']
    }
}
```

And inside the existing `buildTypes { release { ... } }` add one line:

```groovy
signingConfig signingConfigs.release
```

---

## 6. Build the signed bundle

```powershell
npx cap sync android
cd android
.\gradlew.bat bundleRelease
cd ..
```

Output: `android\app\build\outputs\bundle\release\app-release.aab`. This is the file you upload. For a signed APK to install directly on a phone, run `.\gradlew.bat assembleRelease` instead; it lands in `android\app\build\outputs\apk\release\`.

---

## 7. Two small web pages Google requires

Both can live on a free GitHub Pages site (repository Settings > Pages > deploy from the `main` branch, folder `/docs`), giving you `https://YOURNAME.github.io/arrow-escape/...`.

**Privacy policy** (`privacy.html` or `privacy.md`), minimum content:

```
Arrow Escape privacy policy

Arrow Escape stores your game progress (levels, stars, coins, settings) only on your device.
It does not create accounts and does not upload your progress.

The app shows ads through Google AdMob. AdMob may collect the device's advertising ID and
coarse device information to serve and measure ads. In the EU/UK you are asked for consent
on first launch. See Google's policy: https://policies.google.com/technologies/ads

Contact: YOUR_EMAIL
Last updated: DATE
```

**app-ads.txt**, placed at the ROOT of the website (`https://YOURDOMAIN/app-ads.txt`). AdMob shows the exact line under **Apps > View all apps > Set up app-ads.txt**; it looks like:

```
google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0
```

Then in Play Console > Store listing, set **Developer website** to that domain, and in AdMob press **Check for updates** on the app-ads.txt page.

---

## 8. Play Console entries that mention ads

Not code, but they must match what the app does:

- **App content > Ads**: Yes, contains ads.
- **App content > Data safety**: Data collected: *Device or other IDs* (Advertising ID); purpose *Advertising or marketing*; collected by a third-party SDK (Google AdMob); shared with Google; not sold; users can opt out via the consent prompt. Game progress: not collected.
- **App content > Privacy policy**: the URL from step 7.
- **App content > Target audience**: 13 and over.

---

## 9. Final checks on the installed release build

Install the release APK/AAB (internal testing track or `adb install`) and confirm:

- [ ] The home screen shows a banner at the bottom and the layout has moved up to make room.
- [ ] Lose a level: "Watch ad · +5 moves" appears, the video plays, 5 moves are granted only after it finishes.
- [ ] Use 3 hints: the hint chooser offers the ad; it grants a hint after the video.
- [ ] Daily reward: "Watch ad · double it" doubles the coins after the video.
- [ ] Win three levels from level 6 onward: an interstitial appears on the third Next, and not again within 2.5 minutes.
- [ ] On your own phone the ads say "Test Ad" in the corner (test device registered); on another phone they are real.
- [ ] No ad shows on the first five levels, on a loss, or when going back to the menu.

If the banner never appears on a brand-new AdMob account, wait: new ad units can take up to an hour, and new accounts a few days, before serving. The app handles that silently.
