package com.familia.pipetatv

import android.accessibilityservice.AccessibilityService
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.accessibility.AccessibilityEvent

class GateService : AccessibilityService() {
    private val handler = Handler(Looper.getMainLooper())
    private var lastLaunch = 0L

    private val screenOff =
        object : BroadcastReceiver() {
            override fun onReceive(context: Context, intent: Intent) {
                if (Prefs.config(context).optInt("minutes", 60) <= 0) Prefs.lock(context)
            }
        }

    // Catches the unlock window running out while a video keeps playing.
    private val tick =
        object : Runnable {
            override fun run() {
                rootInActiveWindow?.packageName?.toString()?.let { gate(it) }
                handler.postDelayed(this, 30_000)
            }
        }

    override fun onServiceConnected() {
        registerReceiver(screenOff, IntentFilter(Intent.ACTION_SCREEN_OFF))
        handler.postDelayed(tick, 30_000)
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent) {
        if (event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
        event.packageName?.toString()?.let { gate(it) }
    }

    private fun gate(pkg: String) {
        if (pkg == packageName) return
        if (!Rules.shouldGate(Prefs.config(this), pkg, Prefs.isUnlocked(this))) return
        val now = SystemClock.elapsedRealtime()
        if (now - lastLaunch < 1500) return
        lastLaunch = now
        startActivity(
            Intent(this, ChallengeActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                .putExtra("target", pkg)
        )
    }

    override fun onInterrupt() {}

    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        runCatching { unregisterReceiver(screenOff) }
        super.onDestroy()
    }
}
