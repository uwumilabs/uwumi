// The app target imports Expo modules as internal (see AppDelegate.swift), so this module is internal too
internal import ExpoModulesCore

/**
 * Serves streams to a Cast receiver on the local network. The receiver is a browser: it can't send the Referer or
 * User-Agent a provider checks, and it needs CORS headers the provider's CDN doesn't send. Bytes are copied through
 * natively, Range requests forwarded, and HLS playlists rewritten so every URI in them comes back through here.
 */
@ExpoModule("CastProxyModule")
final class CastProxyModule: Module {
  /// Starts the server if it isn't running; resolves with its address on the local network
  @JS
  func start() async throws -> String {
    try await CastProxyServer.shared.start()
  }

  /// The server's URL for `url`, which it fetches with `headersJson`'s headers
  @JS
  func register(url: String, headersJson: String) async throws -> String {
    try await CastProxyServer.shared.register(url: url, headersJson: headersJson)
  }

  @JS
  func stop() {
    CastProxyServer.shared.stop()
  }
}
