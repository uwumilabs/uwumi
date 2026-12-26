const fs = require('fs');
const path = require('path');
const {
  IOSConfig,
  withDangerousMod,
  withMainActivity,
  withMainApplication,
  withProjectBuildGradle,
  withXcodeProject,
} = require('@expo/config-plugins');
const { mergeContents } = require('@expo/config-plugins/build/utils/generateCode');

// The launch animation plays natively from the first frame (src/modules/launch-animation) instead of once the JS
// bundle has loaded. This bundles the Lottie file with each app, parses it as Android's process starts
// (MainApplication) and shows the animation as MainActivity and the iOS scene start. The Lottie libraries come with
// lottie-react-native, which the app no longer imports from JS.
const ANIMATION = 'assets/animations/uwumi-splash.json';
const FILE = path.basename(ANIMATION);
const TAG = 'uwumi-launch-animation';

// lottie-react-native's own version, so the app and the library link one Lottie
const lottieAndroidVersion = () => {
  const gradle = fs.readFileSync(
    path.join(path.dirname(require.resolve('lottie-react-native/package.json')), 'android/build.gradle'),
    'utf8',
  );
  const version = gradle.match(/com\.airbnb\.android:lottie:([\d.]+)/)?.[1];
  if (!version) throw new Error("withLaunchAnimation: couldn't read lottie-react-native's Lottie version");
  return version;
};

// Kotlin inline modules compile in the expo project, which the app's dependencies don't reach, so a library one needs
// goes in there. `library` is read as the Gradle file is written, not whenever the config loads (expo start, OTA exports)
const withExpoProjectLibrary = (config, tag, library) =>
  withProjectBuildGradle(config, (config) => {
    config.modResults.contents = mergeContents({
      tag,
      src: config.modResults.contents,
      newSrc: [
        "project(':expo') {",
        "  pluginManager.withPlugin('com.android.library') {",
        `    dependencies { implementation("${library()}") }`,
        '  }',
        '}',
      ].join('\n'),
      anchor: /^apply plugin: "com\.facebook\.react\.rootproject"$/m,
      offset: 1,
      comment: '//',
    }).contents;
    return config;
  });

const withAndroid = (config) => {
  config = withExpoProjectLibrary(config, TAG, () => `com.airbnb.android:lottie:${lottieAndroidVersion()}`);

  config = withMainApplication(config, (config) => {
    config.modResults.contents = mergeContents({
      tag: TAG,
      src: config.modResults.contents,
      newSrc: `    ${config.android.package}.modules.LaunchAnimation.preload(this)`,
      anchor: /^\s*super\.onCreate\(\)$/m,
      offset: 1,
      comment: '//',
    }).contents;
    return config;
  });

  // Its own method, so it can't interleave with the blocks other plugins add to onCreate; onPostCreate still runs
  // before the first frame
  config = withMainActivity(config, (config) => {
    config.modResults.contents = mergeContents({
      tag: TAG,
      src: config.modResults.contents,
      newSrc: [
        '  override fun onPostCreate(savedInstanceState: android.os.Bundle?) {',
        '    super.onPostCreate(savedInstanceState)',
        `    ${config.android.package}.modules.LaunchAnimation.show(this)`,
        "    // The animation covers the window now, so the system splash, which holds the first frame back until it's",
        "    // hidden, can go at once (expo-splash-screen's plugin imports SplashScreenManager)",
        '    SplashScreenManager.hide()',
        '  }',
      ].join('\n'),
      anchor: /^class MainActivity : ReactActivity\(\) \{$/m,
      offset: 1,
      comment: '//',
    }).contents;
    return config;
  });

  return withDangerousMod(config, [
    'android',
    (config) => {
      const assets = path.join(config.modRequest.platformProjectRoot, 'app/src/main/assets');
      fs.mkdirSync(assets, { recursive: true });
      fs.copyFileSync(path.join(config.modRequest.projectRoot, ANIMATION), path.join(assets, FILE));
      return config;
    },
  ]);
};

const withIos = (config) => {
  config = withXcodeProject(config, (config) => {
    const projectName = IOSConfig.XcodeUtils.getProjectName(config.modRequest.projectRoot);
    fs.copyFileSync(
      path.join(config.modRequest.projectRoot, ANIMATION),
      path.join(config.modRequest.platformProjectRoot, projectName, FILE),
    );
    config.modResults = IOSConfig.XcodeUtils.addResourceFileToGroup({
      filepath: path.join(projectName, FILE),
      groupName: projectName,
      project: config.modResults,
      isBuildFile: true,
    });
    return config;
  });

  // The scene creates the window (ExpoAppSceneDelegate); Expo has no mod for SceneDelegate.swift
  return withDangerousMod(config, [
    'ios',
    (config) => {
      const projectName = IOSConfig.XcodeUtils.getProjectName(config.modRequest.projectRoot);
      const file = path.join(config.modRequest.platformProjectRoot, projectName, 'SceneDelegate.swift');
      let contents = fs.readFileSync(file, 'utf8');
      contents = mergeContents({
        tag: `${TAG}-import`,
        src: contents,
        newSrc: 'import UIKit',
        anchor: /^internal import Expo$/m,
        offset: 1,
        comment: '//',
      }).contents;
      contents = mergeContents({
        tag: TAG,
        src: contents,
        newSrc: [
          '  override func scene(',
          '    _ scene: UIScene,',
          '    willConnectTo session: UISceneSession,',
          '    options connectionOptions: UIScene.ConnectionOptions',
          '  ) {',
          '    super.scene(scene, willConnectTo: session, options: connectionOptions)',
          '    if let window {',
          '      LaunchAnimation.show(in: window)',
          '    }',
          '  }',
        ].join('\n'),
        anchor: /^class SceneDelegate: ExpoAppSceneDelegate \{$/m,
        offset: 1,
        comment: '//',
      }).contents;
      fs.writeFileSync(file, contents);
      return config;
    },
  ]);
};

module.exports = (config) => withIos(withAndroid(config));
module.exports.withExpoProjectLibrary = withExpoProjectLibrary;
