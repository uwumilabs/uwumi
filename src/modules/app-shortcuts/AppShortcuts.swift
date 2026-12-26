import UIKit

/// Shortcut taps, from the app delegate to JS. Touched on the main queue only.
enum AppShortcuts {
  static var listener: ((String) -> Void)?
  private static var pending: String?

  /// Whether the shortcut was one of the app's: it carries the link it opens
  static func receive(_ item: UIApplicationShortcutItem) -> Bool {
    guard let link = item.userInfo?["link"] as? String else { return false }
    if let listener {
      listener(link)
    } else {
      pending = link
    }
    return true
  }

  static func takePending() -> String? {
    defer { pending = nil }
    return pending
  }
}
