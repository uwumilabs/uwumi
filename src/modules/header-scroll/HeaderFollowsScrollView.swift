// The app target imports Expo modules as internal (see AppDelegate.swift)
internal import ExpoModulesCore
import UIKit

/// HeaderScrollModule's view: while it's in a window, its screen's view controller follows the scroll view around it
final class HeaderFollowsScrollView: ExpoView {
  private weak var followed: UIScrollView?
  private weak var controller: UIViewController?

  override func didMoveToWindow() {
    super.didMoveToWindow()
    // A screen covered by another leaves the window, and comes back to it on the way back
    if window != nil {
      follow()
    } else {
      release()
    }
  }

  private func follow() {
    guard let scrollView = enclosingScrollView(), let controller = owningViewController() else {
      return
    }
    controller.setContentScrollView(scrollView, for: .top)
    followed = scrollView
    self.controller = controller
  }

  /// Only if the controller still follows this view's list: a new list's marker may have taken over first
  private func release() {
    guard let controller, let followed, controller.contentScrollView(for: .top) === followed else {
      return
    }
    controller.setContentScrollView(nil, for: .top)
  }
}
