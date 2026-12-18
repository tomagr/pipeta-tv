package com.familia.pipetatv

import android.content.Intent
import android.provider.Settings
import android.speech.SpeechRecognizer
import android.webkit.JavascriptInterface
import org.json.JSONArray
import org.json.JSONObject

class SettingsActivity : WebScreen() {
    override val page = "settings.html"

    // Close when it goes to the background, so every tap on the icon opens it fresh: splash (and PIN) again.
    // Not when we just sent the parent to the system's Accessibility screen; they come back here.
    private var keepAlive = false

    override fun onStop() {
        super.onStop()
        if (keepAlive) keepAlive = false else finish()
    }

    override fun onResume() {
        super.onResume()
        Prefs.enableService(this)
        js("window.refresh && window.refresh()")
    }

    override fun bridge(): Any = Bridge()

    inner class Bridge {
        @JavascriptInterface fun state(): String {
            val c = this@SettingsActivity
            val apps = JSONArray(Prefs.installedApps(c).map { JSONObject().put("pkg", it.pkg).put("label", it.label) })
            return JSONObject()
                .put("cfg", Prefs.config(c))
                .put("apps", apps)
                .put("prizes", Prefs.prizes(c))
                .put("hasPin", Prefs.pin(c).isNotEmpty())
                .put("serviceOn", Prefs.serviceEnabled(c))
                .put("unlocked", Prefs.isUnlocked(c))
                .put("unlockedUntil", Prefs.unlockedUntil(c))
                .put("adultMode", Prefs.isAdultMode(c))
                .put("canListen", SpeechRecognizer.isRecognitionAvailable(c))
                .toString()
        }

        @JavascriptInterface fun checkPin(pin: String) = Prefs.pin(this@SettingsActivity) == pin

        @JavascriptInterface fun setPin(pin: String) = Prefs.setPin(this@SettingsActivity, pin)

        @JavascriptInterface fun save(json: String) {
            Prefs.saveConfig(this@SettingsActivity, json)
            runOnUiThread { applyVoiceLanguage() }
        }

        @JavascriptInterface fun answers(): String = Answers.all(this@SettingsActivity)

        @JavascriptInterface fun adultMode(minutes: Int, extend: Boolean) = Prefs.adultMode(this@SettingsActivity, minutes, extend)

        @JavascriptInterface fun lockNow() = Prefs.lock(this@SettingsActivity)

        @JavascriptInterface fun say(text: String) = this@SettingsActivity.say(text)

        /** True when the gate was switched on directly; otherwise opens Accessibility settings. */
        @JavascriptInterface fun openA11y(): Boolean {
            if (Prefs.enableService(this@SettingsActivity)) return true
            keepAlive = true
            runOnUiThread { startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
            return false
        }

        // An empty mode runs the challenge as configured; a mode name runs just that one, once.
        @JavascriptInterface fun test(mode: String) = runOnUiThread {
            startActivity(
                Intent(this@SettingsActivity, ChallengeActivity::class.java)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
                    .apply { if (mode.isNotEmpty()) putExtra("mode", mode) }
            )
        }

        @JavascriptInterface fun exit() = runOnUiThread { finish() }
    }
}
