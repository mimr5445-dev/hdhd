package com.rws.engine.platform

import android.content.Context
import android.view.Choreographer
import android.view.MotionEvent
import android.view.SurfaceHolder
import android.view.SurfaceView
import kotlin.math.hypot

/**
 * Native Vulkan viewport SurfaceView with touch-first gestures:
 *  - 1 finger: tap to select or drag along active axis
 *  - 2 fingers pinch: zoom camera
 *  - 2 fingers drag: orbit camera
 */
class RwsVulkanSurfaceView(
    context: Context,
    private val onSingleTap: (normX: Float, normY: Float) -> Unit = { _, _ -> },
    private val onStatus: (Boolean) -> Unit = {}
) : SurfaceView(context), SurfaceHolder.Callback, Choreographer.FrameCallback {

    private var active = false
    private var lastFrameNanos = 0L
    private var lastTwoFingerDist = 0f
    private var lastMidX = 0f
    private var lastMidY = 0f

    init {
        holder.addCallback(this)
    }

    override fun surfaceCreated(holder: SurfaceHolder) {
        val ok = RwsNativeBridge.nativeOnSurfaceCreated(holder.surface, context.assets, width.coerceAtLeast(1), height.coerceAtLeast(1))
        active = ok
        lastFrameNanos = System.nanoTime()
        onStatus(ok)
        if (ok) Choreographer.getInstance().postFrameCallback(this)
    }

    override fun surfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
        if (active) RwsNativeBridge.nativeOnSurfaceChanged(width, height)
    }

    override fun surfaceDestroyed(holder: SurfaceHolder) {
        active = false
        Choreographer.getInstance().removeFrameCallback(this)
        RwsNativeBridge.nativeOnSurfaceDestroyed()
    }

    override fun doFrame(frameTimeNanos: Long) {
        if (!active) return
        val dt = ((frameTimeNanos - lastFrameNanos).coerceAtLeast(0L)) / 1_000_000_000.0
        lastFrameNanos = frameTimeNanos
        RwsNativeBridge.nativeOnFrame(dt.coerceIn(0.0, 0.1))
        Choreographer.getInstance().postFrameCallback(this)
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        when (event.actionMasked) {
            MotionEvent.ACTION_POINTER_DOWN -> if (event.pointerCount == 2) {
                lastTwoFingerDist = hypot(event.getX(0) - event.getX(1), event.getY(0) - event.getY(1))
                lastMidX = (event.getX(0) + event.getX(1)) * 0.5f
                lastMidY = (event.getY(0) + event.getY(1)) * 0.5f
            }
            MotionEvent.ACTION_MOVE -> if (event.pointerCount == 2) {
                val dist = hypot(event.getX(0) - event.getX(1), event.getY(0) - event.getY(1))
                if (lastTwoFingerDist > 10f && dist > 10f) {
                    RwsNativeBridge.nativeZoom(dist / lastTwoFingerDist)
                }
                val midX = (event.getX(0) + event.getX(1)) * 0.5f
                val midY = (event.getY(0) + event.getY(1)) * 0.5f
                RwsNativeBridge.nativeOrbit((midX - lastMidX) * -0.008f, (midY - lastMidY) * 0.008f)
                lastTwoFingerDist = dist
                lastMidX = midX
                lastMidY = midY
            }
            MotionEvent.ACTION_UP -> if (event.pointerCount == 1 && width > 0 && height > 0) {
                onSingleTap(event.x / width.toFloat(), event.y / height.toFloat())
            }
        }
        return true
    }
}
