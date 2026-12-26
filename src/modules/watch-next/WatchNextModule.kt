package com.x2004durgesh.uwumi.modules

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Android TV's Watch Next row (Google TV's Continue watching): the app's own entries, as JS lists them */
class WatchNextModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("WatchNextModule")

    // Async: the TV provider is another process's database
    AsyncFunction("sync") { items: List<WatchNextItem> ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      WatchNextRow(context).sync(items)
    }
  }
}
