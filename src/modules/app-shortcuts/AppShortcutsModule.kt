package com.x2004durgesh.uwumi.modules

import androidx.core.content.pm.ShortcutManagerCompat
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** The launcher's long-press shortcuts. Each opens one of the app's own links, which the router reads as any link */
class AppShortcutsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("AppShortcutsModule")

    // Async: the launcher's shortcut service is a call into another process
    AsyncFunction("setShortcuts") { shortcuts: List<AppShortcut> ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val set = ShortcutManagerCompat.setDynamicShortcuts(
        context,
        shortcuts.mapIndexed { rank, shortcut -> shortcut.toShortcutInfo(context, rank) },
      )
      // False when the launcher rate-limits an app in the background; JS sends them again
      check(set) { "The launcher didn't take the shortcuts (rate-limited)" }
    }
  }
}
