package com.x2004durgesh.uwumi.modules

import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.ServiceConnection
import android.net.LocalSocket
import android.net.LocalSocketAddress
import android.os.IBinder
import android.util.Log
import androidx.localbroadcastmanager.content.LocalBroadcastManager
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import org.torproject.jni.TorService

/**
 * Runs Tor in the app's process (tor-android's TorService) and routes the app's requests through it (TorProxy).
 * JS gets the status (STARTING, ON, STOPPING, OFF), each STATUS_CLIENT control event (bootstrap progress) and errors as
 * `onTorEvent`.
 */
class TorModule : Module() {
  private val context: Context
    get() = appContext.reactContext?.applicationContext ?: throw CodedException("No React context")

  private val listener: (Map<String, String>) -> Unit = { event -> sendEvent(EVENT, event) }

  override fun definition() = ModuleDefinition {
    Name("TorModule")

    Events(EVENT)

    OnStartObserving(EVENT) { TorRunner.listener = listener }

    OnStopObserving(EVENT) { stopListening() }

    // A JS reload destroys the module without telling it to stop observing
    OnDestroy { stopListening() }

    // Which requests Tor carries: every host (null), or these domains and their subdomains
    Function("route") { enabled: Boolean, hostsJson: String? ->
      val hosts = hostsJson?.let { json -> JSONArray(json).let { array -> List(array.length()) { array.getString(it) } } }
      TorProxy.route(enabled, hosts)
    }

    Function("start") { TorRunner.start(context) }

    Function("stop") { TorRunner.stop() }

    /** The events that lead to the present state, for a JS reload to catch up */
    Function("events") { TorRunner.recent }

    // Off Expo's one async-function thread, which every other module's calls would wait on
    AsyncFunction("check") Coroutine { -> withContext(Dispatchers.IO) { TorRunner.check() } }
  }

  // The next module may be listening already
  private fun stopListening() {
    if (TorRunner.listener === listener) TorRunner.listener = null
  }

  companion object {
    private const val EVENT = "onTorEvent"
  }
}

/**
 * The one Tor of the process: it outlives the module, so a JS reload keeps it running. It talks to tor over a control
 * connection of its own rather than TorService's: the service watches for the ControlSocket file and connects as it
 * appears, which can be before tor listens on it ("Connection refused", seen on an x86_64 emulator). Tor then runs on
 * with no controller, so the service can never stop it and every later start waits on its process-wide lock. This
 * connection retries until tor listens, reads progress and ports, halts tor on stop, and closing tells that tor died.
 */
object TorRunner {
  private const val TAG = "TorRunner"
  private const val STARTING = "STARTING"
  private const val ON = "ON"
  private const val STOPPING = "STOPPING"
  private const val OFF = "OFF"
  private const val CHECK_URL = "https://check.torproject.org/api/ip"
  private const val CHECK_TIMEOUT_MS = 30_000
  private const val CONNECT_WAIT_MS = 60_000L
  private const val CONNECT_RETRY_MS = 250L
  private const val STOP_WAIT_MS = 10_000L
  private const val CLIENT_EVENT = "650 STATUS_CLIENT "
  private const val PHASE_REPLY = "250-status/bootstrap-phase="
  private const val SOCKS_REPLY = "250-net/listeners/socks="

  @Volatile var listener: ((Map<String, String>) -> Unit)? = null

  /** The last status, then the last progress or error since */
  @Volatile var recent: List<Map<String, String>> = listOf(statusEvent(OFF))
    private set

  /** One run of tor, from the bind to its exit */
  private class Session(val context: Context) : ServiceConnection {
    @Volatile var stopping = false
    /** Why TorService says tor failed */
    @Volatile var error: String? = null
    /** Set once authenticated, so tor takes a HALT from it */
    @Volatile var socket: LocalSocket? = null
    val control = Thread({ follow(this) }, "TorControl").apply { isDaemon = true }

    override fun onServiceConnected(name: ComponentName?, binder: IBinder?) = Unit

    override fun onServiceDisconnected(name: ComponentName?) = Unit
  }

  // Starts and stops wait on tor, so they run in turn on a thread of their own, the only one that sets `session`
  private val commands = Executors.newSingleThreadExecutor { Thread(it, "TorCommands").apply { isDaemon = true } }
  @Volatile private var session: Session? = null
  private var receiverRegistered = false

  // The service's own errors (tor failing to start); its lost race for the control socket is handled here instead
  private val receiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      if (intent.getStringExtra(TorService.EXTRA_SERVICE_PACKAGE_NAME) != context.packageName) return
      val message = intent.getStringExtra(Intent.EXTRA_TEXT) ?: "Tor stopped"
      if (!message.contains("ControlSocket")) session?.error = message
    }
  }

  fun start(context: Context) {
    TorProxy.awaitSocksPort()
    commands.execute { if (session == null) open(context) }
  }

  fun stop() {
    TorProxy.closeSocksPort()
    commands.execute {
      val running = session
      if (running != null) {
        emit(statusEvent(STOPPING))
        running.stopping = true
        halt(running)
        // Until tor has exited, the next one would wait on TorService's lock
        running.control.join(STOP_WAIT_MS)
        release(running)
      }
      emit(statusEvent(OFF))
    }
  }

  private fun open(context: Context) {
    if (!receiverRegistered) {
      LocalBroadcastManager.getInstance(context).registerReceiver(receiver, IntentFilter(TorService.ACTION_ERROR))
      receiverRegistered = true
    }
    val next = Session(context)
    session = next
    emit(statusEvent(STARTING))
    if (context.bindService(Intent(context, TorService::class.java), next, Context.BIND_AUTO_CREATE)) {
      next.control.start()
    } else {
      fail(next, "Android didn't start Tor's service")
    }
  }

  private fun release(ended: Session) {
    session = null
    closeQuietly(ended.socket)
    try {
      ended.context.unbindService(ended)
    } catch (_: IllegalArgumentException) {
      // Never bound
    }
  }

  private fun fail(failed: Session, message: String) {
    if (session !== failed) return
    Log.w(TAG, message)
    TorProxy.closeSocksPort()
    // Tor may still run (it refused a command): don't leave one behind that nothing controls
    failed.stopping = true
    halt(failed)
    release(failed)
    emit(mapOf("type" to "error", "message" to message))
  }

  // The control thread: connects, then reads until tor closes the connection, which it does only by exiting
  private fun follow(current: Session) {
    var message = "Tor stopped"
    try {
      val socket = connect(current)
      if (socket == null) message = "Couldn't reach Tor's control socket" else read(current, socket)
    } catch (error: Exception) {
      Log.w(TAG, "Control connection failed", error)
    }
    if (!current.stopping) commands.execute { fail(current, current.error ?: message) }
  }

  // Keeps trying while stopping too: a tor that has only just started still needs its HALT
  private fun connect(current: Session): LocalSocket? {
    val path = File(current.context.getDir("TorService", Context.MODE_PRIVATE), "data/ControlSocket").absolutePath
    val deadline = System.nanoTime() + CONNECT_WAIT_MS * 1_000_000
    while (current.error == null && System.nanoTime() < deadline) {
      val socket = LocalSocket()
      try {
        socket.connect(LocalSocketAddress(path, LocalSocketAddress.Namespace.FILESYSTEM))
        return socket
      } catch (_: IOException) {
        closeQuietly(socket)
        Thread.sleep(CONNECT_RETRY_MS)
      }
    }
    return null
  }

  private fun read(current: Session, socket: LocalSocket) {
    send(socket, "AUTHENTICATE")
    current.socket = socket
    if (current.stopping) halt(current)
    send(socket, "SETEVENTS STATUS_CLIENT")
    // Progress made before this connection was up, and the port tor picked
    send(socket, "GETINFO status/bootstrap-phase net/listeners/socks")
    socket.inputStream.bufferedReader().forEachLine { line ->
      if (current.stopping) return@forEachLine
      when {
        line.startsWith(CLIENT_EVENT) -> client(line.removePrefix(CLIENT_EVENT))
        line.startsWith(PHASE_REPLY) -> client(line.removePrefix(PHASE_REPLY))
        line.startsWith(SOCKS_REPLY) -> listenerPort(line.removePrefix(SOCKS_REPLY)).let { port ->
          if (port == null) throw IOException("Tor has no SOCKS port")
          TorProxy.openSocksPort(port)
        }
        line.startsWith("5") -> throw IOException("Tor refused a command: $line")
      }
    }
  }

  // Not a reply to wait for: tor closes the connection as it exits, which ends the control thread
  private fun halt(current: Session) {
    try {
      current.socket?.let { send(it, "SIGNAL HALT") }
    } catch (_: IOException) {
      // Already gone
    }
  }

  private fun send(socket: LocalSocket, command: String) = socket.outputStream.write("$command\r\n".toByteArray())

  private fun closeQuietly(socket: LocalSocket?) {
    try {
      socket?.close()
    } catch (_: IOException) {
    }
  }

  private fun client(data: String) {
    emit(mapOf("type" to "client", "data" to data))
    if (recent.first() == statusEvent(STARTING) && (data.contains(" CIRCUIT_ESTABLISHED") || data.contains(" PROGRESS=100 "))) {
      emit(statusEvent(ON))
    }
  }

  private fun statusEvent(status: String) = mapOf("type" to "status", "status" to status)

  @Synchronized
  private fun emit(event: Map<String, String>) {
    recent = if (event["type"] == "status") listOf(event) else listOf(recent.first(), event)
    try {
      listener?.invoke(event)
    } catch (error: Exception) {
      // JS is reloading: it reads `recent` as it's back
      Log.w(TAG, "Event not delivered", error)
    }
  }

  // "\"127.0.0.1:9050\"", or several
  private fun listenerPort(value: String): Int? =
    value.substringBefore(' ').trim('"').substringAfterLast(':').toIntOrNull()?.takeIf { it > 0 }

  /** Tor Project's verdict on this connection: `{ isTor, ip }` */
  fun check(): Map<String, Any?> {
    val port = TorProxy.socksPort
    if (port <= 0) throw CodedException("Tor isn't connected")
    val request = URL(CHECK_URL).openConnection(TorProxy.socksProxy(port)) as HttpURLConnection
    request.connectTimeout = CHECK_TIMEOUT_MS
    request.readTimeout = CHECK_TIMEOUT_MS
    try {
      val body = request.inputStream.bufferedReader().use { it.readText() }
      val json = JSONObject(body)
      return mapOf("isTor" to json.getBoolean("IsTor"), "ip" to json.getString("IP"))
    } catch (error: Exception) {
      Log.w(TAG, "Check failed", error)
      throw error
    } finally {
      request.disconnect()
    }
  }
}
