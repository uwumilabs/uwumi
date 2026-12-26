package com.x2004durgesh.uwumi.modules

import android.content.Context
import androidx.tvprovider.media.tv.TvContractCompat
import androidx.tvprovider.media.tv.TvContractCompat.WatchNextPrograms

internal class WatchNextRow(private val context: Context) {
  private class Entry(val id: Long, val browsable: Boolean)

  /** By key, what each show last offered in the row: its episode, to continue or to start next */
  private val offered = context.getSharedPreferences("uwumi_watch_next", Context.MODE_PRIVATE)

  fun sync(items: List<WatchNextItem>) {
    // A TV home with no Watch Next row has no TV provider either
    if (context.packageManager.resolveContentProvider(TvContractCompat.AUTHORITY, 0) == null) return
    val resolver = context.contentResolver
    val entries = ownEntries().toMutableMap()
    val previously = offered.all
    val editor = offered.edit().clear()
    for (item in items) {
      val entry = entries.remove(item.key)
      val offer = "${item.kind.value}:${item.contentId}"
      editor.putString(item.key, offer)
      val values = item.toContentValues(context.packageName)
      if (entry != null && entry.browsable) {
        resolver.update(TvContractCompat.buildWatchNextProgramUri(entry.id), values, null, null)
        continue
      }
      // Gone or hidden after it was offered: the viewer removed it from the row (the launcher deletes it, or hides it
      // where only the system can show it again). It stays out until it's offered differently (another episode, or this
      // one finished), which goes in anew
      if (previously[item.key] == offer) continue
      entry?.let { resolver.delete(TvContractCompat.buildWatchNextProgramUri(it.id), null, null) }
      resolver.insert(WatchNextPrograms.CONTENT_URI, values)
    }
    for (entry in entries.values) {
      resolver.delete(TvContractCompat.buildWatchNextProgramUri(entry.id), null, null)
    }
    editor.apply()
  }

  /** By key; the provider returns only the calling app's entries */
  private fun ownEntries(): Map<String, Entry> {
    val columns = arrayOf(
      WatchNextPrograms._ID,
      WatchNextPrograms.COLUMN_INTERNAL_PROVIDER_ID,
      WatchNextPrograms.COLUMN_BROWSABLE,
    )
    val entries = mutableMapOf<String, Entry>()
    context.contentResolver.query(WatchNextPrograms.CONTENT_URI, columns, null, null, null)?.use { cursor ->
      while (cursor.moveToNext()) {
        val key = cursor.getString(1) ?: continue
        entries[key] = Entry(cursor.getLong(0), cursor.getInt(2) == 1)
      }
    }
    return entries
  }
}
