import Foundation
import Network
import os

/// The cast proxy's HTTP server (CastProxyModule). Everything it holds is touched only on its serial queue, so it needs no
/// locks: the listener, the connections, the upstream requests and the sessions' headers.
final class CastProxyServer: NSObject, URLSessionDataDelegate {
  static let shared = CastProxyServer()

  private static let chunk = 256 * 1024
  private static let log = Logger(subsystem: "com.x2004durgesh.uwumi", category: "CastProxy")
  private static let cors = [
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Expose-Headers": "Content-Length, Content-Range, Content-Type",
  ]

  private let queue = DispatchQueue(label: "uwumi.cast-proxy")
  private var listener: NWListener?
  private var port: UInt16 = 0
  // Calls that came while the listener was starting, answered once it's ready or has failed
  private var starting: [(Result<UInt16, Error>) -> Void] = []
  private var headersBySession: [String: [String: String]] = [:]
  private var relays: [Int: CastProxyRelay] = [:]

  private lazy var urlSession: URLSession = {
    let delegateQueue = OperationQueue()
    delegateQueue.underlyingQueue = queue
    delegateQueue.maxConcurrentOperationCount = 1
    return URLSession(configuration: .ephemeral, delegate: self, delegateQueue: delegateQueue)
  }()

  /// Starts the server if it isn't running; returns its address on the local network
  func start() async throws -> String {
    let port = try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<UInt16, Error>) in
      queue.async { self.listen { continuation.resume(with: $0) } }
    }
    guard let address = Self.lanAddress() else { throw CastProxyError("Not on a local network") }
    return "http://\(address):\(port)"
  }

  /// The server's URL for `url`, which it fetches with `headersJson`'s headers
  func register(url: String, headersJson: String) async throws -> String {
    let base = try await start()
    let parsed = try JSONSerialization.jsonObject(with: Data(headersJson.utf8)) as? [String: Any]
    let headers = parsed?.compactMapValues { $0 as? String } ?? [:]
    let session = String(UUID().uuidString.prefix(8)).lowercased()
    // Queued before the URL goes out, so the receiver's request for it finds the headers
    queue.async { self.headersBySession[session] = headers }
    return base + Self.path(session: session, url: url)
  }

  func stop() {
    queue.async {
      self.listener?.cancel()
      self.listener = nil
      self.port = 0
      self.headersBySession.removeAll()
      self.settle(.failure(CastProxyError("The cast server stopped")))
    }
  }

  // MARK: - Listener

  private func listen(_ done: @escaping (Result<UInt16, Error>) -> Void) {
    if listener != nil, port != 0 { return done(.success(port)) }
    starting.append(done)
    guard listener == nil else { return }
    let created: NWListener
    do {
      created = try NWListener(using: .tcp, on: .any)
    } catch {
      return settle(.failure(error))
    }
    created.newConnectionHandler = { [weak self] connection in self?.accept(connection) }
    created.stateUpdateHandler = { [weak self] state in
      guard let self, self.listener === created else { return }
      switch state {
      case .ready:
        guard let assigned = created.port?.rawValue, assigned != 0 else { return self.discard(created) }
        self.port = assigned
        self.settle(.success(assigned))
      case .failed, .cancelled:
        self.discard(created)
      default:
        break
      }
    }
    listener = created
    created.start(queue: queue)
  }

  private func discard(_ failed: NWListener) {
    failed.cancel()
    listener = nil
    port = 0
    settle(.failure(CastProxyError("The cast server couldn't start")))
  }

  private func settle(_ result: Result<UInt16, Error>) {
    let waiting = starting
    starting.removeAll()
    waiting.forEach { $0(result) }
  }

  // MARK: - Connections

  private func accept(_ connection: NWConnection) {
    connection.start(queue: queue)
    receiveHead(connection, buffer: Data())
  }

  private func receiveHead(_ connection: NWConnection, buffer: Data) {
    connection.receive(minimumIncompleteLength: 1, maximumLength: 16 * 1024) { [weak self] data, _, complete, error in
      guard let self else { return }
      var buffer = buffer
      if let data { buffer.append(data) }
      if let end = buffer.range(of: Data("\r\n\r\n".utf8)) {
        self.handle(connection, head: String(decoding: buffer[..<end.lowerBound], as: UTF8.self))
      } else if complete || error != nil || buffer.count > 64 * 1024 {
        // A receiver that upgrades to HTTPS sends a TLS handshake here instead
        Self.log.warning("Not an HTTP request from \(String(describing: connection.endpoint), privacy: .public)")
        connection.cancel()
      } else {
        self.receiveHead(connection, buffer: buffer)
      }
    }
  }

  private func handle(_ connection: NWConnection, head: String) {
    let lines = head.components(separatedBy: "\r\n")
    let request = lines.first?.split(separator: " ").map(String.init) ?? []
    var requestHeaders: [String: String] = [:]
    for line in lines.dropFirst() {
      guard let colon = line.firstIndex(of: ":") else { continue }
      requestHeaders[line[..<colon].trimmingCharacters(in: .whitespaces).lowercased()] =
        line[line.index(after: colon)...].trimmingCharacters(in: .whitespaces)
    }
    guard request.count >= 2 else { return connection.cancel() }
    let method = request[0]
    Self.log.info(
      "\(method, privacy: .public) \(request[1].components(separatedBy: "/").last ?? "", privacy: .public) from \(String(describing: connection.endpoint), privacy: .public)"
    )
    if method == "OPTIONS" { return reply(connection, status: 204, headers: [:], body: nil) }

    let parts = request[1].components(separatedBy: "/")
    let headers = parts.count >= 4 && parts[1] == "p" ? headersBySession[parts[2]] : nil
    guard let headers, let target = Self.decode(parts[3]) else {
      return reply(connection, status: 404, headers: ["Content-Length": "0"], body: nil)
    }
    if target.hasPrefix("file://") {
      serveFile(connection, target: target, method: method, range: requestHeaders["range"])
    } else {
      relay(connection, target: target, method: method, headers: headers, session: parts[2], range: requestHeaders["range"])
    }
  }

  private func reply(_ connection: NWConnection, status: Int, headers: [String: String], body: Data?) {
    var data = Data(Self.head(status, headers).utf8)
    if let body { data.append(body) }
    connection.send(content: data, isComplete: true, completion: .contentProcessed { _ in connection.cancel() })
  }

  private func finish(_ connection: NWConnection) {
    connection.send(content: nil, isComplete: true, completion: .contentProcessed { _ in connection.cancel() })
  }

  // MARK: - Upstream

  private func relay(
    _ connection: NWConnection, target: String, method: String, headers: [String: String], session: String, range: String?
  ) {
    guard let url = URL(string: target) else { return reply(connection, status: 404, headers: ["Content-Length": "0"], body: nil) }
    var request = URLRequest(url: url)
    request.httpMethod = method == "HEAD" ? "HEAD" : "GET"
    headers.forEach { request.setValue($1, forHTTPHeaderField: $0) }
    // Otherwise the body arrives unzipped while Content-Length still counts the zipped bytes
    request.setValue("identity", forHTTPHeaderField: "Accept-Encoding")
    if let range { request.setValue(range, forHTTPHeaderField: "Range") }
    let task = urlSession.dataTask(with: request)
    relays[task.taskIdentifier] = CastProxyRelay(connection: connection, target: target, session: session, method: method)
    connection.stateUpdateHandler = { [weak task] state in
      switch state {
      case .failed, .cancelled: task?.cancel()
      default: break
      }
    }
    task.resume()
  }

  func urlSession(
    _ session: URLSession, dataTask: URLSessionDataTask, didReceive response: URLResponse,
    completionHandler: @escaping (URLSession.ResponseDisposition) -> Void
  ) {
    guard let relay = relays[dataTask.taskIdentifier], let http = response as? HTTPURLResponse else {
      return completionHandler(.cancel)
    }
    relay.response = http
    let type = http.value(forHTTPHeaderField: "Content-Type") ?? ""
    Self.log.info("  upstream \(http.statusCode) \(type, privacy: .public) for \(http.url?.host ?? "", privacy: .public)")
    let path = relay.target.components(separatedBy: "?")[0].lowercased()
    relay.playlist = relay.method != "HEAD" && http.statusCode < 400
      && (type.localizedCaseInsensitiveContains("mpegurl") || path.hasSuffix(".m3u8"))
    completionHandler(.allow)
  }

  func urlSession(_ session: URLSession, dataTask: URLSessionDataTask, didReceive data: Data) {
    guard let relay = relays[dataTask.taskIdentifier] else { return }
    // Some CDNs send playlists as text/plain or octet-stream, so the first bytes decide too
    if !relay.headSent, !relay.playlist, relay.body.isEmpty, (relay.response?.statusCode ?? 500) < 400,
       data.starts(with: Data("#EXTM3U".utf8)) {
      relay.playlist = true
    }
    if relay.playlist { return relay.body.append(data) }
    sendHead(relay)
    relay.inFlight += data.count
    if relay.inFlight > 4 << 20 { dataTask.suspend() }
    relay.connection.send(content: data, completion: .contentProcessed { [weak dataTask] error in
      relay.inFlight -= data.count
      guard error == nil else { dataTask?.cancel(); return }
      if relay.inFlight < 1 << 20, dataTask?.state == .suspended { dataTask?.resume() }
    })
  }

  func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
    guard let relay = relays.removeValue(forKey: task.taskIdentifier) else { return }
    if let error { Self.log.warning("Upstream failed: \(error.localizedDescription, privacy: .public)") }
    if relay.playlist, error == nil, let base = relay.response?.url ?? URL(string: relay.target) {
      let body = Data(Self.rewrite(String(decoding: relay.body, as: UTF8.self), base: base, session: relay.session).utf8)
      return reply(relay.connection, status: 200,
                   headers: ["Content-Type": "application/vnd.apple.mpegurl", "Content-Length": "\(body.count)"], body: body)
    }
    if !relay.headSent {
      guard relay.response != nil else { return reply(relay.connection, status: 502, headers: ["Content-Length": "0"], body: nil) }
      sendHead(relay)
    }
    finish(relay.connection)
  }

  private func sendHead(_ relay: CastProxyRelay) {
    guard !relay.headSent, let response = relay.response else { return }
    relay.headSent = true
    var headers: [String: String] = [:]
    for name in ["Content-Type", "Content-Length", "Content-Range"] {
      if let value = response.value(forHTTPHeaderField: name) { headers[name] = value }
    }
    headers["Accept-Ranges"] = response.value(forHTTPHeaderField: "Accept-Ranges") ?? "bytes"
    relay.connection.send(content: Data(Self.head(response.statusCode, headers).utf8), completion: .contentProcessed { _ in })
  }

  // MARK: - Files

  private func serveFile(_ connection: NWConnection, target: String, method: String, range: String?) {
    guard let url = URL(string: target), let handle = try? FileHandle(forReadingFrom: url),
          let size = (try? FileManager.default.attributesOfItem(atPath: url.path)[.size] as? NSNumber)?.int64Value
    else { return reply(connection, status: 404, headers: ["Content-Length": "0"], body: nil) }
    let bytes: (start: Int64, end: Int64)
    if let range {
      guard let requested = Self.requestedBytes(range, size: size) else {
        try? handle.close()
        return reply(connection, status: 416, headers: ["Content-Range": "bytes */\(size)", "Content-Length": "0"], body: nil)
      }
      bytes = requested
    } else {
      bytes = (0, size - 1)
    }
    let (start, end) = bytes
    var headers = [
      "Content-Type": url.pathExtension.lowercased() == "mkv" ? "video/x-matroska" : "video/mp4",
      "Content-Length": "\(end - start + 1)",
      "Accept-Ranges": "bytes",
    ]
    if range != nil { headers["Content-Range"] = "bytes \(start)-\(end)/\(size)" }
    connection.send(content: Data(Self.head(range != nil ? 206 : 200, headers).utf8), completion: .contentProcessed { _ in })
    guard method != "HEAD" else {
      try? handle.close()
      return finish(connection)
    }
    try? handle.seek(toOffset: UInt64(start))
    sendChunks(connection, handle: handle, left: end - start + 1)
  }

  private func sendChunks(_ connection: NWConnection, handle: FileHandle, left: Int64) {
    guard left > 0, let chunk = try? handle.read(upToCount: Int(min(left, Int64(Self.chunk)))), !chunk.isEmpty else {
      try? handle.close()
      return finish(connection)
    }
    connection.send(content: chunk, completion: .contentProcessed { [weak self] error in
      guard error == nil else {
        try? handle.close()
        return connection.cancel()
      }
      self?.sendChunks(connection, handle: handle, left: left - Int64(chunk.count))
    })
  }

  // MARK: - Helpers

  // The bytes a Range header asks for (its first range, or a suffix like `bytes=-500`) within the file; nil when none
  // of them are in it
  private static func requestedBytes(_ range: String, size: Int64) -> (start: Int64, end: Int64)? {
    let spec = range.components(separatedBy: "=").last?.components(separatedBy: ",").first ?? ""
    let bounds = spec.components(separatedBy: "-").map { $0.trimmingCharacters(in: .whitespaces) }
    let from = Int64(bounds[0])
    let to = bounds.count > 1 ? Int64(bounds[1]) : nil
    let start: Int64
    let end: Int64
    if let from {
      start = from
      end = min(to ?? size - 1, size - 1)
    } else if let suffix = to {
      start = max(size - suffix, 0)
      end = size - 1
    } else {
      return nil
    }
    return start <= end ? (start, end) : nil
  }

  // A file-like last part, for receivers that look at the extension
  private static func path(session: String, url: String) -> String {
    let name = url.components(separatedBy: "?")[0].components(separatedBy: "/").last.flatMap { $0.isEmpty ? nil : $0 } ?? "media"
    let encoded = Data(url.utf8).base64EncodedString()
      .replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    return "/p/\(session)/\(encoded)/\(name.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? "media")"
  }

  private static func decode(_ encoded: String) -> String? {
    var base64 = encoded.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
    base64 += String(repeating: "=", count: (4 - base64.count % 4) % 4)
    return Data(base64Encoded: base64).map { String(decoding: $0, as: UTF8.self) }
  }

  private static func rewrite(_ playlist: String, base: URL, session: String) -> String {
    func proxied(_ reference: String) -> String {
      let trimmed = reference.trimmingCharacters(in: .whitespaces)
      return path(session: session, url: URL(string: trimmed, relativeTo: base)?.absoluteString ?? trimmed)
    }
    let uriAttribute = try? NSRegularExpression(pattern: "URI=\"([^\"]+)\"")
    return playlist.components(separatedBy: "\n").map { raw -> String in
      let line = raw.trimmingCharacters(in: CharacterSet(charactersIn: "\r"))
      if line.trimmingCharacters(in: .whitespaces).isEmpty { return line }
      guard line.hasPrefix("#") else { return proxied(line) }
      guard let uriAttribute else { return line }
      var result = line
      for match in uriAttribute.matches(in: line, range: NSRange(line.startIndex..., in: line)).reversed() {
        guard let whole = Range(match.range, in: line), let value = Range(match.range(at: 1), in: line) else { continue }
        result.replaceSubrange(whole, with: "URI=\"\(proxied(String(line[value])))\"")
      }
      return result
    }.joined(separator: "\n")
  }

  private static func head(_ status: Int, _ headers: [String: String]) -> String {
    let reason = [200: "OK", 204: "No Content", 206: "Partial Content", 404: "Not Found", 416: "Range Not Satisfiable", 502: "Bad Gateway"][status] ?? "Status"
    var head = "HTTP/1.1 \(status) \(reason)\r\n"
    for (name, value) in headers.merging(cors, uniquingKeysWith: { own, _ in own }) { head += "\(name): \(value)\r\n" }
    return head + "Connection: close\r\n\r\n"
  }

  // The Wi-Fi address the receiver can reach
  private static func lanAddress() -> String? {
    var addresses: UnsafeMutablePointer<ifaddrs>?
    guard getifaddrs(&addresses) == 0, let first = addresses else { return nil }
    defer { freeifaddrs(addresses) }
    var fallback: String?
    for pointer in sequence(first: first, next: { $0.pointee.ifa_next }) {
      let interface = pointer.pointee
      guard let address = interface.ifa_addr, address.pointee.sa_family == UInt8(AF_INET) else { continue }
      let name = String(cString: interface.ifa_name)
      guard name != "lo0" else { continue }
      var host = [CChar](repeating: 0, count: Int(NI_MAXHOST))
      getnameinfo(address, socklen_t(address.pointee.sa_len), &host, socklen_t(host.count), nil, 0, NI_NUMERICHOST)
      let ip = String(cString: host)
      if name == "en0" { return ip }
      if fallback == nil, ip.hasPrefix("192.168.") || ip.hasPrefix("10.") || ip.hasPrefix("172.") { fallback = ip }
    }
    return fallback
  }
}
