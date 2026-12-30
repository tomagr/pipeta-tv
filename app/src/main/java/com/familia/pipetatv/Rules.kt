package com.familia.pipetatv

import org.json.JSONArray
import org.json.JSONObject

/** Pure rules behind the app: no Android framework calls, so they run in plain JVM unit tests. */
object Rules {
    val ALL_MODES = listOf("fotos", "elegir", "armar", "voz")
    private val DEFAULT_KEYWORDS = listOf("youtube", "netflix", "disney", "mercado", "claro")
    private const val MINUTE = 60_000L

    /** Longest unlock: "until the TV sleeps" (0 minutes) is capped here; the gate also relocks on screen off. */
    const val MAX_UNLOCK_MS = 6 * 60 * MINUTE

    /** When a challenge unlock ends. */
    fun unlockEnd(now: Long, minutes: Int): Long = now + if (minutes <= 0) MAX_UNLOCK_MS else minutes * MINUTE

    /** When adult mode ends: from now, or added to the current free time when extending. */
    fun adultModeEnd(now: Long, currentUntil: Long, minutes: Int, extend: Boolean): Long {
        val from = if (extend && currentUntil > now) currentUntil else now
        return from + minutes * MINUTE
    }

    /** Whether opening [pkg] asks for a challenge. "enabled" is the parent's on/off switch; configs without it count as on. */
    fun shouldGate(cfg: JSONObject, pkg: String, unlocked: Boolean): Boolean {
        if (unlocked || !cfg.optBoolean("enabled", true)) return false
        val blocked = cfg.getJSONArray("blocked")
        return (0 until blocked.length()).any { blocked.getString(it) == pkg }
    }

    /** Streaming-looking apps blocked out of the box. */
    fun defaultBlocked(apps: List<AppInfo>): List<String> =
        apps.filter { a -> DEFAULT_KEYWORDS.any { k -> a.pkg.contains(k, true) || a.label.contains(k, true) } }.map { it.pkg }

    /**
     * Fills in missing settings and migrates old ones in place. Returns true when [cfg] changed in a way worth saving.
     * [blocked] is only called when there is no blocked list yet (it scans installed apps).
     */
    fun applyDefaults(cfg: JSONObject, deviceLang: String? = null, blocked: () -> List<String>): Boolean {
        var changed = false

        fun default(key: String, value: Any) {
            if (!cfg.has(key)) {
                cfg.put(key, value)
                changed = true
            }
        }
        if (!cfg.has("blocked")) {
            cfg.put("blocked", JSONArray(blocked()))
            changed = true
        }
        default("lang", resolveLang(null, deviceLang))
        default("minutes", 60)
        default("count", 1)
        default("modes", JSONArray(ALL_MODES))
        default("upper", true)
        default("level", 2)
        // Configs saved before the photo mode existed get it turned on once.
        if (!cfg.has("photosMode")) {
            val modes = cfg.getJSONArray("modes")
            if ((0 until modes.length()).none { modes.getString(it) == "fotos" }) modes.put("fotos")
            cfg.put("photosMode", true)
            changed = true
        }
        // Modes that no longer exist are dropped; at least one always stays.
        val modes = cfg.getJSONArray("modes")
        val kept = (0 until modes.length()).map { modes.getString(it) }.filter { it in ALL_MODES }
        if (kept.size != modes.length() || kept.isEmpty()) {
            cfg.put("modes", JSONArray(kept.ifEmpty { listOf("elegir") }))
            changed = true
        }
        return changed
    }

    /** The colon-separated enabled-accessibility-services value with [me] added once. */
    fun servicesWith(current: String?, me: String): String =
        (current.orEmpty().split(':').filter { it.isNotBlank() && it != me } + me).joinToString(":")

    /** What the kid read, from the recognizer: the pieces joined (the whole reading) first, then the last piece's alternatives. */
    fun joinedAlternatives(pieces: List<String>, lastAlts: List<String>): List<String> =
        (listOfNotNull(pieces.filter { it.isNotBlank() }.joinToString(" ").takeIf { it.isNotBlank() }) + lastAlts).distinct()

    /** Speech recognizer errors (android.speech.SpeechRecognizer) that only mean "stopped early, try again". */
    const val ERROR_SPEECH_TIMEOUT = 6
    const val ERROR_NO_MATCH = 7
    const val ERROR_RECOGNIZER_BUSY = 8

    /** Listen again when the recognizer gave up before the minimum listening time. */
    fun shouldRestart(error: Int, elapsedMs: Long, minMs: Long): Boolean =
        elapsedMs < minMs && error in setOf(ERROR_SPEECH_TIMEOUT, ERROR_NO_MATCH, ERROR_RECOGNIZER_BUSY)

    /** The prize collection with one more for [mode]; anything that isn't a game mode is ignored. */
    fun addPrize(collection: JSONObject, mode: String): JSONObject {
        if (mode in ALL_MODES) collection.put(mode, collection.optInt(mode, 0) + 1)
        return collection
    }

    /** Languages of the game (same as i18n.js), with the locale used for the voice and the microphone. */
    val LANGS = linkedMapOf("es" to "es-AR", "en" to "en-US", "pt" to "pt-BR", "fr" to "fr-FR", "de" to "de-DE", "it" to "it-IT")

    /** The saved language if supported, else the TV's language if supported, else Spanish. */
    fun resolveLang(saved: String?, device: String?): String = when {
        saved != null && saved in LANGS -> saved
        device != null && device in LANGS -> device
        else -> "es"
    }

    /** BCP 47 tag for text-to-speech and speech recognition ("en" -> "en-US"). */
    fun speechTag(lang: String?) = LANGS[resolveLang(lang, null)]!!

    /** One answer per line in the log file. */
    fun logLine(json: String): String = json.replace('\n', ' ').replace('\r', ' ')

    /** The newest [keep] non-blank lines of the answer log. */
    fun newest(lines: List<String>, keep: Int): List<String> = lines.filter { it.isNotBlank() }.takeLast(keep)

    /** The answer log as a JSON array string. */
    fun asJsonArray(lines: List<String>): String = lines.filter { it.isNotBlank() }.joinToString(",", "[", "]")
}
