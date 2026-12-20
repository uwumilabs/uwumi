import type { ExtensionManifest } from 'react-native-consumet/core';
import { MediaType } from '@/constants/types';
import { useExtensionStore } from '@/stores/useExtensionStore';
import { useProviderStore } from '@/stores/useProviderStore';

/** The extensions setup and the first-run sheet tick: the ones their repository recommends */
export const isRecommended = (extension: ExtensionManifest) => !!extension.recommended;

/** The provider store's key for an extension's category */
export const mediaTypeOf = (extension: Pick<ExtensionManifest, 'category'>) =>
  extension.category === 'movies'
    ? MediaType.MOVIE
    : extension.category === 'manga'
      ? MediaType.MANGA
      : MediaType.ANIME;

/** "1.3.2 · updated Nov 30" */
export const versionLine = (extension: ExtensionManifest) => {
  const updated = extension.lastUpdated ? new Date(extension.lastUpdated) : undefined;
  return [
    extension.version,
    updated && !Number.isNaN(updated.getTime())
      ? `updated ${updated.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
      : undefined,
  ]
    .filter(Boolean)
    .join(' · ');
};

/** "Sub and dub", "Sub" or "Dub"; nothing when the manifest doesn't say (the sheet shows the description apart) */
export const offerLine = (extension: ExtensionManifest) =>
  extension.subbed && extension.dubbed
    ? 'Sub and dub'
    : extension.dubbed
      ? 'Dub'
      : extension.subbed
        ? 'Sub'
        : undefined;

/** The extensions of a kind that setup and the first-run sheet offer: the recommended ones, else the first two */
export const offeredExtensions = (extensions: ExtensionManifest[], category: ExtensionManifest['category']) => {
  const all = extensions.filter((extension) => extension.category === category);
  const recommended = all.filter(isRecommended);
  return recommended.length ? recommended : all.slice(0, 2);
};

/**
 * Installs the extensions one at a time, telling `onEach` how each went, and makes the first of each kind that
 * installed the one that kind plays from. Resolves with the names of those that failed.
 */
export const installExtensions = async (
  extensions: ExtensionManifest[],
  onEach?: (extension: ExtensionManifest, installed: boolean) => void,
) => {
  const installed: ExtensionManifest[] = [];
  const failed: string[] = [];
  for (const extension of extensions) {
    const done = await useExtensionStore.getState().installExtension(extension.id);
    if (done) installed.push(extension);
    else failed.push(extension.name);
    onEach?.(extension, done);
  }
  for (const category of ['anime', 'manga', 'movies'] as const) {
    const first = installed.find((extension) => extension.category === category);
    if (first) useProviderStore.getState().setProvider(mediaTypeOf(first), first.id);
  }
  return failed;
};
