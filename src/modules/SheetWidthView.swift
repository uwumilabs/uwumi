// The app target imports Expo modules as internal (see AppDelegate.swift)
internal import ExpoModulesCore
import UIKit

/// SheetWidthModule's view: placed in a sheet, it caps the sheet's width
final class SheetWidthView: ExpoView {
  var maxWidth: CGFloat = 0

  override func didMoveToWindow() {
    super.didMoveToWindow()
    limitSheet()
  }

  func limitSheet() {
    guard maxWidth > 0, window != nil, let controller = owningController() else {
      return
    }
    // The sheet's own hosting controller is the root of the owning controller's parents
    var root = controller
    while let parent = root.parent {
      root = parent
    }
    guard let sheet = root.sheetPresentationController else {
      return
    }
    sheet.animateChanges {
      sheet.prefersEdgeAttachedInCompactHeight = true
      sheet.widthFollowsPreferredContentSizeWhenEdgeAttached = true
      root.preferredContentSize = CGSize(width: maxWidth, height: root.preferredContentSize.height)
    }
  }

  private func owningController() -> UIViewController? {
    var responder: UIResponder? = next
    while let current = responder {
      if let controller = current as? UIViewController {
        return controller
      }
      responder = current.next
    }
    return nil
  }
}
