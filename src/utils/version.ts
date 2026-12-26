import * as Application from 'expo-application';
// eslint-disable-next-line no-restricted-imports -- package.json is outside src, where `@/` can't reach
import pkg from '../../package.json';

/** The installed binary's version; package.json's can differ once an OTA bundle is running */
export const APP_VERSION = Application.nativeApplicationVersion ?? pkg.version;

// Android debug builds append this to the version name (build.gradle's versionNameSuffix); it isn't a release tag
const BUILD_SUFFIX = /-debug$/;

/** A version's numbers and its pre-release tag (`rc.3`), without Android debug builds' suffix */
export const versionParts = (version: string) => {
  const [core, ...pre] = version.replace(BUILD_SUFFIX, '').split('-');
  return { numbers: core.split('.').map(Number), pre: pre.length ? pre.join('-') : null };
};

/** A build that isn't a stable release: 4.0.0-rc.1, 4.0.0-beta.2 */
export const isPreRelease = (version: string) => versionParts(version).pre !== null;

/** -1, 0 or 1, as `a` comes before, with or after `b`; a pre-release comes before its release (5.0.0-rc.3, 5.0.0) */
export const compareVersions = (a: string, b: string) => {
  const [x, y] = [versionParts(a), versionParts(b)];
  for (let i = 0; i < Math.max(x.numbers.length, y.numbers.length); i++) {
    const difference = (x.numbers[i] ?? 0) - (y.numbers[i] ?? 0);
    if (difference) return Math.sign(difference);
  }
  if (x.pre === y.pre) return 0;
  if (x.pre === null) return 1;
  if (y.pre === null) return -1;
  return Math.sign(x.pre.localeCompare(y.pre, undefined, { numeric: true }));
};
