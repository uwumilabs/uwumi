package com.x2004durgesh.uwumi.modules

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.PorterDuff
import android.os.Handler
import android.os.HandlerThread
import android.os.Looper
import android.view.Choreographer
import android.view.SurfaceHolder
import android.view.SurfaceView
import android.view.animation.PathInterpolator
import com.airbnb.lottie.AsyncUpdates
import com.airbnb.lottie.LottieComposition
import com.airbnb.lottie.LottieDrawable
import kotlin.math.min

/**
 * Draws the launch animation (LaunchAnimation) on a thread of its own, into a SurfaceView the system composites
 * without the main thread: React Native mounts the app on the main thread meanwhile, and a main-thread animation
 * stutters while it does. The overlay's black, the animation and the exit are all drawn into the surface.
 *
 * Its state is the render thread's, apart from the surface, which the main thread's callbacks hand over under `lock`.
 */
internal class LaunchAnimationRenderer(
  context: Context,
  composition: LottieComposition,
  speed: Float,
  private val sizePx: Int,
  private val exitMs: Long,
) {
  val view = SurfaceView(context).apply {
    // Above the window, so it covers React Native's views; translucent, so the app shows through as it fades
    setZOrderOnTop(true)
    holder.setFormat(PixelFormat.TRANSLUCENT)
  }

  private val thread = HandlerThread("LaunchAnimation").apply { start() }
  private val render = Handler(thread.looper)
  private val main = Handler(Looper.getMainLooper())
  private val lock = Any()
  private var surface: SurfaceHolder? = null
  private var width = 0
  private var height = 0

  private val lottie = LottieDrawable().apply {
    this.composition = composition
    // Drawn here, on this thread, frame by frame
    asyncUpdates = AsyncUpdates.DISABLED
  }
  private val playNanos = (composition.duration / speed * 1_000_000).toLong()
  private val black = Paint().apply { color = Color.BLACK }
  private val easing = PathInterpolator(0.65f, 0f, 0.35f, 1f)
  private var startedAt = 0L
  private var exitRequested = false
  private var exitStartedAt = 0L
  private var onPlayed: (() -> Unit)? = null
  private var onExited: (() -> Unit)? = null
  private var frameScheduled = false
  private val frame = Choreographer.FrameCallback { now -> drawFrame(now) }

  init {
    view.holder.addCallback(object : SurfaceHolder.Callback {
      override fun surfaceCreated(holder: SurfaceHolder) = Unit

      override fun surfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
        synchronized(lock) {
          surface = holder
          this@LaunchAnimationRenderer.width = width
          this@LaunchAnimationRenderer.height = height
        }
        render.post { scheduleFrame() }
      }

      // Waits for a frame being drawn, since the surface can't be used once this returns
      override fun surfaceDestroyed(holder: SurfaceHolder) {
        synchronized(lock) { surface = null }
      }
    })
  }

  /** Plays the animation once, then holds its last frame; `played` runs on the main thread */
  fun play(played: () -> Unit) {
    render.post {
      onPlayed = played
      scheduleFrame()
    }
  }

  /** Zooms toward the viewer as it fades, so the app shows through instead of cutting in; `exited` runs on main */
  fun exit(exited: () -> Unit) {
    render.post {
      onExited = exited
      exitRequested = true
      scheduleFrame()
    }
  }

  fun release() {
    thread.quitSafely()
  }

  private fun scheduleFrame() {
    if (frameScheduled) return
    frameScheduled = true
    Choreographer.getInstance().postFrameCallback(frame)
  }

  private fun drawFrame(now: Long) {
    frameScheduled = false
    // The clock starts with the first frame on screen; surfaceChanged schedules the next one
    if (!draw(now)) return
    val playing = progress(startedAt, now, playNanos)
    val exiting = if (exitRequested) progress(exitStartedAt, now, exitMs * 1_000_000) else 0f
    if (playing >= 1f) {
      onPlayed?.let { played -> main.post { played() } }
      onPlayed = null
    }
    if (exiting >= 1f) {
      onExited?.let { exited -> main.post { exited() } }
      onExited = null
    } else if (playing < 1f || exitRequested) {
      scheduleFrame()
    }
  }

  private fun progress(since: Long, now: Long, duration: Long) = min((now - since).toFloat() / duration, 1f)

  /** Draws the frame for `now`; false when there's no surface to draw on yet */
  private fun draw(now: Long): Boolean {
    synchronized(lock) {
      val holder = surface ?: return false
      val canvas = lockCanvas(holder) ?: return false
      if (startedAt == 0L) startedAt = now
      if (exitRequested && exitStartedAt == 0L) exitStartedAt = now
      lottie.progress = progress(startedAt, now, playNanos)
      val exit = if (exitRequested) easing.getInterpolation(progress(exitStartedAt, now, exitMs * 1_000_000)) else 0f
      try {
        canvas.drawColor(Color.TRANSPARENT, PorterDuff.Mode.CLEAR)
        val scale = 1f + 0.6f * exit
        val alpha = ((1f - exit) * 255).toInt()
        canvas.scale(scale, scale, width / 2f, height / 2f)
        black.alpha = alpha
        canvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), black)
        canvas.translate((width - sizePx) / 2f, (height - sizePx) / 2f)
        lottie.setBounds(0, 0, sizePx, sizePx)
        lottie.alpha = alpha
        lottie.draw(canvas)
      } finally {
        holder.unlockCanvasAndPost(canvas)
      }
      return true
    }
  }

  // A software canvas: a hardware one hands each frame to Android's RenderThread, which was still drawing when the
  // overlay came off after the exit and crashed tearing the surface down (SIGSEGV in eglDestroySurface, 2026-11-27)
  private fun lockCanvas(holder: SurfaceHolder): Canvas? = try {
    holder.lockCanvas()
  } catch (e: IllegalStateException) {
    // The surface went away between the check and the lock
    null
  }
}
