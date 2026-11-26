package com.x2004durgesh.uwumi.modules

import android.animation.Animator
import android.animation.AnimatorListenerAdapter
import android.app.Activity
import android.graphics.Color
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.accessibility.AccessibilityNodeInfo
import android.view.animation.PathInterpolator
import android.widget.FrameLayout
import com.airbnb.lottie.LottieAnimationView
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlin.math.min

/**
 * The launch animation, drawn from the activity's first frame instead of once the JS bundle has loaded. MainActivity
 * shows it (plugins/withLaunchAnimation.js); JS finishes it when the app is ready, and it leaves once it has played.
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
  private var shown = false
  private var overlay: View? = null
  private var played = false
  private var finishRequested = false

  /** Once per process: a recreated activity (a theme or locale change) keeps the app as it is */
  fun show(activity: Activity) {
    if (shown) return
    shown = true
    val metrics = activity.resources.displayMetrics
    val size = min(min(metrics.widthPixels, metrics.heightPixels) * 0.8f, 420 * metrics.density).toInt()
    val animation = LottieAnimationView(activity).apply {
      setAnimation(ASSET)
      speed = SPEED
      addAnimatorListener(object : AnimatorListenerAdapter() {
        override fun onAnimationEnd(animation: Animator) {
          played = true
          if (finishRequested) exit() else main.postDelayed(::exit, UNFINISHED_EXIT_MS)
        }
      })
      playAnimation()
    }
    val view = FrameLayout(activity).apply {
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
      addView(animation, FrameLayout.LayoutParams(size, size, Gravity.CENTER))
    }
    // Over the whole window, so React Native's later setContentView can't replace it
    (activity.window.decorView as ViewGroup).addView(
      view,
      ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT),
    )
    overlay = view
  }

  fun finish() {
    main.post {
      finishRequested = true
      if (played) exit()
    }
  }

  // Zooms toward the viewer as it fades, so the app shows through it instead of cutting in
  private fun exit() {
    val view = overlay ?: return
    overlay = null
    view.animate()
      .alpha(0f)
      .scaleX(1.6f)
      .scaleY(1.6f)
      .setDuration(EXIT_MS)
      .setInterpolator(PathInterpolator(0.65f, 0f, 0.35f, 1f))
      .withEndAction { (view.parent as? ViewGroup)?.removeView(view) }
      .start()
  }
}

class LaunchAnimationModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LaunchAnimationModule")

    Function("finish") { LaunchAnimation.finish() }
  }
}
