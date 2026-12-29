const { withAppBuildGradle, withMainApplication, withProjectBuildGradle } = require('@expo/config-plugins');
const { mergeContents } = require('@expo/config-plugins/build/utils/generateCode');

// Settings → Network's Tor (src/modules/tor). tor-android runs Tor in the app's process; TorProxy routes requests to
// it as the process's default ProxySelector, which has to be in place before any OkHttp client is built. Android
// only: iOS has no Tor yet, and JS hides the setting where TorModule is missing.
const TOR_ANDROID = 'info.guardianproject:tor-android:0.4.9.18.1';
const TAG = 'uwumi-tor';
// tor-android's AAR asks apps to compile against Android 37.2 (checkDebugAarMetadata fails on 37.0). Expo's root
// plugin keeps compileSdkVersion an Int, so the minor level is set on the app module with AGP's own DSL.
const COMPILE_MINOR_SDK = 2;
const APP_COMPILE_SDK = /^(\s*)compileSdk rootProject\.ext\.compileSdkVersion$/m;

// Kotlin inline modules compile in the expo project, which the app's dependencies don't reach
const torGradle = (contents) =>
  mergeContents({
    tag: TAG,
    src: contents,
    newSrc: [
      "project(':expo') {",
      "  pluginManager.withPlugin('com.android.library') {",
      `    dependencies { implementation("${TOR_ANDROID}") }`,
      // A release build checks the library's AAR metadata too (checkReleaseAarMetadata), so expo needs the minor level
      '    androidComponents.finalizeDsl { ext ->',
      `      def major = ext.compileSdk`,
      `      ext.compileSdk { version = release(major) { minorApiLevel = ${COMPILE_MINOR_SDK} } }`,
      '    }',
      '  }',
      '}',
    ].join('\n'),
    anchor: /^apply plugin: "com\.facebook\.react\.rootproject"$/m,
    offset: 1,
    comment: '//',
  }).contents;

const torMainApplication = (contents, androidPackage) =>
  mergeContents({
    tag: TAG,
    src: contents,
    newSrc: `    ${androidPackage}.modules.TorProxy.install()`,
    anchor: /^\s*super\.onCreate\(\)$/m,
    offset: 1,
    comment: '//',
  }).contents;

const torAppGradle = (contents) => {
  if (contents.includes('minorApiLevel')) return contents;
  if (!APP_COMPILE_SDK.test(contents)) throw new Error('withTor: no compileSdk line to change in app/build.gradle');
  return contents.replace(
    APP_COMPILE_SDK,
    (_, indent) =>
      `${indent}compileSdk { version = release(rootProject.ext.compileSdkVersion) { minorApiLevel = ${COMPILE_MINOR_SDK} } }`,
  );
};

const withTor = (config) => {
  config = withAppBuildGradle(config, (config) => {
    config.modResults.contents = torAppGradle(config.modResults.contents);
    return config;
  });
  config = withProjectBuildGradle(config, (config) => {
    config.modResults.contents = torGradle(config.modResults.contents);
    return config;
  });
  return withMainApplication(config, (config) => {
    config.modResults.contents = torMainApplication(config.modResults.contents, config.android.package);
    return config;
  });
};

module.exports = withTor;
module.exports.torGradle = torGradle;
module.exports.torAppGradle = torAppGradle;
module.exports.torMainApplication = torMainApplication;
