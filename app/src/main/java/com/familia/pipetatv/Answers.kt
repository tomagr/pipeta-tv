package com.familia.pipetatv

import android.content.Context
import android.util.Log
import java.io.File

/**
 * Every challenge answer, one JSON object per line, kept only on the TV (app-private storage).
 * Pull it with: adb exec-out run-as com.familia.pipetatv cat files/answers.jsonl
 */
object Answers {
    private const val MAX_LINES = 20000

    private fun file(c: Context) = File(c.filesDir, "answers.jsonl")

    @Synchronized fun add(c: Context, json: String) {
        val f = file(c)
        f.appendText(Rules.logLine(json) + "\n")
        Log.d("PipetaStat", json)
        if (f.length() > 4_000_000) {
            val keep = Rules.newest(f.readLines(), MAX_LINES / 2)
            f.writeText(keep.joinToString("\n", postfix = "\n"))
        }
    }

    /** All answers as a JSON array string, oldest first. */
    @Synchronized fun all(c: Context): String {
        val f = file(c)
        if (!f.exists()) return "[]"
        return Rules.asJsonArray(f.readLines())
    }
}
