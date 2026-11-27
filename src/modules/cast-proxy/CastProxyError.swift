/// Why the cast proxy couldn't serve a stream (CastProxyServer)
struct CastProxyError: Error, CustomStringConvertible {
  let description: String
  init(_ description: String) { self.description = description }
}
