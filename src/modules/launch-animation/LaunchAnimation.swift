import Lottie
import UIKit

/// The launch animation, drawn from the window's first frame instead of once the JS bundle has loaded. SceneDelegate
/// shows it (plugins/withLaunchAnimation.js); JS finishes it (LaunchAnimationModule) when the app is ready, and it
/// leaves once it has played. Everything here runs on the main thread, which owns its state, apart from decoding the
/// file.
final class LaunchAnimation {
  // Bundled by plugins/withLaunchAnimation.js from assets/animations
  private static let name = "uwumi-splash"
  // Twice its authored speed (2.5 s), so it doesn't hold back an app that's ready in about a second
  private static let speed: CGFloat = 2
  private static let exitDuration: TimeInterval = 0.55
  // Leaves after this even if JS never finishes it (a bundle that failed to load), so nothing hides behind it
  private static let unfinishedExitDelay: TimeInterval = 8
  private static var shown = false
  private static var overlay: UIView?
  private static var played = false
  private static var finishRequested = false

  /// Once per process: a scene that reconnects keeps the app as it is
  static func show(in window: UIWindow) {
    guard !shown else {
      return
    }
    shown = true
    let view = UIView(frame: window.bounds)
    view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    view.backgroundColor = .black
    // The e2e tests wait for it by this id (RN views get theirs from testID)
    view.isAccessibilityElement = true
    view.accessibilityIdentifier = "splash-overlay"
    view.accessibilityLabel = "uwumi"
    // VoiceOver stays on it rather than reading the app mounting underneath
    view.accessibilityViewIsModal = true
    // Over the root view controller's view, where React Native draws
    window.addSubview(view)
    overlay = view

    // Decoded off the main thread, which React Native is starting on: the animation's first frames are black, so it
    // can join the overlay a moment later without a visible change
    DispatchQueue.global(qos: .userInteractive).async {
      let decoded = LottieAnimation.named(name)
      DispatchQueue.main.async { play(decoded, in: view) }
    }
  }

  static func finish() {
    finishRequested = true
    if played {
      exit()
    }
  }

  private static func play(_ decoded: LottieAnimation?, in view: UIView) {
    guard overlay === view, let decoded else {
      // Nothing to play: the overlay only covers the start
      return onPlayed()
    }
    let side = min(min(view.bounds.width, view.bounds.height) * 0.8, 420)
    // The Core Animation engine plays it on the system's render server, so it stays smooth while React Native starts
    // on the main thread (`.automatic` picks it for every animation that engine can draw, this one included)
    let animation = LottieAnimationView(animation: decoded, configuration: LottieConfiguration(renderingEngine: .automatic))
    animation.backgroundBehavior = .pauseAndRestore
    animation.frame = CGRect(x: 0, y: 0, width: side, height: side)
    animation.center = CGPoint(x: view.bounds.midX, y: view.bounds.midY)
    animation.autoresizingMask = [.flexibleLeftMargin, .flexibleRightMargin, .flexibleTopMargin, .flexibleBottomMargin]
    animation.animationSpeed = speed
    view.addSubview(animation)
    animation.play { _ in onPlayed() }
  }

  private static func onPlayed() {
    played = true
    if finishRequested {
      exit()
    } else {
      DispatchQueue.main.asyncAfter(deadline: .now() + unfinishedExitDelay) { exit() }
    }
  }

  // Zooms toward the viewer as it fades, so the app shows through it instead of cutting in
  private static func exit() {
    guard let view = overlay else {
      return
    }
    overlay = nil
    UIView.animate(
      withDuration: exitDuration,
      delay: 0,
      options: [.curveEaseInOut],
      animations: {
        view.alpha = 0
        view.transform = CGAffineTransform(scaleX: 1.6, y: 1.6)
      },
      completion: { _ in view.removeFromSuperview() }
    )
  }
}
