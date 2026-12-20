package com.x2004durgesh.uwumi.modules

import android.util.Base64
import android.util.Log
import java.io.BufferedInputStream
import java.io.InputStream
import java.io.OutputStream
import java.net.InetAddress
import java.net.ServerSocket
import java.net.Socket
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicReference
import kotlin.concurrent.thread

/**
 * The TV's side of a phone sending its repositories (RepositoryTransferModule): listens on the local network for
 * `POST /send/<code>`, the code being the one its QR code shows. Each code takes one send: the next needs the code shown
 * after it, so one seen on the network (the request is plain HTTP) is already spent.
 */
internal object RepositoryTransferServer {
  private const val TAG = "RepositoryTransfer"
  private const val MAX_BODY = 64 * 1024
  private const val TIMEOUT_MS = 5_000

  // A phone sends one request: two at once is plenty, and a device flooding the port can't add threads
  private val handlers = Executors.newFixedThreadPool(2)
  private val random = SecureRandom()
  private var socket: ServerSocket? = null
  private val code = AtomicReference<String?>(null)

  /** Gets each accepted body and the code that replaces the one it came with */
  @Volatile var onReceive: ((body: String, nextCode: String) -> Unit)? = null

  /** Starts listening, or keeps listening with a fresh code; returns the address and the code for the QR code */
  @Synchronized
  fun start(): Map<String, String> {
    val server = socket ?: ServerSocket(0, 8, InetAddress.getByName("0.0.0.0")).also { created ->
      socket = created
      thread(name = TAG, isDaemon = true) { accept(created) }
    }
    val fresh = newCode()
    code.set(fresh)
    return mapOf("address" to "${lanAddress()}:${server.localPort}", "code" to fresh)
  }

  @Synchronized
  fun stop() {
    socket?.close()
    socket = null
    code.set(null)
  }

  private fun newCode(): String = Base64.encodeToString(
    ByteArray(16).also(random::nextBytes),
    Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING,
  )

  private fun accept(server: ServerSocket) {
    while (!server.isClosed) {
      val client = runCatching { server.accept() }.getOrNull() ?: break
      handlers.execute { runCatching { handle(client) }.onFailure { Log.w(TAG, "Request failed", it) } }
    }
  }

  private fun handle(client: Socket) = client.use { connection ->
    connection.soTimeout = TIMEOUT_MS
    val input = BufferedInputStream(connection.getInputStream())
    val out = connection.getOutputStream()
    val request = readHttpLine(input)?.split(' ') ?: return
    val headers = readHttpHeaders(input)
    val path = request.getOrNull(1).orEmpty()
    if (request.getOrNull(0) != "POST" || !path.startsWith("/send/")) return answer(out, 404)

    val current = code.get()
    val given = path.removePrefix("/send/").toByteArray()
    if (current == null || !MessageDigest.isEqual(given, current.toByteArray())) return answer(out, 403)

    val length = headers.firstOrNull { it.startsWith("content-length:", ignoreCase = true) }
      ?.substringAfter(':')?.trim()?.toIntOrNull()
    if (length == null || length < 0 || length > MAX_BODY) return answer(out, 413)
    val body = readBody(input, length) ?: return answer(out, 400)

    // Spent: another request racing in with the same code loses here
    val next = newCode()
    if (!code.compareAndSet(current, next)) return answer(out, 403)
    onReceive?.invoke(String(body), next)
    answer(out, 200)
  }

  private fun readBody(input: InputStream, length: Int): ByteArray? {
    val body = ByteArray(length)
    var read = 0
    while (read < length) {
      val count = input.read(body, read, length - read)
      if (count < 0) return null
      read += count
    }
    return body
  }

  private fun answer(out: OutputStream, status: Int) {
    val reason = if (status == 200) "OK" else "Error"
    out.write("HTTP/1.0 $status $reason\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".toByteArray())
    out.flush()
  }
}
