internal import Expo
// @generated begin uwumi-launch-animation-import - expo prebuild (DO NOT MODIFY) sync-cb96ac68629f74d16723c586b314ee70d1c869db
import UIKit
// @generated end uwumi-launch-animation-import

@objc(SceneDelegate)
class SceneDelegate: ExpoAppSceneDelegate {
// @generated begin uwumi-launch-animation - expo prebuild (DO NOT MODIFY) sync-700f52465fa1c1307edad0b330ede70e94478b19
  override func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    super.scene(scene, willConnectTo: session, options: connectionOptions)
    if let window {
      LaunchAnimation.show(in: window)
    }
  }
// @generated end uwumi-launch-animation
  // Extension point for config plugins.
}
