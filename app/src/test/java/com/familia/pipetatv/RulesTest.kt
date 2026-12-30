package com.familia.pipetatv

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class RulesTest {
    private val minute = 60_000L

    @Test fun `unlock lasts the configured minutes`() {
        assertEquals(1_000 + 30 * minute, Rules.unlockEnd(1_000, 30))
    }

    @Test fun `until the TV sleeps is capped at six hours`() {
        assertEquals(Rules.MAX_UNLOCK_MS, Rules.unlockEnd(0, 0))
        assertEquals(Rules.MAX_UNLOCK_MS, Rules.unlockEnd(0, -5))
    }

    @Test fun `adult mode starts now unless extending free time that is still running`() {
        val now = 10 * minute
        assertEquals(now + 180 * minute, Rules.adultModeEnd(now, 0, 180, extend = false))
        assertEquals(now + 180 * minute, Rules.adultModeEnd(now, now + 30 * minute, 180, extend = false))
        assertEquals(now + 90 * minute, Rules.adultModeEnd(now, now + 30 * minute, 60, extend = true))
        assertEquals(now + 60 * minute, Rules.adultModeEnd(now, now - minute, 60, extend = true), "expired time is not extended")
    }

    @Test fun `only blocked apps ask for a challenge, and only while Pipeta TV is on and the TV is locked`() {
        val cfg = JSONObject().put("blocked", JSONArray(listOf("a.b")))
        assertTrue("configs saved before the switch existed count as on", Rules.shouldGate(cfg, "a.b", unlocked = false))
        assertFalse(Rules.shouldGate(cfg, "c.d", unlocked = false))
        assertFalse(Rules.shouldGate(cfg, "a.b", unlocked = true))
        assertFalse(Rules.shouldGate(cfg.put("enabled", false), "a.b", unlocked = false))
        assertTrue(Rules.shouldGate(cfg.put("enabled", true), "a.b", unlocked = false))
    }

    @Test fun `streaming apps are blocked by default, matched by package or label`() {
        val apps =
            listOf(
                AppInfo("com.google.android.youtube.tv", "YouTube"),
                AppInfo("com.example.player", "Netflix Kids"),
                AppInfo("com.android.settings", "Settings"),
                AppInfo("com.disney.disneyplus", "Disney+")
            )
        assertEquals(listOf("com.google.android.youtube.tv", "com.example.player", "com.disney.disneyplus"), Rules.defaultBlocked(apps))
    }

    @Test fun `a new config gets every default and asks to be saved`() {
        val cfg = JSONObject()
        var scans = 0
        assertTrue(
            Rules.applyDefaults(cfg) {
                scans++
                listOf("a.b")
            }
        )
        assertEquals(1, scans)
        assertEquals(listOf("a.b"), cfg.getJSONArray("blocked").strings())
        assertEquals(60, cfg.getInt("minutes"))
        assertEquals(1, cfg.getInt("count"))
        assertEquals(Rules.ALL_MODES, cfg.getJSONArray("modes").strings())
        assertTrue(cfg.getBoolean("upper"))
        assertEquals(2, cfg.getInt("level"))
        assertTrue(cfg.getBoolean("photosMode"))
        assertEquals("es", cfg.getString("lang"))
    }

    @Test fun `a complete config is left alone and never rescans apps`() {
        val cfg =
            JSONObject(
                """{"blocked":["x"],"minutes":15,"count":2,"modes":["voz"],"upper":false,"level":1,"photosMode":true,"lang":"de"}"""
            )
        assertFalse(Rules.applyDefaults(cfg) { error("should not scan") })
        assertEquals(listOf("voz"), cfg.getJSONArray("modes").strings())
        assertEquals(15, cfg.getInt("minutes"))
    }

    @Test fun `old configs get the photo mode once and lose removed modes`() {
        val cfg = JSONObject("""{"blocked":[],"minutes":60,"count":1,"modes":["elegir","adulto"],"upper":true,"level":2,"lang":"es"}""")
        assertTrue(Rules.applyDefaults(cfg) { emptyList() })
        assertEquals(listOf("elegir", "fotos"), cfg.getJSONArray("modes").strings())
        cfg.put("modes", JSONArray(listOf("elegir")))
        assertFalse("photo mode is not forced back after the parent turns it off", Rules.applyDefaults(cfg) { emptyList() })
    }

    @Test fun `a config with only removed modes falls back to reading and choosing`() {
        val cfg = JSONObject("""{"blocked":[],"minutes":60,"count":1,"modes":["adulto"],"upper":true,"level":2,"photosMode":true}""")
        assertTrue(Rules.applyDefaults(cfg) { emptyList() })
        assertEquals(listOf("elegir"), cfg.getJSONArray("modes").strings())
    }

    @Test fun `the gate service is added to the enabled list once`() {
        val me = "com.familia.pipetatv/com.familia.pipetatv.GateService"
        assertEquals(me, Rules.servicesWith(null, me))
        assertEquals(me, Rules.servicesWith("", me))
        assertEquals("a/b:$me", Rules.servicesWith("a/b", me))
        assertEquals("a/b:$me", Rules.servicesWith("a/b::$me", me))
    }

    @Test fun `speech pieces are joined into the whole reading, then the last alternatives`() {
        assertEquals(
            listOf("la vaca tiene un globo", "un globo", "un lobo"),
            Rules.joinedAlternatives(listOf("la vaca", "tiene", "un globo"), listOf("un globo", "un lobo"))
        )
        assertEquals(listOf("gato", "pato"), Rules.joinedAlternatives(listOf("gato"), listOf("gato", "pato")))
        assertEquals(listOf("pato"), Rules.joinedAlternatives(listOf(" ", ""), listOf("pato")))
        assertEquals(emptyList<String>(), Rules.joinedAlternatives(emptyList(), emptyList()))
    }

    @Test fun `the recognizer restarts only for early timeouts`() {
        assertTrue(Rules.shouldRestart(Rules.ERROR_NO_MATCH, 800, 2000))
        assertTrue(Rules.shouldRestart(Rules.ERROR_SPEECH_TIMEOUT, 1999, 2000))
        assertTrue(Rules.shouldRestart(Rules.ERROR_RECOGNIZER_BUSY, 0, 2000))
        assertFalse("after the minimum it ends", Rules.shouldRestart(Rules.ERROR_NO_MATCH, 2000, 2000))
        assertFalse("real errors are reported", Rules.shouldRestart(2, 500, 2000))
        assertFalse("permission errors are reported", Rules.shouldRestart(9, 500, 2000))
    }

    @Test fun `the answer log keeps one answer per line and the newest ones`() {
        assertEquals("""{"a": 1, "b": 2}""", Rules.logLine("{\"a\": 1,\n\"b\": 2}".replace(",\n", ",\n ").replace("\n", "")))
        assertEquals("a b c", Rules.logLine("a\nb\rc"))
        assertEquals(listOf("2", "3"), Rules.newest(listOf("1", "", "2", "3"), 2))
        assertEquals("[]", Rules.asJsonArray(emptyList()))
        assertEquals("""[{"a":1},{"b":2}]""", Rules.asJsonArray(listOf("""{"a":1}""", " ", """{"b":2}""")))
    }

    @Test fun `prizes are counted per game mode and only for real modes`() {
        val c = JSONObject()
        Rules.addPrize(c, "voz")
        Rules.addPrize(c, "voz")
        Rules.addPrize(c, "fotos")
        Rules.addPrize(c, "adulto")
        assertEquals(2, c.getInt("voz"))
        assertEquals(1, c.getInt("fotos"))
        assertFalse(c.has("adulto"))
    }

    @Test fun `the language is the saved one, else the TV's, else Spanish`() {
        assertEquals("fr", Rules.resolveLang("fr", "en"))
        assertEquals("en", Rules.resolveLang(null, "en"))
        assertEquals("en", Rules.resolveLang("xx", "en"))
        assertEquals("es", Rules.resolveLang(null, "ja"))
        val cfg = JSONObject()
        Rules.applyDefaults(cfg, "pt") { emptyList() }
        assertEquals("pt", cfg.getString("lang"))
    }

    @Test fun `voice and microphone use a regional tag for each language`() {
        assertEquals("es-AR", Rules.speechTag("es"))
        assertEquals("en-US", Rules.speechTag("en"))
        assertEquals("de-DE", Rules.speechTag("de"))
        assertEquals("es-AR", Rules.speechTag(""))
        assertEquals("es-AR", Rules.speechTag(null))
    }

    private fun JSONArray.strings() = (0 until length()).map { getString(it) }

    private fun assertEquals(expected: Long, actual: Long, message: String) = assertEquals(message, expected, actual)
}
