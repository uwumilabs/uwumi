const {
  withDangerousMod,
  withAppBuildGradle,
  withGradleProperties,
  withProjectBuildGradle,
} = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

// Expo prebuild only generates android/app/src/main and a stock build.gradle.
// This plugin re-applies the app's Android debug customizations on every prebuild:
//   1. the whole debug source set (label "uwumi debug", debug icons, cleartext/network config)
//   2. the debug buildType tweaks in app/build.gradle (versionNameSuffix, optional applicationIdSuffix)
//   3. release signing with the upload key when building for Google Play

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

function withDebugSourceSet(config) {
  return withDangerousMod(config, [
    'android',
    (config) => {
      const src = path.join(config.modRequest.projectRoot, 'plugins', 'android-debug');
      const dest = path.join(config.modRequest.platformProjectRoot, 'app', 'src', 'debug');
      copyRecursive(src, dest);
      return config;
    },
  ]);
}

const DEBUG_BUILD_TYPE_EXTRAS = `
            versionNameSuffix "-debug"
            // Only add .debug suffix when -PdebugSuffix is passed (for real devices)
            if (project.hasProperty('debugSuffix')) {
                applicationIdSuffix ".debug"
            }`;

// Built as an array so Groovy's ${...} interpolations aren't parsed by JS.
// ARM only: no x86 phones/TVs to ship to, and Apple Silicon emulators are arm64
const ABIS = ['armeabi-v7a', 'arm64-v8a'];
const SPLITS_AND_NAMING = [
  '',
  '    splits {',
  '        abi {',
  '            enable true',
  '            reset()',
  `            include ${ABIS.map((abi) => `'${abi}'`).join(', ')}`,
  '            universalApk false',
  '        }',
  '    }',
  '    applicationVariants.all { variant ->',
  '        variant.outputs.all { output ->',
  '            if (variant.buildType.name == "release") {',
  '                def abiName = output.getFilter(com.android.build.OutputFile.ABI)',
  '                outputFileName = "uwumi-${abiName}-v${variant.versionName}.apk"',
  '            }',
  '        }',
  '    }',
].join('\n');

// Play builds (scripts/build-android.sh --play) sign the bundle with the upload key; Play signs the APKs it serves with
// uwumi's own key. Without the variable, release stays on the debug key, which the APK build re-signs afterwards.
const UPLOAD_SIGNING_CONFIG = [
  '',
  '        upload {',
  "            if (System.getenv('UWUMI_UPLOAD_KEYSTORE_PATH')) {",
  "                storeFile file(System.getenv('UWUMI_UPLOAD_KEYSTORE_PATH'))",
  "                storePassword System.getenv('UWUMI_UPLOAD_KEYSTORE_PASSWORD')",
  "                keyAlias System.getenv('UWUMI_UPLOAD_KEY_ALIAS') ?: 'upload'",
  "                keyPassword System.getenv('UWUMI_UPLOAD_KEYSTORE_PASSWORD')",
  '            }',
  '        }',
].join('\n');
const RELEASE_SIGNING = [
  "signingConfig System.getenv('UWUMI_UPLOAD_KEYSTORE_PATH') ? signingConfigs.upload : signingConfigs.debug",
  "            // Symbol tables for Play Console's native crash reports",
  "            ndk { debugSymbolLevel 'SYMBOL_TABLE' }",
].join('\n');

function withBuildGradleCustomizations(config) {
  return withAppBuildGradle(config, (config) => {
    let contents = config.modResults.contents;

    // Anchor on the buildTypes.debug block; the
    // signingConfigs.debug block is followed by storeFile, so this is unique.
    if (!contents.includes('versionNameSuffix "-debug"')) {
      const anchor = /(debug\s*\{\s*signingConfig\s+signingConfigs\.debug)/;
      if (anchor.test(contents)) {
        contents = contents.replace(anchor, `$1${DEBUG_BUILD_TYPE_EXTRAS}`);
      } else {
        console.warn(
          '[withAndroidDebugVariant] debug buildType anchor not found in app/build.gradle — ' +
            'versionNameSuffix/applicationIdSuffix NOT applied.',
        );
      }
    }

    // Anchor on the namespace line (unique, always
    // present in the android {} block). Order inside android {} does not matter.
    if (!contents.includes('applicationVariants.all')) {
      const anchor = /(namespace\s+['"][^'"]+['"])/;
      if (anchor.test(contents)) {
        contents = contents.replace(anchor, `$1\n${SPLITS_AND_NAMING}`);
      } else {
        console.warn(
          '[withAndroidDebugVariant] namespace anchor not found in app/build.gradle — ' +
            'ABI splits / APK naming NOT applied.',
        );
      }
    }

    if (!contents.includes('UWUMI_UPLOAD_KEYSTORE_PATH')) {
      const configs = /(signingConfigs\s*\{)/;
      const release = /(release\s*\{[^}]*?)signingConfig\s+signingConfigs\.debug/;
      if (configs.test(contents) && release.test(contents)) {
        contents = contents.replace(configs, `$1${UPLOAD_SIGNING_CONFIG}`).replace(release, `$1${RELEASE_SIGNING}`);
      } else {
        console.warn(
          '[withAndroidDebugVariant] signingConfigs or release anchor not found in app/build.gradle — ' +
            'upload-key signing NOT applied.',
        );
      }
    }

    config.modResults.contents = contents;
    return config;
  });
}

// compile native code only for the shipped ABIs (the template builds all four)
function withArmArchitectures(config) {
  return withGradleProperties(config, (config) => {
    const value = ABIS.join(',');
    const prop = config.modResults.find((item) => item.type === 'property' && item.key === 'reactNativeArchitectures');
    if (prop) prop.value = value;
    else config.modResults.push({ type: 'property', key: 'reactNativeArchitectures', value });
    return config;
  });
}

// The FFmpeg @aar is a transitive dep of :app, so :app must see this repo — the
// repo declared in the module's own build.gradle is not used for :app resolution.
const FFMPEG_IVY_REPO = [
  '    // FFmpeg AARs from the react-native-ffmpeg-kit fork\x27s GitHub Releases.',
  '    // Must be visible to :app so it can resolve the transitive @aar.',
  '    ivy {',
  '      url "https://github.com/2004durgesh/ffmpeg-kit/releases/download"',
  '      patternLayout {',
  '        artifact "[revision]/[artifact].[ext]"',
  '      }',
  '      metadataSources { artifact() }',
  '      content { includeGroup "com.arthenica.ffmpegkit" }',
  '    }',
].join('\n');

function withRootBuildGradleRepo(config) {
  return withProjectBuildGradle(config, (config) => {
    let contents = config.modResults.contents;

    if (contents.includes('2004durgesh/ffmpeg-kit/releases/download')) {
      return config;
    }

    const anchor = /(allprojects\s*\{\s*repositories\s*\{)/;
    if (anchor.test(contents)) {
      config.modResults.contents = contents.replace(anchor, `$1\n${FFMPEG_IVY_REPO}`);
    } else {
      console.warn(
        '[withAndroidDebugVariant] allprojects.repositories anchor not found in root build.gradle — ' +
          'the ffmpeg-kit ivy repo was NOT added; the FFmpeg @aar will fail to resolve.',
      );
    }
    return config;
  });
}

module.exports = function withAndroidDebugVariant(config) {
  config = withDebugSourceSet(config);
  config = withBuildGradleCustomizations(config);
  config = withArmArchitectures(config);
  config = withRootBuildGradleRepo(config);
  return config;
};
