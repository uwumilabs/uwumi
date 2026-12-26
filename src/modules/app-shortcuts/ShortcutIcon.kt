package com.x2004durgesh.uwumi.modules

import expo.modules.kotlin.types.Enumerable

/** Each is a drawable `shortcut_<value>` that plugins/withAppShortcuts.js draws */
enum class ShortcutIcon(val value: String) : Enumerable {
  SEARCH("search"),
  DOWNLOAD("download"),
  PLAY("play"),
}
