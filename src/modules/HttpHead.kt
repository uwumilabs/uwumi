package com.x2004durgesh.uwumi.modules

import java.io.IOException
import java.io.InputStream

// Far more than a real client sends: past these, a device on the network is filling the app's memory
private const val MAX_LINE = 8 * 1024
private const val MAX_HEADERS = 64

/** One line of an HTTP head, without its line break; null at the end of the stream */
internal fun readHttpLine(input: InputStream): String? {
  val line = StringBuilder()
  while (true) {
    val byte = input.read()
    if (byte < 0) return if (line.isEmpty()) null else line.toString()
    if (byte == '\n'.code) return line.toString().trimEnd('\r')
    if (line.length >= MAX_LINE) throw IOException("An HTTP line over $MAX_LINE bytes")
    line.append(byte.toChar())
  }
}

/** The header lines of an HTTP head, up to the blank line that ends it, so a body read next starts where it should */
internal fun readHttpHeaders(input: InputStream): List<String> {
  val headers = mutableListOf<String>()
  while (true) {
    val line = readHttpLine(input)
    if (line.isNullOrEmpty()) return headers
    if (headers.size >= MAX_HEADERS) throw IOException("More than $MAX_HEADERS HTTP headers")
    headers += line
  }
}
