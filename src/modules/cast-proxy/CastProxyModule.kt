package com.x2004durgesh.uwumi.modules

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Serves streams to a Cast receiver on the local network. The receiver is a browser: it can't send the Referer or
 * User-Agent a provider checks, and it needs CORS headers the provider's CDN doesn't send. Bytes are copied through
 * natively, Range requests forwarded, and HLS playlists rewritten so every URI in them comes back through here.
 */
class CastProxyModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("CastProxyModule")

    // Async: starting binds a socket and lists the network interfaces, which shouldn't hold the JS thread
    AsyncFunction("start") { CastProxyServer.start() }

    AsyncFunction("register") { url: String, headersJson: String -> CastProxyServer.register(url, headersJson) }

    Function("stop") { CastProxyServer.stop() }
  }
}
