// The app target imports Expo modules as internal (see AppDelegate.swift), so this module is internal too
internal import ExpoModulesCore
import UIKit

/// The home screen's long-press shortcuts. A tap reaches the app delegate (plugins/withAppShortcuts.js), which passes
/// the shortcut's link to JS through `AppShortcuts`; one that launched the app waits until JS asks for it.
@ExpoModule("AppShortcutsModule")
final class AppShortcutsModule: Module {
  func definition() -> ModuleDefinition {
    Events("onShortcut")

    OnStartObserving {
      DispatchQueue.main.async {
        AppShortcuts.listener = { [weak self] link in self?.sendEvent("onShortcut", ["link": link]) }
      }
    }

    OnStopObserving {
      DispatchQueue.main.async { AppShortcuts.listener = nil }
    }

    AsyncFunction("setShortcuts") { (shortcuts: [AppShortcut]) in
      UIApplication.shared.shortcutItems = shortcuts.map { $0.shortcutItem }
    }.runOnQueue(.main)

    AsyncFunction("takeLaunchShortcut") { () -> String? in
      AppShortcuts.takePending()
    }.runOnQueue(.main)
  }
}
