package com.x2004durgesh.uwumi.modules

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.graphics.drawable.IconCompat

internal fun AppShortcut.toShortcutInfo(context: Context, rank: Int): ShortcutInfoCompat {
  // By name: inline modules compile outside the app, so its R class isn't theirs to import
  val drawable = context.resources.getIdentifier("shortcut_${icon.value}", "drawable", context.packageName)
  check(drawable != 0) { "No drawable shortcut_${icon.value}: plugins/withAppShortcuts.js draws one per ShortcutIcon" }
  return ShortcutInfoCompat.Builder(context, id)
    .setShortLabel(title)
    .setLongLabel(subtitle?.let { "$title · $it" } ?: title)
    .setIcon(IconCompat.createWithResource(context, drawable))
    .setIntent(Intent(Intent.ACTION_VIEW, Uri.parse(link)).setPackage(context.packageName))
    .setRank(rank)
    .build()
}
