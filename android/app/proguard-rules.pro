# ProGuard / R8 Obfuscation & Security Rules for Arrow Escape
# Secures the APK against reverse engineering, decompilation, and tampering.

# 1. Strip verbose and debug logging in release builds (keep info/warning/error for AdMob & system diagnostics)
-assumenosideeffects class android.util.Log {
    public static boolean isLoggable(java.lang.String, int);
    public static int v(...);
    public static int d(...);
}

-renamesourcefileattribute SourceFile
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod

# 2. Obfuscation dictionary settings
-repackageclasses ''
-allowaccessmodification

# 3. Capacitor Bridge: preserve WebView JavascriptInterface methods
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

-keep class com.getcapacitor.** { *; }
-keep class com.getcapacitor.community.** { *; }
-keep interface com.getcapacitor.** { *; }

# 4. Google Mobile Ads (AdMob) SDK
-keep public class com.google.android.gms.ads.** {
    public *;
}
-keep public class com.google.ads.** {
    public *;
}
-keep class com.google.android.gms.common.** { *; }
-dontwarn com.google.android.gms.ads.**

# 5. Native plugins and reflection protection
-keepattributes EnclosingMethod
-keepclassmembers enum * {
    public static **[] values();
    public static ** valueOf(java.lang.String);
}
