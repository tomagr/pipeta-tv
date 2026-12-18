package com.familia.pipetatv

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Switches the gate back on after a reboot or an app update, which can turn it off. */
class KeepGateOn : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        Prefs.enableService(context)
    }
}
