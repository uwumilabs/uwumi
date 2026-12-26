package com.x2004durgesh.uwumi.modules

import expo.modules.kotlin.types.Enumerable

/** Where a show is in the row: part watched (`continue`), or finished with its next episode to start (`next`) */
enum class WatchNextKind(val value: String) : Enumerable {
  CONTINUE("continue"),
  NEXT("next"),
}
