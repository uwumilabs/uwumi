package com.x2004durgesh.uwumi.modules

import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Lets the launch animation (LaunchAnimation) leave once the app is ready */
class LaunchAnimationModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LaunchAnimationModule")

    AsyncFunction("finish") { LaunchAnimation.finish() }.runOnQueue(Queues.MAIN)
  }
}
