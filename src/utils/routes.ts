import { useLocalSearchParams, type Href } from 'expo-router';
import type { MediaFormat, TvType } from 'react-native-consumet/core';
import type { MediaFeedType, MediaType } from '@/constants/types';
import { APP_SCHEME, EXTERNAL_LINKS } from '@/constants/config';
import { episodeImage, episodeNumber, episodeSeason, type EpisodeContext, type EpisodeItem } from './episodes';
import { META_PROVIDERS } from './media';

/** What the info and watch routes both carry about the show */
export type ShowParams = {
  mediaType: MediaType;
  /** The catalogue's id: AniList for anime and manga, TMDB for movies and TV */
  id: string;
  /** The catalogue's format (TV, Movie, …); a shared link can leave it out */
  type?: MediaFormat | TvType;
};

export type InfoParams = ShowParams & {
  /** As the card showed them, until the info loads (a shared link may carry neither) */
  title?: string;
  image?: string;
  /** Which card opened it, for the shared-element transition */
  sharedTag?: string;
  /** A shared link's episode, which the episode list jumps to */
  episode?: string;
  season?: string;
};

/**
 * A route as the app's own link (`uwumi://watch/anime?…`), for the system to open it: app shortcuts, TV's Watch Next.
 * Groups like `(settings)` aren't part of a link.
 */
export const appLink = (href: string | { pathname: string; params: Record<string, string | undefined> }) => {
  const pathname = typeof href === 'string' ? href : href.pathname;
  const params = typeof href === 'string' ? {} : href.params;
  const inPath = new Set<string>();
  const path = pathname
    .replace(/\[(\w+)\]/g, (_, key: string) => {
      inPath.add(key);
      return encodeURIComponent(params[key] ?? '');
    })
    .replace(/\/\([^/]+\)/g, '');
  const query = queryString(
    routeParams(Object.fromEntries(Object.entries(params).filter(([key]) => !inPath.has(key)))),
  );
  return `${APP_SCHEME}:/${path}${query ? `?${query}` : ''}`;
};

/** The values that are set, as strings: route params, and what's saved to open a route again */
const routeParams = <T extends object>(values: T) =>
  Object.fromEntries(
    Object.entries(values).flatMap(([key, value]) =>
      value === undefined || value === null || value === '' ? [] : [[key, String(value)]],
    ),
  ) as { [K in keyof T]: string };

const queryString = (params: Record<string, string>) =>
  Object.entries(params)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');

/** Continue watching and downloads save these to open the episode again */
export type WatchParams = ShowParams & {
  provider: string;
  mediaId?: string;
  /** Empty when the provider didn't find the title */
  episodeId?: string;
  isDubbed?: string;
  uniqueId: string;
  poster?: string;
  title?: string;
  episodeNumber?: string;
  seasonNumber?: string;
};

export const useShowParams = () => useLocalSearchParams<ShowParams>();
export const useInfoParams = () => useLocalSearchParams<InfoParams>();
export const useWatchParams = () => useLocalSearchParams<WatchParams>();

export const infoHref = (params: Omit<InfoParams, 'id'> & { id: string | number }) => ({
  pathname: '/info/[mediaType]' as const,
  params: routeParams(params) as InfoParams,
});

export const watchHref = (params: WatchParams) => ({
  pathname: '/watch/[mediaType]' as const,
  params: routeParams(params) as WatchParams,
});

export const episodeWatchHref = (episode: EpisodeItem, { mediaType, provider, id, mediaId, type }: EpisodeContext) =>
  watchHref({
    mediaType,
    provider,
    id,
    mediaId,
    episodeId: episode.id,
    isDubbed: episode.isDubbed ? 'true' : undefined,
    uniqueId: episode.uniqueId!,
    poster: episodeImage(episode),
    title: episode.title,
    episodeNumber: episodeNumber(episode)?.toString(),
    seasonNumber: episodeSeason(episode)?.toString(),
    type,
  });

/** A link to a title's info page, or one of its episodes: the app opens it, the dash's page shows it otherwise */
export const infoShareLink = ({
  mediaType,
  id,
  type,
  title,
  episode,
  season,
}: Pick<InfoParams, 'mediaType' | 'id' | 'type' | 'title'> & {
  episode?: string | number;
  season?: string | number;
}) => {
  // The dash reads metaProvider to know where to look the title up
  const query = queryString(routeParams({ id, metaProvider: META_PROVIDERS[mediaType], type, title, episode, season }));
  return `${EXTERNAL_LINKS.SHARE_LINK_BASE}/info/${mediaType}?${query}`;
};

/** The tags that fly a card's poster and title to the info screen it opens: one per card on a screen, as anime, manga and TMDB ids overlap */
export const sharedTransitionTags = (mediaType: MediaType, id: string | number, sharedTag?: string) => {
  const tag = `${mediaType}-${sharedTag ?? id}`;
  return { poster: `poster-${tag}`, title: `title-${tag}` };
};

export type ReaderParams = {
  /** The AniList id */
  id: string;
  chapter: string;
  provider: string;
  /** Opened from the previous or next chapter button, with the reader already open */
  continued?: string;
  /** The manga's, for Continue reading and History */
  title?: string;
  image?: string;
};

export const useReaderParams = () => useLocalSearchParams<ReaderParams>();

export const readerHref = (params: ReaderParams) => ({
  pathname: '/read/[id]' as const,
  params: routeParams(params),
});

/** A feed's full list, from its home row */
export type BrowseParams = { mediaType: MediaType; feed: MediaFeedType; title: string };

export const useBrowseParams = () => useLocalSearchParams<BrowseParams>();

export const browseHref = (params: BrowseParams) => ({ pathname: '/browse/[mediaType]' as const, params });

/** Search, optionally starting with a query (another media type's search sends its query over) */
export type SearchParams = { mediaType: MediaType; query?: string };

export const useSearchRouteParams = () => useLocalSearchParams<SearchParams>();

export const searchHref = (mediaType: MediaType, query?: string) => ({
  pathname: '/search/[mediaType]' as const,
  params: routeParams({ mediaType, query }) as SearchParams,
});

/** The settings screens, in the root stack: their header titles and where they are */
export const SETTINGS_SCREENS = {
  settings: { title: 'Settings', href: '/(settings)/settings' },
  about: { title: 'About', href: '/(settings)/about' },
  appearance: { title: 'Appearance', href: '/(settings)/appearance' },
  player: { title: 'Player', href: '/(settings)/player' },
  subtitles: { title: 'Subtitle style', href: '/(settings)/subtitles' },
  reader: { title: 'Reader', href: '/(settings)/reader' },
  favorites: { title: 'Favorites', href: '/(settings)/favorites' },
  downloads: { title: 'Downloads', href: '/(settings)/downloads' },
  extensions: { title: 'Extensions', href: '/(settings)/extensions' },
  repositories: { title: 'Repositories', href: '/(settings)/repositories' },
  history: { title: 'History', href: '/(settings)/history' },
  statistics: { title: 'Statistics', href: '/(settings)/statistics' },
  announcements: { title: 'Announcements', href: '/(settings)/announcements' },
  data: { title: 'Data and storage', href: '/(settings)/data' },
  network: { title: 'Network', href: '/(settings)/network' },
  developer: { title: 'Developer', href: '/(settings)/developer' },
  example: { title: 'Example', href: '/(settings)/example' },
} as const satisfies Record<string, { title: string; href: Href }>;

export type SettingsScreen = keyof typeof SETTINGS_SCREENS;

type RepositoriesParams = {
  /** Open the add sheet */
  add?: string;
  /** The address to fill in, from a `uwumi://add-repo?url=` link */
  url?: string;
  /** A TV to send the repositories to (`host:port`) and the code its QR code showed, from a send-to-tv link */
  to?: string;
  code?: string;
};

export const useRepositoriesParams = () => useLocalSearchParams<RepositoriesParams>();

/** The Repositories screen with its add sheet open, the address filled in when there is one */
export const addRepositoryHref = (url?: string): Href => ({
  pathname: '/(settings)/repositories',
  params: routeParams({ add: '1', url }) as RepositoriesParams,
});

/** The Repositories screen with its Send to your TV sheet open, from the link a TV's QR code holds */
export const sendToTvHref = (to?: string, code?: string): Href => ({
  pathname: '/(settings)/repositories',
  params: routeParams({ to, code }) as RepositoriesParams,
});

/**
 * The link a TV's QR code shows: an App Link on Android, and the website's page with an Open in uwumi button on iOS.
 * The TV's address and code go after `#`, which a browser keeps to itself rather than sending to the website
 * (`app/+native-intent.tsx` hands them to the route as parameters).
 */
export const sendToTvLink = (to: string, code: string) =>
  `${EXTERNAL_LINKS.SHARE_LINK_BASE}/send-to-tv#${queryString({ to, code })}`;

export const DOWNLOADS_LINK = appLink(SETTINGS_SCREENS.downloads.href);
