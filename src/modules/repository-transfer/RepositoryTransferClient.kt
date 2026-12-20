package com.x2004durgesh.uwumi.modules

import java.io.BufferedInputStream
import java.io.IOException
import java.net.InetSocketAddress
import java.net.Socket

/**
 * The phone's side of sending its repositories to a TV (RepositoryTransferModule). A plain socket: Android's cleartext
 * rule (release builds refuse http in HttpURLConnection and OkHttp) doesn't cover one, and the TV is on the local network.
 */
internal object RepositoryTransferClient {
  private const val TIMEOUT_MS = 5_000

  /** Posts `body` to `path` on the TV at `host`:`port` and returns its status code */
  fun send(host: String, port: Int, path: String, body: String): Int {
    Socket().use { connection ->
      connection.connect(InetSocketAddress(host, port), TIMEOUT_MS)
      connection.soTimeout = TIMEOUT_MS
      val bytes = body.toByteArray()
      val head = "POST $path HTTP/1.0\r\nHost: $host:$port\r\nContent-Type: application/json\r\n" +
        "Content-Length: ${bytes.size}\r\n\r\n"
      val out = connection.getOutputStream()
      out.write(head.toByteArray())
      out.write(bytes)
      out.flush()
      val status = readHttpLine(BufferedInputStream(connection.getInputStream()))
        ?.split(' ')?.getOrNull(1)?.toIntOrNull()
      return status ?: throw IOException("The TV didn't answer")
    }
  }
}
