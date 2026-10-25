# Cryptographic Anti-Tamper Security Architecture

An anti-tampering and data integrity engine for Arrow Escape, securing save files and game state using AES-GCM (256-bit) encryption, HMAC-SHA-256 integrity signatures, and Android R8 code obfuscation, with zero IAP or premium buy complexity.

## User Review & Critical Decisions

> [!IMPORTANT]
> The following decisions were confirmed to streamline the project and ensure robust security:

- **Confirmed Decision 1 (No Premium IAP)**: All In-App Purchases (IAP), store modals, and "Remove Ads" purchase flows are omitted completely. The monetization engine remains simple and clean with AdMob banners, spaced interstitials, and voluntary rewarded perks.
- **Confirmed Decision 2 (Tamper Detection Handling)**: If save data is manipulated or has an invalid signature, the system immediately rejects the corrupt payload, gracefully restores safe defaults, and displays a user toast notification: *"Save data integrity check failed. Safe progress restored."*
- **Confirmed Decision 3 (Security Scope)**: Combines Web Crypto API authenticated encryption (`AES-GCM` + `HMAC-SHA-256` checksum) with Android R8/ProGuard code minification, symbol stripping, and asset obfuscation in release APK builds.

---

## 1. Overview & Core Concept

- **What It Does**:
  1. **Cryptographic Save Vault**: Replaces plain JSON storage with an authenticated, encrypted container (`AES-GCM` 256-bit key derived via `PBKDF2`). Every save write embeds a monotonic sequence counter, timestamp, and HMAC-SHA-256 signature calculated over device-specific salt.
  2. **Active Tamper Rejection**: Any attempt to modify coins, unlock levels, edit stars in Developer Tools, or alter save strings breaks the cryptographic signature, triggering an instant defensive reset to safe defaults with user notification.
  3. **Android APK Hardening**: Configures ProGuard/R8 in the Android build system to obfuscate JavaScript bridge interfaces, minify Java/Kotlin classes, and strip debugging symbols to prevent reverse engineering.
- **Target Audience**: Players on Android and web browsers enjoying a fair, uncompromised puzzle progression.
- **Key Value**: Protects leaderboards, daily challenge streaks, and achievement progression against casual cheating and memory manipulation without adding any user-facing payment complexity.

---

## 2. User Experience & Visual Design

### User Experience Flows

1. **Normal Play**:
   - The encryption and validation pipeline runs seamlessly in milliseconds during boot and after each level win.
   - Gameplay, coin animations, chapter transitions, and settings operate with zero perceptible latency.
2. **Tamper Event Experience**:
   - If a user opens browser storage tools or an Android hex editor to modify coin counts or completed levels, the game detects the signature mismatch on load.
   - A clean toast appears: *"Save data integrity check failed. Safe progress restored."*
   - Default game state is restored gracefully without freezing or crashing the app.
3. **Settings & Clean Interface**:
   - Settings menu retains audio toggles, haptics, theme selection, and manual reset progress, with no cluttered purchase badges or store dialogs.

---

## 3. Key Product Decisions & Trade-Offs

### Decision 1: Exclusion of IAP / Premium Buy Feature
- **Chosen Approach**: Completely omit In-App Purchase modules, billing plugins, store dialogs, and receipt verification logic.
- **Why**: Keeps the application lightweight, eliminates Google Play Merchant account requirements and billing library dependencies, and keeps gameplay straightforward.
- **Alternatives Considered**: In-App Purchase plugin integration, rejected per user instruction.

### Decision 2: Monotonic Sequence Counter + HMAC Integrity
- **Chosen Approach**: State payloads are sealed with both an AES authentication tag and an external HMAC-SHA-256 checksum incorporating a strictly increasing counter `_seq`.
- **Why**: Prevents rollback attacks (where a player restores an older backup file to undo mistakes or exploit daily challenge streaks) and ensures total detection of single-byte edits.

### Decision 3: Android Release Minification (R8)
- **Chosen Approach**: Enable `minifyEnabled true` in `android/app/build.gradle` paired with tuned `proguard-rules.pro` rules to safeguard Capacitor bridge hooks while stripping class names and debug lines.
- **Why**: Prevents APK decompilation and extraction of internal salt constants using automated tools like APKTool or Jadx.

---

## 4. Technical Architecture & Data Strategy

### System Architecture Diagram

```
┌────────────────────────────────────────────────────────┐
│                   Arrow Escape Client                  │
└───────────────────────────┬────────────────────────────┘
                            │
               ┌────────────┴────────────┐
               ▼                         ▼
    ┌──────────────────────┐  ┌──────────────────────────┐
    │     Game State       │  │    Cryptographic Vault   │
    │  (coins, stars, etc) │  │   (AES-GCM + HMAC-SHA)   │
    └──────────┬───────────┘  └────────────┬─────────────┘
               │                           │
               ▼                           ▼
    ┌────────────────────────────────────────────────────┐
    │         Tamper Integrity Verification Engine       │
    ├────────────────────────────────────────────────────┤
    │  • Compute HMAC(salt, v, seq, ts, ciphertext)      │
    │  • Verify AES-GCM authentication tag               │
    │  • Verify monotonic sequence counter               │
    │  ┌─────────────────────────┬────────────────────┐  │
    │  │ Valid: Load state       │ Invalid / Tampered │  │
    │  │ Continue smooth game    │ Trigger alert      │  │
    │  │                         │ Restore defaults   │  │
    │  └─────────────────────────┴────────────────────┘  │
    └──────────────────────────┬─────────────────────────┘
                               │
                               ▼
    ┌────────────────────────────────────────────────────┐
    │      Encrypted Container in LocalStorage           │
    │      {"v":2,"c":12,"ts":...,"iv":...,"data":...}   │
    └────────────────────────────────────────────────────┘
```

### Encrypted Container Specification

```typescript
interface SecureContainer {
  v: 2;                   // Protocol version
  c: number;              // Monotonic sequence counter
  ts: number;             // Timestamp (epoch ms)
  iv: string;             // Base64 96-bit AES-GCM initialization vector
  data: string;           // Base64 AES-GCM ciphertext
  mac: string;            // Base64 HMAC-SHA-256 signature
  macHex: string;         // Hex HMAC checksum for sync verification
}
```

### Android Security Configuration

- **`android/app/build.gradle`**: Enable `minifyEnabled true` for release build type.
- **`android/app/proguard-rules.pro`**: Add preservation rules for Capacitor bridge classes and AdMob SDK components while stripping source names and line numbers.
- **`docs/GAME_SECURITY_GUIDE.md`**: Step-by-step documentation detailing APK signing, Play Integrity API, and tamper-proofing principles.
