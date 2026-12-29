package com.x2004durgesh.uwumi


    import android.app.Application
    import com.margelo.nitro.nitroota.core.getStoredBundlePath
import android.content.res.Configuration

import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.ReactPackage
import com.facebook.react.ReactHost
import com.facebook.react.common.ReleaseLevel
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint

import expo.modules.ApplicationLifecycleDispatcher
import expo.modules.ExpoReactHostFactory

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    ExpoReactHostFactory.getDefaultReactHost(
      context = applicationContext,
            jsBundleFilePath = getStoredBundlePath(applicationContext),
      packageList =
        PackageList(this).packages.apply {
          // Packages that cannot be autolinked yet can be added manually here, for example:
          // add(MyReactNativePackage())
        }
    )
  }

  override fun onCreate() {
    super.onCreate()
// @generated begin uwumi-tor - expo prebuild (DO NOT MODIFY) sync-8827beffc5d9532a331143c49d2fbc7229da16ea
    com.x2004durgesh.uwumi.modules.TorProxy.install()
// @generated end uwumi-tor
// @generated begin uwumi-nitro-dns - expo prebuild (DO NOT MODIFY) sync-deff6f8dd247a57b8bde6a654f39cda4f4391d04
    com.facebook.react.modules.network.OkHttpClientProvider.setOkHttpClientFactory {
      com.nitrodns.NitroOkHttpClientFactory().createNewNetworkModuleClient().newBuilder()
        .connectionPool(com.x2004durgesh.uwumi.modules.TorProxy.connectionPool)
        .addNetworkInterceptor(com.x2004durgesh.uwumi.modules.TorProxy.guard)
        .build()
    }
// @generated end uwumi-nitro-dns
// @generated begin uwumi-launch-animation - expo prebuild (DO NOT MODIFY) sync-275f3b1bda391d1853476a10cfbfd4f69c8941f4
    com.x2004durgesh.uwumi.modules.LaunchAnimation.preload(this)
// @generated end uwumi-launch-animation
    DefaultNewArchitectureEntryPoint.releaseLevel = try {
      ReleaseLevel.valueOf(BuildConfig.REACT_NATIVE_RELEASE_LEVEL.uppercase())
    } catch (e: IllegalArgumentException) {
      ReleaseLevel.STABLE
    }
    loadReactNative(this)
    ApplicationLifecycleDispatcher.onApplicationCreate(this)
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    ApplicationLifecycleDispatcher.onConfigurationChanged(this, newConfig)
  }
}
