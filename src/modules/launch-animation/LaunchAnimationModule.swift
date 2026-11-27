// The app target imports Expo modules as internal (see AppDelegate.swift), so this module is internal too
internal import ExpoModulesCore

/// Lets the launch animation (LaunchAnimation) leave once the app is ready
@ExpoModule("LaunchAnimationModule")
final class LaunchAnimationModule: Module {
  @JS
  func finish() async {
    await MainActor.run { LaunchAnimation.finish() }
  }
}
