package com.x2004durgesh.uwumi.modules

import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class WatchNextItem : Record {
  /** The show; the row keeps one entry per show */
  @Field val key: String = ""
  /** The episode */
  @Field val contentId: String = ""
  @Field val kind: WatchNextKind = WatchNextKind.CONTINUE
  @Field val movie: Boolean = false
  @Field val title: String = ""
  @Field val episodeTitle: String? = null
  @Field val seasonNumber: Int? = null
  @Field val episodeNumber: Int? = null
  @Field val poster: String? = null
  @Field val link: String = ""
  @Field val positionMs: Long? = null
  @Field val durationMs: Long? = null
  @Field val lastWatchedAt: Long = 0
}
