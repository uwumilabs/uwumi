package com.x2004durgesh.uwumi.modules

import android.app.Activity
import android.content.Context
import android.graphics.Color
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.ViewGroup
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.FrameLayout
import com.airbnb.lottie.LottieComposition
import com.airbnb.lottie.LottieCompositionFactory
import kotlin.math.min

/**
 * The launch animation, drawn from the activity's first frame instead of once the JS bundle has loaded. MainApplication
 * preloads it and MainActivity shows it (plugins/withLaunchAnimation.js); JS finishes it (LaunchAnimationModule) when
 * the app is ready, and it leaves once it has played. LaunchAnimationRenderer draws it off the main thread; everything
 * here runs on the main thread, which owns this state.
 */
object LaunchAnimation {
  // Bundled by plugins/withLaunchAnimation.js from assets/animations
  private const val ASSET = "uwumi-splash.json"
  // Twice its authored speed (2.5 s), so it doesn't hold back an app that's ready in about a second
  private const val SPEED = 2f
  private const val EXIT_MS = 550L
  // Leaves after this even if JS never finishes it (a bundle that failed to load), so nothing hides behind it
  private const val UNFINISHED_EXIT_MS = 8000L
  private val main = Handler(Looper.getMainLooper())
  private var preloading = false
  private var loaded = false
  // Null once loaded when the file couldn't be parsed: the overlay then just covers the start and fades
  private var composition: LottieComposition? = null
  private var shown = false
  private var overlay: FrameLayout? = null
  private var renderer: LaunchAnimationRenderer? = null
  private var played = false
  private var finishRequested = false

  /**
   * As the process starts: reads and parses the animation on a thread of its own, so it's ready by the time the
   * activity shows it rather than parsed after
   */
  fun preload(context: Context) {
    if (preloading) return
    preloading = true
    val app = context.applicationContext
    Thread({
      val parsed = LottieCompositionFactory.fromAssetSync(app, ASSET).value
      // Ahead of React Native's start-up work already queued on the main thread
      main.postAtFrontOfQueue {
        composition = parsed
        loaded = true
        overlay?.let(::start)
      }
    }, "LaunchAnimationPreload").start()
  }

  /** Once per process: a recreated activity (a theme or locale change) keeps the app as it is */
  fun show(activity: Activity) {
    if (shown) return
    shown = true
    preload(activity)
    val container = FrameLayout(activity).apply {
      // Until the animation's surface has its first frame, which then draws the black itself
      setBackgroundColor(Color.BLACK)
      // Takes the taps meant for the app underneath until it's gone
      isClickable = true
      contentDescription = "uwumi"
      // The e2e tests wait for it by this id (RN views get theirs from testID)
      accessibilityDelegate = object : View.AccessibilityDelegate() {
        override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
          super.onInitializeAccessibilityNodeInfo(host, info)
          info.viewIdResourceName = "splash-overlay"
        }
      }
      // The activity went away under it
      addOnAttachStateChangeListener(object : View.OnAttachStateChangeListener {
        override fun onViewAttachedToWindow(view: View) = Unit
        override fun onViewDetachedFromWindow(view: View) {
          if (overlay === view) drop()
        }
      })
    }
    // Over the whole window, so React Native's later setContentView can't replace it
    (activity.window.decorView as ViewGroup).addView(container, ViewGroup.LayoutParams(MATCH_PARENT, MATCH_PARENT))
    overlay = container
    if (loaded) start(container)
  }

  fun finish() {
    finishRequested = true
    if (played) exit()
  }

  private fun start(container: FrameLayout) {
    val composition = composition ?: return onPlayed()
    val metrics = container.resources.displayMetrics
    val size = min(min(metrics.widthPixels, metrics.heightPixels) * 0.8f, 420 * metrics.density).toInt()
    val started = LaunchAnimationRenderer(container.context, composition, SPEED, size, EXIT_MS)
    container.addView(started.view, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
    renderer = started
    started.play(::onPlayed)
  }

  private fun onPlayed() {
    played = true
    if (finishRequested) exit() else main.postDelayed(::exit, UNFINISHED_EXIT_MS)
  }

  private fun exit() {
    val container = overlay ?: return
    overlay = null
    val leaving = renderer
    renderer = null
    // The surface fades to show the app, so nothing may stay opaque under it
    container.background = null
    if (leaving != null) {
      leaving.exit {
        remove(container)
        leaving.release()
      }
    } else {
      container.animate().alpha(0f).setDuration(EXIT_MS).withEndAction { remove(container) }.start()
    }
  }

  private fun drop() {
    renderer?.release()
    renderer = null
    overlay = null
  }

  private fun remove(container: View) {
    (container.parent as? ViewGroup)?.removeView(container)
  }
}
