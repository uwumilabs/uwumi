package com.x2004durgesh.uwumi.modules

import android.content.ContentValues
import android.content.Intent
import android.net.Uri
import androidx.tvprovider.media.tv.TvContractCompat.PreviewPrograms
import androidx.tvprovider.media.tv.TvContractCompat.WatchNextPrograms
import androidx.tvprovider.media.tv.WatchNextProgram

internal fun WatchNextItem.toContentValues(packageName: String): ContentValues {
  val type = if (movie) WatchNextPrograms.TYPE_MOVIE else WatchNextPrograms.TYPE_TV_EPISODE
  val watchNextType = when (kind) {
    WatchNextKind.CONTINUE -> WatchNextPrograms.WATCH_NEXT_TYPE_CONTINUE
    WatchNextKind.NEXT -> WatchNextPrograms.WATCH_NEXT_TYPE_NEXT
  }
  val builder = WatchNextProgram.Builder()
    .setType(type)
    .setWatchNextType(watchNextType)
    .setInternalProviderId(key)
    .setContentId(contentId)
    .setTitle(title)
    .setLastEngagementTimeUtcMillis(lastWatchedAt)
    .setIntent(Intent(Intent.ACTION_VIEW, Uri.parse(link)).setPackage(packageName))
  positionMs?.let { builder.setLastPlaybackPositionMillis(it.toInt()) }
  durationMs?.let { builder.setDurationMillis(it.toInt()) }
  episodeTitle?.let { builder.setEpisodeTitle(it) }
  seasonNumber?.let { builder.setSeasonNumber(it) }
  episodeNumber?.let { builder.setEpisodeNumber(it) }
  poster?.let { builder.setPosterArtUri(Uri.parse(it)).setPosterArtAspectRatio(PreviewPrograms.ASPECT_RATIO_2_3) }
  return builder.build().toContentValues()
}
