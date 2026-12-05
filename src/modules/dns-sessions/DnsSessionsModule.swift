// The app target imports Expo modules as internal (see AppDelegate.swift), so this module is internal too
internal import ExpoModulesCore
internal import Expo
import SDWebImage

/**
 * iOS: react-native-nitro-dns's URLProtocol is only in React Native's own session. This adds it to expo's fetch and to
 * expo-image's downloader too, and tells it which hosts to take, so only the routed ones (TMDB, for "Movie and show
 * info") leave URLSession's own path. It passes every request on while interception is off.
 */
@ExpoModule("DnsSessionsModule")
final class DnsSessionsModule: Module {
  @MainActor private static var wired = false

  // Before the JS bundle runs: expo's fetch makes its session at its first request, which can come before any JS
  // call here would land
  override func didCreate() {
    guard let protocolClass = NSClassFromString("NitroDnsURLProtocol") else { return }
    if Thread.isMainThread {
      MainActor.assumeIsolated { Self.wire(protocolClass) }
    } else {
      DispatchQueue.main.async { MainActor.assumeIsolated { Self.wire(protocolClass) } }
    }
  }

  /// `hostsJson`: the hosts to intercept, with their subdomains, as a JSON array; `null` for every host
  @JS
  func route(hostsJson: String) async {
    guard let protocolClass = NSClassFromString("NitroDnsURLProtocol"),
          let managerClass = NSClassFromString("NitroDnsInterceptionManager"),
          let manager = (managerClass as AnyObject).perform(NSSelectorFromString("shared"))?.takeUnretainedValue()
            as? NSObject
    else { return }
    let hosts = (try? JSONSerialization.jsonObject(with: Data(hostsJson.utf8))) as? [String]
    manager.setValue(hosts, forKey: "hosts")
    await MainActor.run { Self.wire(protocolClass) }
  }

  @MainActor
  private static func wire(_ protocolClass: AnyClass) {
    guard !wired else { return }
    wired = true

    // expo's own defaults, with the URLProtocol first; read as its session is created, at the first fetch
    ExpoFetchCustomExtension.setCustomURLSessionConfigurationProvider {
      let config = URLSessionConfiguration.default
      config.httpShouldSetCookies = true
      config.httpCookieAcceptPolicy = .always
      config.httpCookieStorage = HTTPCookieStorage.shared
      config.protocolClasses = [protocolClass] + (config.protocolClasses ?? [])
      return config
    }

    // SDWebImage's shared downloader made its session already, so a downloader with the URLProtocol takes its place
    let session = (SDWebImageDownloaderConfig.default.sessionConfiguration?.copy() as? URLSessionConfiguration)
      ?? URLSessionConfiguration.default
    session.protocolClasses = [protocolClass] + (session.protocolClasses ?? [])
    SDWebImageDownloaderConfig.default.sessionConfiguration = session
    let downloader = SDWebImageDownloader(config: SDWebImageDownloaderConfig.default)
    let loaders = SDImageLoadersManager.shared.loaders ?? []
    SDImageLoadersManager.shared.loaders = loaders.map {
      ($0 as AnyObject) === SDWebImageDownloader.shared ? downloader : $0
    }
  }
}
