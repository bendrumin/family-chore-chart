import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("org.jetbrains.kotlin.plugin.serialization")
}

// Firebase Cloud Messaging (activity alerts). google-services.json is the
// Firebase project's public Android config (gitignored, like
// supabase.properties); without it the plugin is skipped, Firebase never
// initialises, and the app builds and runs with push simply off.
if (file("google-services.json").exists()) {
    apply(plugin = "com.google.gms.google-services")
} else {
    logger.warn("app/google-services.json missing: building without Firebase Cloud Messaging")
}

// Public Supabase project config. supabase.properties is gitignored; the iOS
// app ships the same two values in Info.plist, and that file is the fallback
// so a fresh checkout builds without copying anything by hand.
val supabaseProps = Properties().apply {
    val local = rootProject.file("supabase.properties")
    if (local.exists()) local.inputStream().use { load(it) }
}
// The chorestar-app Cloud project's Web OAuth client (public); see docs/SIGN-IN-WITH-GOOGLE.md.
val GOOGLE_WEB_CLIENT_ID = "788183806625-1ib04u6av7ei3askqo1af10kmhbtq8kd.apps.googleusercontent.com"

fun supabaseValue(key: String): String {
    supabaseProps.getProperty(key)?.let { return it }
    val plist = rootProject.file("../ChoreStar-iOS/ChoreStar/Info.plist")
    if (plist.exists()) {
        val text = plist.readText()
        Regex("<key>$key</key>\\s*<string>([^<]+)</string>").find(text)?.groupValues?.get(1)?.let { return it }
    }
    if (key == "WEB_API_BASE") return "https://chorestar.app"
    throw GradleException("$key missing: add it to supabase.properties (see supabase.properties.example)")
}

// Release signing: the same upload key the Capacitor shell registered with
// Play App Signing, read from the shell's gitignored keystore.properties
// (storeFile is relative to that directory). Without it, release builds fall
// back to unsigned so a fresh checkout still builds. Never print these values.
val shellAndroidDir = rootProject.file("../ChoreStar-Android/android")
val keystoreProps = Properties().apply {
    val f = File(shellAndroidDir, "keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}
val hasUploadKey = keystoreProps.getProperty("storeFile") != null

android {
    namespace = "com.chorestar.app"
    compileSdk = 36

    signingConfigs {
        if (hasUploadKey) {
            create("release") {
                storeFile = File(keystoreProps.getProperty("storeFile")).let { if (it.isAbsolute) it else File(shellAndroidDir, it.path) }
                storePassword = keystoreProps.getProperty("storePassword")
                keyAlias = keystoreProps.getProperty("keyAlias")
                keyPassword = keystoreProps.getProperty("keyPassword")
            }
        }
    }

    defaultConfig {
        // com.chorestar.app is taken on Google Play by an unrelated live app
        // (docs/PLAY-LISTING.md), so the store identity is com.chorestar.family.
        // The Kotlin package stays com.chorestar.app; only this moves. Note the
        // Capacitor shell still declares com.chorestar.app, so both can sit on
        // one device side by side: uninstall the shell when testing.
        applicationId = "com.chorestar.family"
        minSdk = 26
        targetSdk = 36
        // versionCode must keep rising across every upload to Play (the shell used 1).
        versionCode = 13
        // ChoreStar's FIRST Android release. 2.x is the iOS train's numbering and
        // does not belong on Play; versionCode keeps rising independently.
        versionName = "1.1.1"

        buildConfigField("String", "SUPABASE_URL", "\"${supabaseValue("SUPABASE_URL")}\"")
        buildConfigField("String", "SUPABASE_ANON_KEY", "\"${supabaseValue("SUPABASE_ANON_KEY")}\"")
        buildConfigField("String", "WEB_API_BASE", "\"${supabaseValue("WEB_API_BASE")}\"")
        // The Google Cloud *Web* OAuth client ID (public, not a secret): Credential
        // Manager asks for a token addressed to it, and Supabase's Google provider
        // lists it. Blank hides "Continue with Google" (docs/SIGN-IN-WITH-GOOGLE.md).
        buildConfigField("String", "GOOGLE_WEB_CLIENT_ID", "\"${supabaseProps.getProperty("GOOGLE_WEB_CLIENT_ID") ?: GOOGLE_WEB_CLIENT_ID}\"")
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            if (hasUploadKey) signingConfig = signingConfigs.getByName("release")
            // Play asks for native debug symbols: Compose and DataStore ship
            // .so files, so a crash in them is unreadable without these.
            ndk { debugSymbolLevel = "FULL" }
        }
    }
    // JDK 21 builds it (the only JDK on the Mac); bytecode targets 17.
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlin { compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) } }
    buildFeatures { compose = true; buildConfig = true }
    packaging { resources.excludes += "/META-INF/{AL2.0,LGPL2.1}" }
}

dependencies {
    // Newest line that still compiles against SDK 36: the 2026 AndroidX releases
    // (Compose 1.11+, lifecycle 2.10+) and OkHttp 5 demand compileSdk 37, and
    // the command-line SDK on the Mac has no platform 37 yet.
    val composeBom = platform("androidx.compose:compose-bom:2025.12.01")
    implementation(composeBom)
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    debugImplementation("androidx.compose.ui:ui-tooling")

    implementation("androidx.core:core-ktx:1.16.0")
    implementation("androidx.exifinterface:exifinterface:1.3.7")
    implementation("androidx.activity:activity-compose:1.11.0")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.9.4")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.9.4")
    implementation("androidx.navigation:navigation-compose:2.9.8")

    implementation(platform("io.github.jan-tennert.supabase:bom:3.8.0"))
    implementation("io.github.jan-tennert.supabase:postgrest-kt")
    implementation("io.github.jan-tennert.supabase:auth-kt")
    implementation("io.github.jan-tennert.supabase:storage-kt")
    // The Android engine has no OkHttp dependency; OkHttp 5 needs SDK 37.
    implementation("io.ktor:ktor-client-android:3.5.1")
    implementation("io.ktor:ktor-client-content-negotiation:3.5.1")
    implementation("io.ktor:ktor-serialization-kotlinx-json:3.5.1")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.10.0")

    // Coil 3.3 predates the SDK-37 line; 3.6 drags in Compose 1.12 (see docs/ANDROID-NATIVE.md).
    implementation("io.coil-kt.coil3:coil-compose:3.3.0")
    implementation("io.coil-kt.coil3:coil-network-ktor3:3.3.0")

    implementation("com.android.billingclient:billing-ktx:9.1.0")
    // Continue with Google: Credential Manager's bottom sheet hands back a Google ID token.
    implementation("androidx.credentials:credentials:1.5.0")
    implementation("androidx.credentials:credentials-play-services-auth:1.5.0")
    implementation("com.google.android.libraries.identity.googleid:googleid:1.1.1")
    implementation("androidx.glance:glance-appwidget:1.1.1")
    // The kid login QR code (Settings > Family Sharing), drawn on the device.
    implementation("com.google.zxing:core:3.5.3")

    // Push (FCM). The BOM pins firebase-messaging; the app only touches
    // FirebaseApp / FirebaseMessaging, so nothing else from Firebase is linked.
    implementation(platform("com.google.firebase:firebase-bom:34.19.0"))
    implementation("com.google.firebase:firebase-messaging")

    // Image loading (photo avatars) returns with a Coil that targets Compose 1.10;
    // Coil 3.6 pulls Compose 1.12, which needs SDK 37.

    testImplementation("junit:junit:4.13.2")
}
