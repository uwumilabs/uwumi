import Foundation
import Network

/// One receiver request the cast proxy is answering from upstream (CastProxyServer), touched only on its queue
final class CastProxyRelay {
  let connection: NWConnection
  let target: String
  let session: String
  let method: String
  var response: HTTPURLResponse?
  var playlist = false
  var headSent = false
  var body = Data()
  var inFlight = 0

  init(connection: NWConnection, target: String, session: String, method: String) {
    self.connection = connection
    self.target = target
    self.session = session
    self.method = method
  }
}
