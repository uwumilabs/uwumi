package com.x2004durgesh.uwumi.modules

import android.graphics.Rect
import android.view.View
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.lang.ref.WeakReference

/**
 * TV: the view that had the D-pad focus as a dialog opened, given the focus back as it closes. The app's dialogs are in
 * the screen's window, so a closing one would leave the focus on the screen's first control (a native sheet's own
 * window did this by itself). Any view: Compose rows too, which JS holds no ref to. A stack, for a dialog opened from
 * another.
 */
class FocusMemoryModule : Module() {
  private class Saved(val view: WeakReference<View>, val rect: Rect)

  private val saved = ArrayDeque<Saved?>()

  override fun definition() = ModuleDefinition {
    Name("FocusMemoryModule")

    AsyncFunction("save") {
      val view = appContext.currentActivity?.currentFocus
      // A Compose host is one view for its whole list; its focused rect is the focused row's
      saved.addLast(view?.let { Saved(WeakReference(it), Rect().also(it::getFocusedRect)) })
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("restore") {
      val entry = saved.removeLastOrNull() ?: return@AsyncFunction null
      val view = entry.view.get()?.takeIf { it.isAttachedToWindow } ?: return@AsyncFunction null
      // Searched down from just above the row, so Compose enters its list at that row rather than its first; any other
      // view takes the focus itself
      val above = Rect(entry.rect).apply { offset(0, -height()) }
      view.requestFocus(View.FOCUS_DOWN, above)
    }.runOnQueue(Queues.MAIN)
  }
}
