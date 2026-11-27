// The app target imports Expo modules as internal (see AppDelegate.swift), so this module is internal too
internal import ExpoModulesCore
import UIKit

/// A view to place in a sheet's content: on an iPhone in landscape a sheet spans the screen, which neither SwiftUI nor
/// @expo/ui can change. Attached to the bottom edge instead, the sheet's width follows its preferred width, which this
/// sets to `maxWidth` (Material 3's sheet width, as on Android).
@ExpoModule("SheetWidthModule")
final class SheetWidthModule: Module {
  func definition() -> ModuleDefinition {
    View(SheetWidthView.self) {
      Prop("maxWidth") { (view: SheetWidthView, maxWidth: Double) in
        view.maxWidth = CGFloat(maxWidth)
        view.limitSheet()
      }
    }
  }
}
