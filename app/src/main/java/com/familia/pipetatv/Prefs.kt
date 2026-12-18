package com.familia.pipetatv

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.provider.Settings
import org.json.JSONObject

data class AppInfo(val pkg: String, val label: String)

object Prefs {
    private const val FILE = "pipetatv"

    private fun sp(c: Context) = c.getSharedPreferences(FILE, Context.MODE_PRIVATE)

    fun installedApps(c: Context): List<AppInfo> {
        val pm = c.packageManager
        val intents =
            listOf(
                Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LEANBACK_LAUNCHER),
                Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
            )
        return intents
            .flatMap { pm.queryIntentActivities(it, 0) }
            .map { AppInfo(it.activityInfo.packageName, it.loadLabel(pm).toString()) }
            .distinctBy { it.pkg }
            .filter { it.pkg != c.packageName }
            .sortedBy { it.label.lowercase() }
    }

    fun config(c: Context): JSONObject {
        val raw = sp(c).getString("config", null)
        val cfg = if (raw != null) JSONObject(raw) else JSONObject()
        val changed = Rules.applyDefaults(cfg, java.util.Locale.getDefault().language) { Rules.defaultBlocked(installedApps(c)) }
        // Persist so the installed-app scan runs only once, not on every window change.
        if (raw == null || changed) sp(c).edit().putString("config", cfg.toString()).apply()
        return cfg
    }

    /** BCP 47 tag of the game language, for the voice and the microphone. */
    fun speechTag(c: Context) = Rules.speechTag(config(c).optString("lang"))

    fun saveConfig(c: Context, json: String) {
        JSONObject(json) // validate
        sp(c).edit().putString("config", json).apply()
    }

    fun blocked(c: Context): Set<String> {
        val arr = config(c).getJSONArray("blocked")
        return (0 until arr.length()).map { arr.getString(it) }.toSet()
    }

    fun unlockedUntil(c: Context) = sp(c).getLong("unlockedUntil", 0)

    fun isUnlocked(c: Context) = System.currentTimeMillis() < unlockedUntil(c)

    fun unlock(c: Context) {
        val end = Rules.unlockEnd(System.currentTimeMillis(), config(c).optInt("minutes", 60))
        sp(c)
            .edit()
            .putLong("unlockedUntil", end)
            .putBoolean("adultMode", false)
            .apply()
    }

    fun lock(c: Context) = sp(c)
        .edit()
        .putLong("unlockedUntil", 0)
        .putBoolean("adultMode", false)
        .apply()

    /** Adults watching: free TV for [minutes] from now (or from the current end, when extending), no challenge. */
    fun adultMode(c: Context, minutes: Int, extend: Boolean) {
        val end = Rules.adultModeEnd(System.currentTimeMillis(), unlockedUntil(c), minutes, extend)
        sp(c)
            .edit()
            .putLong("unlockedUntil", end)
            .putBoolean("adultMode", true)
            .apply()
    }

    fun isAdultMode(c: Context) = isUnlocked(c) && sp(c).getBoolean("adultMode", false)

    /** Prizes won per game mode, e.g. {"fotos":3,"voz":1}. (Older versions counted generic stars instead.) */
    fun prizes(c: Context): JSONObject = runCatching { JSONObject(sp(c).getString("prizes", "{}") ?: "{}") }.getOrElse { JSONObject() }

    @Synchronized fun addPrize(c: Context, mode: String) = sp(
        c
    ).edit().putString("prizes", Rules.addPrize(prizes(c), mode).toString()).apply()

    fun pin(c: Context): String = sp(c).getString("pin", "") ?: ""

    fun setPin(c: Context, pin: String) = sp(c).edit().putString("pin", pin).apply()

    /** Turns the gate service on; works only once WRITE_SECURE_SETTINGS was granted over adb. */
    fun enableService(c: Context): Boolean {
        if (serviceEnabled(c)) return true
        if (c.checkSelfPermission(android.Manifest.permission.WRITE_SECURE_SETTINGS) != PackageManager.PERMISSION_GRANTED) return false
        val me = ComponentName(c, GateService::class.java).flattenToString()
        val current = Settings.Secure.getString(c.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES)
        return runCatching {
            Settings.Secure.putString(c.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES, Rules.servicesWith(current, me))
            Settings.Secure.putInt(c.contentResolver, Settings.Secure.ACCESSIBILITY_ENABLED, 1)
        }.isSuccess &&
            serviceEnabled(c)
    }

    fun serviceEnabled(c: Context): Boolean {
        val enabled = Settings.Secure.getString(c.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: return false
        val me = ComponentName(c, GateService::class.java)
        return enabled.split(':').any { ComponentName.unflattenFromString(it) == me }
    }
}
