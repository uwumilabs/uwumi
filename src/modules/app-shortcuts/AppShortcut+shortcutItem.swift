import UIKit

extension AppShortcut {
  var shortcutItem: UIApplicationShortcutItem {
    UIApplicationShortcutItem(
      type: id,
      localizedTitle: title,
      localizedSubtitle: subtitle,
      icon: UIApplicationShortcutIcon(systemImageName: icon.systemImageName),
      userInfo: ["link": link as NSString]
    )
  }
}
