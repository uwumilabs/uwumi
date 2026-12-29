const { withMainApplication } = require('@expo/config-plugins');
const { mergeContents } = require('@expo/config-plugins/build/utils/generateCode');

// Settings → Network's encrypted DNS. On Android, react-native-nitro-dns resolves through OkHttp's Dns hook, which
// only clients built from React Native's OkHttpClientProvider get: React Native's fetch, expo-image and
// react-native-video all build theirs from it, so the factory goes in as the process starts, before any of them.
// The same clients share Tor's connection pool and guard (src/modules/tor/TorProxy.kt), so turning Tor on can drop
// the connections made without it. iOS needs nothing: the library adds its URLProtocol to React Native's requests.
const TAG = 'uwumi-nitro-dns';

const nitroDnsMainApplication = (contents, androidPackage) =>
  mergeContents({
    tag: TAG,
    src: contents,
    newSrc: [
      '    com.facebook.react.modules.network.OkHttpClientProvider.setOkHttpClientFactory {',
      '      com.nitrodns.NitroOkHttpClientFactory().createNewNetworkModuleClient().newBuilder()',
      `        .connectionPool(${androidPackage}.modules.TorProxy.connectionPool)`,
      `        .addNetworkInterceptor(${androidPackage}.modules.TorProxy.guard)`,
      '        .build()',
      '    }',
    ].join('\n'),
    anchor: /^\s*super\.onCreate\(\)$/m,
    offset: 1,
    comment: '//',
  }).contents;

const withNitroDns = (config) =>
  withMainApplication(config, (config) => {
    config.modResults.contents = nitroDnsMainApplication(config.modResults.contents, config.android.package);
    return config;
  });

module.exports = withNitroDns;
module.exports.nitroDnsMainApplication = nitroDnsMainApplication;
