// The app target imports Expo modules as internal (see AppDelegate.swift), so this module is internal too
internal import ExpoModulesCore
import UIKit

/// A view to place in a scrolling page's content: it tells the screen's view controller that the scroll view around it
/// is the page's. The navigation bar then shows its scroll-edge look (see-through) while the page is at the top and
/// fades to its standard look as content scrolls under it, which UIKit animates itself. react-native-screens' stack
/// never tells UIKit which scroll view to follow, and UIKit can't find a list nested in React Native's views.
@ExpoModule("HeaderScrollModule")
final class HeaderScrollModule: Module {
  func definition() -> ModuleDefinition {
    View(HeaderFollowsScrollView.self) {}
  }
}
