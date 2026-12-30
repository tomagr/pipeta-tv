package com.familia.pipetatv

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.util.Log
import android.webkit.JavascriptInterface
import org.json.JSONArray

class ChallengeActivity : WebScreen() {
    override val page = "challenge.html"
    private var target: String? = null
    private var onlyMode: String? = null
    private var recognizer: SpeechRecognizer? = null
    private var listening = false

    override fun onCreate(savedInstanceState: Bundle?) {
        target = intent.getStringExtra("target")
        onlyMode = intent.getStringExtra("mode")
        super.onCreate(savedInstanceState)
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), 1)
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        intent.getStringExtra("target")?.let {
            target = it
            js("typeof playSplash === 'function' && playSplash()")
        }
    }

    override fun onPause() {
        super.onPause()
        Log.d(TAG, "onPause: cancel recognizer (listening=$listening)")
        listening = false
        session++
        recognizer?.cancel()
    }

    private fun canListen() = SpeechRecognizer.isRecognitionAvailable(this) &&
        checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED

    private fun goHome() {
        startActivity(
            Intent(Intent.ACTION_MAIN)
                .addCategory(Intent.CATEGORY_HOME)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        )
        finish()
    }

    private fun unlockAndGo() {
        val pkg = target
        if (pkg != null) {
            Prefs.unlock(this)
            val launch =
                packageManager.getLeanbackLaunchIntentForPackage(pkg)
                    ?: packageManager.getLaunchIntentForPackage(pkg)
            launch?.let { startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
        }
        finish()
    }

    // A kid reading aloud pauses between words and the recognizer ends at the first pause, so a session
    // always lasts at least MIN_LISTEN_MS: an early end quietly restarts the recognizer and the pieces are joined.
    private var session = 0
    private var listenStart = 0L
    private val pieces = mutableListOf<String>()
    private var lastAlts: List<String> = emptyList()

    private fun elapsed() = if (listenStart == 0L) 0L else System.currentTimeMillis() - listenStart

    private fun startListening() {
        if (listening) {
            Log.d(TAG, "startListening ignored: already listening")
            return
        }
        listening = true
        session++
        listenStart = 0L
        pieces.clear()
        lastAlts = emptyList()
        stopSpeaking() // otherwise the mic hears the TV's own voice
        Log.d(TAG, "startListening session=$session")
        runRecognizer(session)
    }

    private fun runRecognizer(s: Int) {
        val r = recognizer ?: SpeechRecognizer.createSpeechRecognizer(this).also { recognizer = it }
        r.setRecognitionListener(
            object : RecognitionListener {
                fun stale() = s != session || !listening

                override fun onReadyForSpeech(p: Bundle?) {
                    if (stale()) return
                    val first = listenStart == 0L
                    if (first) listenStart = System.currentTimeMillis()
                    Log.d(TAG, "onReadyForSpeech first=$first elapsed=${elapsed()}")
                    if (first) js("onListening()")
                }

                override fun onResults(b: Bundle) {
                    if (stale()) return
                    val list = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION) ?: arrayListOf()
                    Log.d(TAG, "onResults $list elapsed=${elapsed()}")
                    list.firstOrNull()?.takeIf { it.isNotBlank() }?.let { pieces.add(it) }
                    lastAlts = list
                    if (elapsed() < MIN_LISTEN_MS) restart(s) else deliver()
                }

                override fun onError(error: Int) {
                    if (stale()) return
                    Log.d(TAG, "onError $error elapsed=${elapsed()} pieces=$pieces")
                    when {
                        Rules.shouldRestart(error, elapsed(), MIN_LISTEN_MS) ->
                            restart(
                                s,
                                if (error ==
                                    SpeechRecognizer.ERROR_RECOGNIZER_BUSY
                                ) {
                                    250
                                } else {
                                    60
                                }
                            )
                        pieces.isNotEmpty() -> deliver()
                        else -> {
                            listening = false
                            js("onHeardError($error)")
                        }
                    }
                }

                override fun onBeginningOfSpeech() {
                    Log.d(TAG, "onBeginningOfSpeech elapsed=${elapsed()}")
                }

                override fun onRmsChanged(rms: Float) {}

                override fun onBufferReceived(buf: ByteArray?) {}

                override fun onEndOfSpeech() {
                    if (stale()) return
                    Log.d(TAG, "onEndOfSpeech elapsed=${elapsed()}")
                    if (elapsed() >= MIN_LISTEN_MS) js("onThinking()")
                }

                override fun onPartialResults(b: Bundle?) {
                    Log.d(TAG, "partial ${b?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)}")
                }

                override fun onEvent(t: Int, b: Bundle?) {}
            }
        )
        r.startListening(
            Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE, Prefs.speechTag(this))
                .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5)
                .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                // Hints; many recognizers ignore them, hence the restart loop above.
                .putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, MIN_LISTEN_MS)
                .putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1500L)
                .putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 1500L)
        )
    }

    private fun restart(s: Int, delay: Long = 60) {
        Log.d(TAG, "restart (elapsed=${elapsed()} < $MIN_LISTEN_MS)")
        web.postDelayed({ if (s == session && listening) runRecognizer(s) }, delay)
    }

    private fun deliver() {
        listening = false
        // Joined pieces first (the whole reading), then the last piece's alternatives.
        val alts = Rules.joinedAlternatives(pieces, lastAlts)
        Log.d(TAG, "deliver $alts after ${elapsed()} ms")
        js("onHeard(${JSONArray(alts)})")
    }

    override fun onSpeechEnd(id: String) = js("window.onSaid && onSaid(${q(id)})")

    override fun bridge(): Any = Bridge()

    inner class Bridge {
        @JavascriptInterface fun config(): String = Prefs
            .config(this@ChallengeActivity)
            .put("prizes", Prefs.prizes(this@ChallengeActivity))
            .put("canListen", canListen())
            .put("fromGate", target != null)
            .apply { onlyMode?.let { put("modes", JSONArray(listOf(it))).put("count", 1).put("trial", true) } }
            .toString()

        @JavascriptInterface fun say(text: String) = this@ChallengeActivity.say(text)

        @JavascriptInterface fun sayThen(text: String, id: String) = this@ChallengeActivity.say(text, id)

        @JavascriptInterface fun listen() = runOnUiThread { startListening() }

        @JavascriptInterface fun stopListen() = runOnUiThread {
            Log.d(TAG, "stopListen")
            listening = false
            session++
            recognizer?.cancel()
        }

        @JavascriptInterface fun prize(mode: String) = Prefs.addPrize(this@ChallengeActivity, mode)

        @JavascriptInterface fun logAnswer(json: String) = Answers.add(this@ChallengeActivity, json)

        @JavascriptInterface fun done() = runOnUiThread { unlockAndGo() }

        @JavascriptInterface fun home() = runOnUiThread { goHome() }
    }

    companion object {
        private const val TAG = "PipetaMic"
        private const val MIN_LISTEN_MS = 2000L
    }

    override fun onDestroy() {
        recognizer?.destroy()
        super.onDestroy()
    }
}
