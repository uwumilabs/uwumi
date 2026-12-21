import type { ExtensionManifest } from 'react-native-consumet/core';
import { MediaType } from '@/constants/types';
import {
  isOfficialRepository,
  repositoryOf,
  useExtensionStore,
  type RepositoryPreview,
  type Repository,
} from '@/stores/useExtensionStore';
import { errorMessage } from '@/utils/errors';
import { withoutScheme } from '@/utils/format';
import { MEDIA_TABS } from '@/utils/media';
import { useProviderStore } from '@/stores/useProviderStore';

/** The extensions setup and the first-run sheet tick: the ones their repository recommends */
export const isRecommended = (extension: ExtensionManifest) => !!extension.recommended;

const CATEGORIES = { [MediaType.ANIME]: 'anime', [MediaType.MANGA]: 'manga', [MediaType.MOVIE]: 'movies' } as const;

/** Each kind of extension: the media tab it serves (the provider store's key) and its category in a registry */
export const EXTENSION_KINDS = MEDIA_TABS.map((tab) => ({ ...tab, category: CATEGORIES[tab.mediaType] }));

export const mediaTypeOf = ({ category }: Pick<ExtensionManifest, 'category'>) =>
  EXTENSION_KINDS.find((kind) => kind.category === category)?.mediaType ?? MediaType.ANIME;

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
 * Installs the extensions one at a time, and makes the first of each kind that installed the one that kind plays
 * from. Resolves with the names of those that failed.
 */
export const installExtensions = async (extensions: ExtensionManifest[]) => {
  const installed: ExtensionManifest[] = [];
  const failed: string[] = [];
  for (const extension of extensions) {
    const done = await useExtensionStore.getState().installExtension(extension.id);
    if (done) installed.push(extension);
    else failed.push(extension.name);
  }
  for (const { category, mediaType } of EXTENSION_KINDS) {
    const first = installed.find((extension) => extension.category === category);
    if (first) useProviderStore.getState().setProvider(mediaType, first.id);
  }
  return failed;
};

export const installFailure = (failed: string[]) => ({
  variant: 'danger' as const,
  label: `Couldn't install ${failed.join(', ')}`,
  description: 'Try again from Settings › Extensions.',
});

export const UNTRUSTED = 'Untrusted';

/** An extension's badge when its repository isn't uwumi's own; read as a list renders, so a key change shows at once */
export const untrustedLabel = (extensionId: string) => untrustedBadge(repositoryOf(extensionId));

export const untrustedBadge = (repository?: Repository) => (isOfficialRepository(repository) ? undefined : UNTRUSTED);

/** A repository as the screens name it: its own name, else its link */
export const repositoryName = ({ name, url }: { name?: string; url: string }) => name ?? withoutScheme(url);

/**
 * A repository fetched and verified (with keys pinned elsewhere, for one a phone or a backup brings), or why it
 * couldn't be, worded for the screen. Doesn't throw: the React Compiler skips a component that branches in a catch.
 */
export const checkRepository = async (
  url: string,
  keys?: string[],
): Promise<{ preview: RepositoryPreview } | { error: string }> => {
  try {
    return { preview: await useExtensionStore.getState().previewRepository(url, keys) };
  } catch (failure) {
    return { error: errorMessage(failure) };
  }
};
