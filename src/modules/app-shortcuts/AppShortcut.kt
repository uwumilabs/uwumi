package com.x2004durgesh.uwumi.modules

import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class AppShortcut : Record {
  @Field val id: String = ""
  @Field val title: String = ""
  @Field val subtitle: String? = null
  @Field val icon: ShortcutIcon = ShortcutIcon.PLAY
  @Field val link: String = ""
}
