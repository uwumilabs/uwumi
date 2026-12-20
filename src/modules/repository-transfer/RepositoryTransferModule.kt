package com.x2004durgesh.uwumi.modules

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** A phone sending its repositories to a TV on the same network: the TV listens, the phone sends */
class RepositoryTransferModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("RepositoryTransferModule")

    Events("onReceive")

    OnCreate {
      RepositoryTransferServer.onReceive = { body, nextCode ->
        sendEvent("onReceive", mapOf("body" to body, "code" to nextCode))
      }
    }

    OnDestroy {
      RepositoryTransferServer.stop()
      RepositoryTransferServer.onReceive = null
    }

    // Async: binding a socket, listing network interfaces and sending shouldn't hold the JS thread
    AsyncFunction("start") { RepositoryTransferServer.start() }

    Function("stop") { RepositoryTransferServer.stop() }

    AsyncFunction("send") { host: String, port: Int, path: String, body: String ->
      RepositoryTransferClient.send(host, port, path, body)
    }
  }
}
