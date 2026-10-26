# Game Security & Anti-Tamper Architecture Guide

This guide details the multi-layer security architecture implemented in **Arrow Escape** to prevent cheating, save-game manipulation, and binary tampering on both web and Android platforms.

---

## 1. Cryptographic Save Vault (`www/js/storage.js`)

In casual client games, saves stored in standard browser `localStorage` or WebView files can be easily edited using browser Developer Tools or root file explorers (e.g., editing `coins: 999999` or unlocking all levels).

Arrow Escape implements **Cryptographic Save Vault v2**:

### A. Algorithm Specification
- **Cipher**: `AES-GCM` (Advanced Encryption Standard in Galois/Counter Mode) with 256-bit key length.
- **Authentication**: AES-GCM provides authenticated encryption with an embedded tag. Any single-bit flip or character modification to the ciphertext throws an immediate cryptographic authentication error.
- **Integrity Seal**: A secondary independent `HMAC-SHA-256` signature calculated over `v (version) : c (sequence) : ts (timestamp) : data (ciphertext)`.
- **Key Derivation**: `PBKDF2` with 10,000 iterations using `SHA-256`, combining an internal application salt with a unique per-device installation entropy seed (`arrow_escape_dev_seed`).
- **Replay / Rollback Defense**: Uses a monotonic sequence counter (`_seq`) embedded both inside the encrypted plaintext and in the signed container header. A player cannot copy an older save file over a newer one or rewind failed levels.

### B. Encrypted Storage Format
Data stored in `localStorage.getItem('arrow_escape_secure_v2')`:
```json
{
  "v": 2,
  "c": 42,
  "ts": 1742080000000,
  "iv": "dGhpcyBpcyBhbiBpdg==",
  "data": "bXkgZW5jcnlwdGVkIHNhdmUgY2lwaGVydGV4dC4uLg==",
  "mac": "aG1hYyBzaWduYXR1cmUgdGFn...",
  "macHex": "9f83a21b47c0e812d62..."
}
```

### C. Tamper Detection & Recovery
- When `Save.init()` runs on boot:
  1. The container signature is re-computed and compared with `mac` and `macHex`.
  2. The AES-GCM tag is authenticated during hardware-accelerated decryption via Web Crypto API.
  3. The monotonic counter `_seq` is verified.
- **If tampering is detected**:
  - The tampered payload is rejected.
  - `notifyTamper()` triggers `Save.onTamper()`.
  - Safe default progression is restored gracefully without crashing or freezing.
  - A friendly in-game notification displays: *"Save data integrity check failed. Safe progress restored."*

---

## 2. Android APK Hardening & Anti-Decompilation

For the Android native release (Capacitor), multiple protections are active:

### A. R8 Shrinking & Code Obfuscation
Configured in `android/app/build.gradle`:
```groovy
buildTypes {
    release {
        minifyEnabled true
        shrinkResources true
        proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
    }
}
```
- **Class & Method Renaming**: Obfuscates internal Java/Kotlin class names into single-letter identifiers (`a.b.c`), making reverse engineering with APKTool, Jadx, or Ghidra extremely difficult.
- **Log Stripping**: Strips all `Log.d`, `Log.v`, and `Log.i` debug logging calls from the binary.
- **Dead Code Elimination**: Removes unused symbols and shrinks APK size.

### B. ProGuard Protection Rules (`android/app/proguard-rules.pro`)
- Safeguards `@JavascriptInterface` hooks so the Capacitor WebView bridge remains fast and functional.
- Preserves Google Mobile Ads (AdMob) SDK runtime interfaces.

### C. Google Play App Signing & Play Integrity (Recommended for Production)
When distributing through the Google Play Store:
1. **Play App Signing**:
   - Google signs your APK with a secure Google-managed key.
   - If a hacker modifies assets or scripts inside the APK and re-signs it with their own key, Google Play Protect flags the app as unauthorized and prevents installation over the original version.
2. **Play Integrity API**:
   - In Google Play Console under **Release > App Integrity**, enable Play Integrity.
   - This ensures the app is running on a genuine Android device that is certified by Google and hasn't been rooted or tampered with.

---

## 3. AdMob Emulator Testing & Coin Economy Rebalance

### A. AdMob on Android Studio Emulators (`www/js/ads.js`)
- **Why Live Ads Fail on Emulators**: Google AdMob strictly blocks live ad unit impressions from virtual devices and emulators to protect against invalid traffic penalties, returning `ERROR_CODE_NO_FILL` (Code 3).
- **Dual-Mode Configuration**: `www/js/ads.js` includes automatic emulator detection and official Google sample ad units:
  - Banner: `ca-app-pub-3940256099942544/6300978111`
  - Interstitial: `ca-app-pub-3940256099942544/1033173712`
  - Rewarded: `ca-app-pub-3940256099942544/5224354917`
- **Testing in Android Studio**: When launched on any AVD, the app initializes AdMob with `initializeForTesting: true` and `testingDevices: ['EMULATOR']`. Google's test banner will appear at the bottom with the "Test Ad" ribbon, and rewarded ads/interstitials will fill with 100% reliability.
- **For Release Builds**: When building your final signed APK/AAB for the Play Store, set `TEST_MODE.useTestAds = false` in `www/js/ads.js` to serve your live publisher ad units.

### B. Coin Economy Rebalance (`www/js/main.js` & `www/js/storage.js`)
- **Starting Coins**: Reduced from 200 to 100.
- **Level Win Rewards**:
  - Base clear: `8 + stars * 3` (11 for 1 star, 14 for 2 stars, 17 for 3 stars)
  - First-time clear bonus: `+5` (brings 3-star clear to 22 coins)
  - Combos and Win Streaks: Capped at `+2 to +4` coins
  - Average level clear reward: **15–25 coins**
- **Shop Balance**: With hints priced at 30 coins and extra moves at 50 coins, players must beat 1–2 levels to afford 1 hint, preventing hint spamming while keeping voluntary rewarded ads valuable.

