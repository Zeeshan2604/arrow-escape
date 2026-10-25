# Building the Arrow Escape APK

This guide takes the game from this folder to an installable Android APK, and then to a signed bundle for Google Play. It is written for a Windows personal computer where you are allowed to install software. Every command goes in **PowerShell** unless stated otherwise.

The game is plain HTML, CSS and JavaScript in `www/`. [Capacitor](https://capacitorjs.com) wraps that folder in a native Android app. Nothing in the game needs to change for the build.

---

## 0. What you need

| Tool | Version | Download |
|---|---|---|
| Node.js | 22 LTS or newer | https://nodejs.org (click the LTS button) |
| Android Studio | 2025.2.1 or newer | https://developer.android.com/studio |
| Git | any recent | https://git-scm.com/download/win |

Android Studio bundles its own Java (JDK), so you do not install Java separately.

Disk space: about 10 GB for Android Studio plus the SDK. The first build also downloads Gradle (a few hundred MB).

---

## 1. Get the game folder onto the personal computer

Pick one:

**A. Through GitHub (recommended, also gives you backups)**

On the work laptop, in `C:\Zee\GDev\arrow-escape`:

```powershell
git init -b main
git add .
git commit -m "Arrow Escape"
git remote add origin https://github.com/YOUR_USERNAME/arrow-escape.git
git push -u origin main
```

On the personal computer:

```powershell
git clone https://github.com/YOUR_USERNAME/arrow-escape.git
cd arrow-escape
```

**B. Copy the folder**

Zip `C:\Zee\GDev\arrow-escape` (right-click > Send to > Compressed folder), move it by USB stick or cloud drive, unzip it somewhere like `C:\Dev\arrow-escape`, then open PowerShell there:

```powershell
cd C:\Dev\arrow-escape
```

Either way the folder must contain `www\`, `package.json`, `capacitor.config.json` and this file.

---

## 2. Install the tools (once)

1. Install **Node.js** with the default options. Close and reopen PowerShell, then check:

   ```powershell
   node -v
   ```

   You should see `v22.x.x` or higher.

2. Install **Android Studio** with the default options. On first launch choose **Standard** setup and let it download the SDK.

3. In Android Studio open **More Actions > SDK Manager** (or **Settings > Languages & Frameworks > Android SDK**):
   - **SDK Platforms** tab: tick **Android 16 (API 36)** (or the newest listed).
   - **SDK Tools** tab: tick **Android SDK Build-Tools**, **Android SDK Platform-Tools** and **Android SDK Command-line Tools**.
   - Click **Apply**, accept the licences, wait for the download.

4. Tell the build tools where Java and the SDK are. Run these once (they persist):

   ```powershell
   [Environment]::SetEnvironmentVariable("JAVA_HOME", "C:\Program Files\Android\Android Studio\jbr", "User")
   [Environment]::SetEnvironmentVariable("ANDROID_HOME", "$env:LOCALAPPDATA\Android\Sdk", "User")
   ```

   Close and reopen PowerShell afterwards.

---

## 3. Create the Android project (once)

In the game folder:

```powershell
npm install
npx cap add android
```

`npm install` fetches Capacitor. `npx cap add android` creates the `android\` folder: a normal Android Studio project that loads `www\`. The app id (`com.zee.arrowescape`) and name come from `capacitor.config.json`.

If you use GitHub, commit the new folder so you never redo this step:

```powershell
git add android
git commit -m "Add Android project"
git push
```

---

## 4. Build the debug APK

Every build starts by copying the latest `www\` into the Android project:

```powershell
npx cap sync android
```

Then build:

```powershell
cd android
.\gradlew.bat assembleDebug
cd ..
```

The first run downloads Gradle and dependencies and can take 5 to 10 minutes. Later builds take under a minute. Success ends with `BUILD SUCCESSFUL`, and the APK is at:

```
android\app\build\outputs\apk\debug\app-debug.apk
```

Prefer clicking? Run `npx cap open android`, wait for Android Studio to finish indexing, then **Build > Build App Bundle(s) / APK(s) > Build APK(s)** and click **locate** in the notification.

---

## 5. Install the APK on your phone

**Without a cable**: copy `app-debug.apk` to the phone (email it to yourself, Google Drive, WhatsApp "document", or USB file copy). Tap the file on the phone. Android asks to allow installs from that app; allow it once. Tap Install.

**With a cable**: on the phone go to **Settings > About phone** and tap **Build number** seven times to enable Developer options, then turn on **Settings > System > Developer options > USB debugging**. Plug in the phone, accept the "Allow USB debugging" prompt, then:

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r android\app\build\outputs\apk\debug\app-debug.apk
```

The app appears as "Arrow Escape" in the launcher.

---

## 6. Polish before sharing (recommended)

### Lock portrait orientation

Open `android\app\src\main\AndroidManifest.xml` and, inside the `<activity` tag that has `android:name=".MainActivity"`, add this attribute:

```xml
android:screenOrientation="portrait"
```

### App icon

The icon is ready in `www\icons\icon-512.png` (master: `www\icon.svg`).

1. `npx cap open android`
2. In the Project panel right-click **app > res**, choose **New > Image Asset**.
3. Icon type **Launcher Icons (Adaptive and Legacy)**. Foreground layer: **Image**, path `www\icons\icon-512.png`. Use the **Resize** slider so the board sits inside the safe-zone circle (around 70 to 80 percent).
4. Background layer: **Color**, `#0F1630`.
5. **Next > Finish**. Rebuild (step 4).

### AdMob app id (required, or the app crashes on launch)

The ads plugin is installed by `npm install` and copied into the Android project by `npx cap sync android`, but the native side needs your AdMob **App ID** (the id with a `~`, from AdMob > Apps). Open `android\app\src\main\AndroidManifest.xml` and inside `<application ... >` add:

```xml
<meta-data
    android:name="com.google.android.gms.ads.APPLICATION_ID"
    android:value="ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY"/>
```

Then paste your three ad unit ids into `www\js\ads.js`. `docs/PUBLISHING.md` section 2 shows where each id comes from. Until the unit ids are in, the app runs with ads switched off.

### Splash screen colour

Already set to the game's navy through `capacitor.config.json`. Nothing to do.

### Version number

Before each new APK you hand out, bump both values in `android\app\build.gradle` under `defaultConfig`:

```groovy
versionCode 2        // whole number, must always go up
versionName "1.1"    // what users see
```

---

## 7. Signed release build for Google Play

Google Play accepts a signed **.aab** (app bundle), not the debug APK.

### 7a. Create your signing key (once, keep it forever)

```powershell
& "$env:JAVA_HOME\bin\keytool.exe" -genkeypair -v -keystore C:\Keys\arrow-escape.jks -alias arrowescape -keyalg RSA -keysize 2048 -validity 10000
```

Create `C:\Keys` first if it does not exist. Answer the prompts (name, organisation, two passwords). Back this file up somewhere safe. If you lose it you can never update the app on Google Play.

### 7b. Tell Gradle about the key

Create `android\key.properties` (this file is git-ignored):

```
storeFile=C:/Keys/arrow-escape.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=arrowescape
keyPassword=YOUR_KEY_PASSWORD
```

Open `android\app\build.gradle`. Above the line `android {` add:

```groovy
def keystoreProperties = new Properties()
def keystorePropertiesFile = rootProject.file("key.properties")
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}
```

Inside the `android { ... }` block add:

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

and inside the existing `buildTypes { release { ... } }` add:

```groovy
signingConfig signingConfigs.release
```

### 7c. Build the bundle

```powershell
npx cap sync android
cd android
.\gradlew.bat bundleRelease
cd ..
```

Output:

```
android\app\build\outputs\bundle\release\app-release.aab
```

Upload that file in the [Google Play Console](https://play.google.com/console) (one-time 25 USD developer registration). For a signed APK to share directly instead, run `.\gradlew.bat assembleRelease`; it lands in `android\app\build\outputs\apk\release\app-release.apk`.

---

## 8. Updating the game later

1. Change files in `www\` (on either computer), test in a browser with `scripts/serve.ps1`.
2. Move the changes to the personal computer (git pull, or copy the `www\` folder over).
3. `npx cap sync android`, then rebuild (step 4 or 7c).
4. Bump the version numbers (step 6) before publishing.

---

## Troubleshooting

| Message | Fix |
|---|---|
| `'node' is not recognized` | Reopen PowerShell after installing Node, or reinstall with the "Add to PATH" option ticked. |
| `JAVA_HOME is not set` or `Unable to locate a Java Runtime` | Run the two `SetEnvironmentVariable` commands in step 2.4, reopen PowerShell. Confirm with `echo $env:JAVA_HOME`. |
| `SDK location not found` | Set `ANDROID_HOME` (step 2.4) or create `android\local.properties` with `sdk.dir=C:\\Users\\YOU\\AppData\\Local\\Android\\Sdk`. |
| `Failed to install the following Android SDK packages as some licences have not been accepted` | Open SDK Manager in Android Studio and accept the licences, or run `& "$env:ANDROID_HOME\cmdline-tools\latest\bin\sdkmanager.bat" --licenses`. |
| `Could not resolve ...` during the first Gradle run | Network or proxy problem. Retry; on a corporate network switch to a personal connection. |
| Build is very slow | First build only. Later builds reuse the downloaded Gradle and dependencies. |
| Blank white screen in the app | You skipped `npx cap sync android` after changing `www\`, or the device WebView is very old. Update "Android System WebView" from the Play Store. |
| `adb` not recognised | Use the full path shown in step 5, or add `%LOCALAPPDATA%\Android\Sdk\platform-tools` to PATH. |
| Phone says "App not installed" | A different build with the same id is installed (debug vs release). Uninstall the old one first. |
