internal import ExpoModulesCore

struct AppShortcut: Record {
  @Field var id: String = ""
  @Field var title: String = ""
  @Field var subtitle: String?
  @Field var icon: ShortcutIcon = .play
  @Field var link: String = ""
}
