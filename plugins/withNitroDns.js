const { withMainApplication } = require('@expo/config-plugins');
const { mergeContents } = require('@expo/config-plugins/build/utils/generateCode');

// Settings → Network's encrypted DNS. On Android, react-native-nitro-dns resolves through OkHttp's Dns hook, which
// only clients built from React Native's OkHttpClientProvider get: React Native's fetch, expo-image and
// react-native-video all build theirs from it, so the factory goes in as the process starts, before any of them.
// iOS needs nothing: the library adds its URLProtocol to React Native's requests itself.
const TAG = 'uwumi-nitro-dns';

const withNitroDns = (config) =>
  withMainApplication(config, (config) => {
    config.modResults.contents = mergeContents({
      tag: TAG,
      src: config.modResults.contents,
      newSrc:
        '    com.facebook.react.modules.network.OkHttpClientProvider.setOkHttpClientFactory(com.nitrodns.NitroOkHttpClientFactory())',
      anchor: /^\s*super\.onCreate\(\)$/m,
      offset: 1,
      comment: '//',
    }).contents;
    return config;
  });

module.exports = withNitroDns;
