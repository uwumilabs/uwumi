const { withAndroidManifest } = require('@expo/config-plugins');
const { withExpoProjectLibrary } = require('./withLaunchAnimation');

// Android TV's Watch Next row (src/modules/watch-next): AndroidX's TV provider library, and the TV provider made
// visible to the app (package visibility hides other apps' providers)
const AUTHORITY = 'android.media.tv';

const withProviderQuery = (config) =>
  withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;
    const queries = (manifest.queries ??= [{}])[0];
    const providers = (queries.provider ??= []);
    if (!providers.some((provider) => provider.$?.['android:authorities'] === AUTHORITY)) {
      providers.push({ $: { 'android:authorities': AUTHORITY } });
    }
    return config;
  });

module.exports = (config) =>
  withProviderQuery(withExpoProjectLibrary(config, 'uwumi-watch-next', () => 'androidx.tvprovider:tvprovider:1.0.0'));
