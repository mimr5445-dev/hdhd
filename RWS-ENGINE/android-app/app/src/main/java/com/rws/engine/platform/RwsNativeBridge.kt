package com.rws.engine.platform

import android.content.res.AssetManager
import android.view.Surface

/** Direct JNI boundary between Kotlin UI and C++20 RWS Engine (no WebView). */
object RwsNativeBridge {
    init {
        System.loadLibrary("rws_engine")
    }

    external fun nativeOnSurfaceCreated(surface: Surface, assets: AssetManager, width: Int, height: Int): Boolean
    external fun nativeOnSurfaceChanged(width: Int, height: Int)
    external fun nativeOnFrame(deltaSeconds: Double)
    external fun nativeOnSurfaceDestroyed()

    external fun nativeOrbit(deltaYaw: Float, deltaPitch: Float)
    external fun nativeZoom(scaleFactor: Float)
    external fun nativeApplyCameraPreset(presetId: String)
    external fun nativeSeek(seconds: Double)
    external fun nativeSetPlaying(playing: Boolean)
}
