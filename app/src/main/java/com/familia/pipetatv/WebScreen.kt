package com.familia.pipetatv

import android.annotation.SuppressLint
import android.app.Activity
import android.graphics.Color
import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.util.Log
import android.view.KeyEvent
import android.view.WindowManager
import android.webkit.ConsoleMessage
import android.webkit.WebChromeClient
import android.webkit.WebView
import java.util.Locale
import org.json.JSONObject

/** Full-screen WebView host shared by the challenge and settings screens. */
abstract class WebScreen : Activity() {
    protected lateinit var web: WebView
    private var tts: TextToSpeech? = null
    private var ttsReady = false

    abstract val page: String

    abstract fun bridge(): Any

    // JavascriptInterface: lint cannot see through `bridge(): Any`; every Bridge class annotates its methods.
    @SuppressLint("SetJavaScriptEnabled", "JavascriptInterface")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        web =
            WebView(this).apply {
                setBackgroundColor(Color.parseColor("#FFF6E9"))
                settings.javaScriptEnabled = true
                settings.mediaPlaybackRequiresUserGesture = false
                isFocusable = true
                isFocusableInTouchMode = true
                addJavascriptInterface(bridge(), "Android")
                // Page console.log goes to logcat: adb logcat -s PipetaJS PipetaMic PipetaKey
                webChromeClient =
                    object : WebChromeClient() {
                        override fun onConsoleMessage(m: ConsoleMessage): Boolean {
                            Log.d("PipetaJS", "${m.message()} (${m.sourceId().substringAfterLast('/')}:${m.lineNumber()})")
                            return true
                        }
                    }
                loadUrl("file:///android_asset/$page")
            }
        setContentView(web)
        web.requestFocus()
        tts =
            TextToSpeech(this) { status ->
                if (status == TextToSpeech.SUCCESS) {
                    applyVoiceLanguage()
                    tts?.setSpeechRate(0.85f)
                    tts?.setOnUtteranceProgressListener(speechListener)
                    ttsReady = true
                }
            }
    }

    /** Voice in the game language ("es-AR"), falling back to any voice of that language. */
    fun applyVoiceLanguage() {
        val t = tts ?: return
        val tag = Prefs.speechTag(this)
        for (loc in listOf(Locale.forLanguageTag(tag), Locale(tag.substringBefore('-')))) {
            if (t.setLanguage(loc) >= TextToSpeech.LANG_AVAILABLE) break
        }
    }

    fun stopSpeaking() {
        tts?.stop()
    }

    fun say(text: String, id: String = "pipetatv") {
        val queued = ttsReady && tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, id) == TextToSpeech.SUCCESS
        if (!queued) onSpeechEnd(id)
    }

    /** The voice finished (or could not say) the text passed to [say] with this id. May run off the main thread. */
    protected open fun onSpeechEnd(id: String) {}

    private val speechListener =
        object : UtteranceProgressListener() {
            override fun onStart(id: String) {}

            override fun onDone(id: String) = onSpeechEnd(id)

            @Deprecated("Deprecated in Java")
            override fun onError(id: String) = onSpeechEnd(id)
        }

    fun js(code: String) = runOnUiThread { web.evaluateJavascript(code, null) }

    /** Back is handed to the page first; it calls back into native if it doesn't use it. */
    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (event.keyCode == KeyEvent.KEYCODE_DPAD_CENTER || event.keyCode == KeyEvent.KEYCODE_ENTER) {
            Log.d(
                "PipetaKey",
                "OK action=${if (event.action == KeyEvent.ACTION_DOWN) "down" else "up"} repeat=${event.repeatCount} source=${event.source}"
            )
        }
        if (event.keyCode == KeyEvent.KEYCODE_BACK) {
            if (event.action == KeyEvent.ACTION_UP) js("window.onBack && window.onBack()")
            return true
        }
        return super.dispatchKeyEvent(event)
    }

    override fun onDestroy() {
        tts?.shutdown()
        web.destroy()
        super.onDestroy()
    }

    companion object {
        fun q(s: String): String = JSONObject.quote(s)
    }
}
