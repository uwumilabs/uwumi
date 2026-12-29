package com.x2004durgesh.uwumi.modules

import java.io.IOException
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.Proxy
import java.net.ProxySelector
import java.net.SocketAddress
import java.net.URI
import java.util.concurrent.TimeUnit
import java.util.concurrent.locks.ReentrantLock
import kotlin.concurrent.withLock
import okhttp3.ConnectionPool
import okhttp3.Interceptor

/**
 * Sends the app's requests through Tor's SOCKS port while Tor is on. It is the process's default ProxySelector
 * (MainApplication installs it as the process starts, plugins/withTor.js), which every OkHttp client reads as it's
 * built and HttpURLConnection reads per request, so React Native's fetch, expo-image and the player all follow it.
 * SOCKS hands the host name to Tor, so lookups go through Tor too. Fails closed: while Tor starts, a request it should
 * carry waits for its port; if Tor has none (it failed), the request goes to a closed port rather than out without it.
 */
object TorProxy : ProxySelector() {
  @Volatile private var enabled = false
  /** Domains Tor carries, with their subdomains; null for every host */
  @Volatile private var hosts: List<String>? = null
  @Volatile var socksPort = 0
    private set
  /** Tor is starting, so its port is on the way */
  @Volatile private var starting = false
  private val lock = ReentrantLock()
  private val changed = lock.newCondition()
  private var fallback: ProxySelector? = null

  /** Shared by the clients React Native's factory builds, so a change can drop connections made the other way */
  val connectionPool = ConnectionPool()

  /**
   * A network interceptor for those clients: refuses a request Tor should carry on a connection that doesn't use it, and
   * closes that connection (a busy one outlives evictAll), so the next try opens one through Tor
   */
  val guard = Interceptor { chain ->
    val connection = chain.connection()
    if (carries(chain.request().url.host) && connection?.route()?.proxy?.type() != Proxy.Type.SOCKS) {
      try {
        connection?.socket()?.close()
      } catch (_: IOException) {
      }
      throw IOException("Not sent through Tor: the connection was opened before Tor was turned on")
    }
    chain.proceed(chain.request())
  }

  fun install() {
    if (ProxySelector.getDefault() === this) return
    fallback = ProxySelector.getDefault()
    ProxySelector.setDefault(this)
  }

  fun route(enabled: Boolean, hosts: List<String>?) {
    // Hosts first: turning on must never pass through a moment with the old, narrower list
    this.hosts = hosts?.map { it.lowercase() }
    this.enabled = enabled
    settle()
  }

  /** Tor is starting: requests wait for its port */
  fun awaitSocksPort() {
    if (socksPort == 0) starting = true
  }

  fun openSocksPort(port: Int) {
    socksPort = port
    starting = false
    settle()
  }

  /** Tor stopped or failed: requests it should carry fail at once */
  fun closeSocksPort() {
    socksPort = 0
    starting = false
    settle()
  }

  private fun settle() {
    lock.withLock { changed.signalAll() }
    connectionPool.evictAll()
  }

  private fun awaitPort(host: String?) {
    if (!starting) return
    lock.withLock {
      var left = TimeUnit.MILLISECONDS.toNanos(PORT_WAIT_MS)
      try {
        while (starting && left > 0 && carries(host)) left = changed.awaitNanos(left)
      } catch (_: InterruptedException) {
        // The caller gave up: it gets the closed port
        Thread.currentThread().interrupt()
      }
    }
  }

  fun carries(host: String?): Boolean {
    if (!enabled || host.isNullOrEmpty() || isLocal(host)) return false
    val name = host.lowercase().trimEnd('.')
    return hosts?.any { name == it || name.endsWith(".$it") } ?: true
  }

  override fun select(uri: URI?): List<Proxy> {
    if (uri != null && carries(uri.host)) awaitPort(uri.host)
    if (uri == null || !carries(uri.host)) return fallback?.select(uri) ?: listOf(Proxy.NO_PROXY)
    return listOf(socksProxy(socksPort))
  }

  /**
   * Tor's SOCKS port, by its IPv4 literal: Java's SOCKS client connects to the proxy by its host string, and
   * getLoopbackAddress()'s is "localhost", which can resolve to ::1, where tor doesn't listen.
   */
  fun socksProxy(port: Int) = Proxy(Proxy.Type.SOCKS, InetSocketAddress(LOOPBACK, port))

  private const val LOOPBACK = "127.0.0.1"
  private const val PORT_WAIT_MS = 30_000L

  override fun connectFailed(uri: URI?, address: SocketAddress?, error: IOException?) {
    fallback?.connectFailed(uri, address, error)
  }

  private val IPV4 = Regex("""^\d{1,3}(\.\d{1,3}){3}$""")

  // Metro, the Cast proxy and other devices on the network stay direct; only IP literals are parsed, so no lookup
  private fun isLocal(host: String): Boolean {
    val name = host.lowercase().removePrefix("[").removeSuffix("]")
    if (name == "localhost" || name.endsWith(".local")) return true
    if (!IPV4.matches(name) && !name.contains(':')) return false
    return try {
      val address = InetAddress.getByName(name)
      address.isLoopbackAddress || address.isSiteLocalAddress || address.isLinkLocalAddress || address.isAnyLocalAddress
    } catch (_: Exception) {
      false
    }
  }
}
