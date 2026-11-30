import type { ExtensionManifest } from 'react-native-consumet';
import { MediaType } from '@/constants/types';

// Until the published registry carries `recommended` (consumet's src/extension-registry.json has it unreleased)
const RECOMMENDED_FALLBACK = new Set(['animepahe', 'anikoto', 'vegamovies']);

/** The sources the first-run sheet ticks: the registry's own pick, else the ones that work best today */
export const isRecommended = (extension: ExtensionManifest) =>
  extension.recommended ?? RECOMMENDED_FALLBACK.has(extension.id);

/** The provider store's key for an extension's category */
export const mediaTypeOf = (extension: Pick<ExtensionManifest, 'category'>) =>
  extension.category === 'movies' ? MediaType.MOVIE : MediaType.ANIME;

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
