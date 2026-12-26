extension ShortcutIcon {
  var systemImageName: String {
    switch self {
    case .search: "magnifyingglass"
    case .download: "arrow.down.circle"
    case .play: "play.fill"
    }
  }
}
