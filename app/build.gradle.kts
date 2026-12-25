plugins {
    id("com.android.application")
    id("org.jetbrains.kotlinx.kover")
    id("org.jlleitschuh.gradle.ktlint")
}

android {
    namespace = "com.familia.pipetatv"
    compileSdk = 34
    defaultConfig {
        applicationId = "com.familia.pipetatv"
        minSdk = 26
        targetSdk = 34
        versionCode = 1
        versionName = "1.0"
    }
    buildTypes {
        getByName("debug") { isMinifyEnabled = false }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    lint {
        abortOnError = true
        checkReleaseBuilds = false
        // Known, intentional: the gate grants itself WRITE_SECURE_SETTINGS over adb; the app targets one TV.
        disable += setOf("ProtectedPermissions", "OldTargetApi", "GradleDependency", "AndroidGradlePluginVersion")
        xmlReport = true
        htmlReport = true
    }
    testOptions { unitTests.isReturnDefaultValues = true }
}

dependencies {
    testImplementation("junit:junit:4.13.2")
    // Real org.json for JVM unit tests (Android's copy is stubbed off-device).
    testImplementation("org.json:json:20261213")
}

// AGP 9 compiles Kotlin itself (no kotlin-android plugin); target the same JVM as Java.
kotlin { compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) } }

ktlint {
    version.set("1.3.1")
    android.set(true)
}

// Unit tests cover the pure rules (Rules.kt). Activities, the accessibility service and other
// framework glue need a device and are exercised by hand on the TV.
kover {
    currentProject { createVariant("app") { add("debug") } }
    reports {
        filters { includes { classes("com.familia.pipetatv.Rules", "com.familia.pipetatv.Rules\$*") } }
        verify { rule { minBound(90) } }
    }
}
