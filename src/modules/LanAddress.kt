package com.x2004durgesh.uwumi.modules

import java.net.Inet4Address
import java.net.NetworkInterface

/** This device's address on the local network (Wi-Fi first, then Ethernet), for servers other devices connect to */
internal fun lanAddress(): String =
  NetworkInterface.getNetworkInterfaces().asSequence()
    .filter { it.isUp && !it.isLoopback }
    .sortedByDescending { it.name.startsWith("wlan") }
    .flatMap { it.inetAddresses.asSequence() }
    .firstOrNull { it is Inet4Address && it.isSiteLocalAddress }
    ?.hostAddress ?: "127.0.0.1"
