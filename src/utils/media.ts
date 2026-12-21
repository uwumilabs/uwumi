import { MediaFormat, MediaStatus, TvType, type IAnimeResult, type IMovieResult } from 'react-native-consumet/core';
import { MediaType, type MetaProvider } from '@/constants/types';
import { calendarDate, partialDate } from './format';

/** Where each media type's catalogue (search, feeds, info) comes from */
export const META_PROVIDERS: Record<MediaType, MetaProvider> = {
  [MediaType.ANIME]: 'anilist',
  [MediaType.MANGA]: 'anilist-manga',
  [MediaType.MOVIE]: 'tmdb',
};

export const mediaTypeLabel = (mediaType: MediaType) =>
  mediaType === MediaType.ANIME ? 'Anime' : mediaType === MediaType.MANGA ? 'Manga' : 'Movies & TV';

/** A title as search, feeds and favorites list it */
export type MediaItem = IAnimeResult | IMovieResult;

/** The media types in the order the tabs list them, with the tabs' names */
export const MEDIA_TABS = [
  { mediaType: MediaType.ANIME, label: 'Anime' },
  { mediaType: MediaType.MANGA, label: 'Manga' },
  { mediaType: MediaType.MOVIE, label: 'Movies' },
] as const;

/**
 * When the next episode airs, in ms: AniList gives `airingTime` (Unix seconds), TMDB a `releaseDate` (yyyy-mm-dd).
 * Undefined when nothing is scheduled.
 */
export const nextAiringTime = (info?: {
  nextAiringEpisode?: { airingTime?: number } | { releaseDate?: string };
}): number | undefined => {
  const next = info?.nextAiringEpisode;
  if (!next) return undefined;
  if ('airingTime' in next && next.airingTime) return next.airingTime * 1000;
  if ('releaseDate' in next && next.releaseDate) return new Date(next.releaseDate).getTime();
  return undefined;
};

type TitleNames = { english?: string; romaji?: string; native?: string };
type TitleLanguage = keyof TitleNames;

const NAME_ORDER: Record<TitleLanguage, TitleLanguage[]> = {
  english: ['english', 'romaji', 'native'],
  romaji: ['romaji', 'english', 'native'],
  native: ['native', 'romaji', 'english'],
};

/**
 * A title's name, which providers give as a string or as English, romaji and native names: the viewer's language first
 * (Settings → Appearance), then the others. Components pass `language` from `useTitleLanguage()`, so they re-render
 * when it changes.
 */
export const infoTitle = (info?: { title?: string | TitleNames }, language: TitleLanguage = 'english') => {
  const title = info?.title;
  if (typeof title === 'string') return title;
  if (!title) return undefined;
  return NAME_ORDER[language].map((name) => title[name]).find(Boolean) || undefined;
};

const FORMAT_LABELS: Record<string, string> = {
  TV: 'TV',
  TV_SHORT: 'TV short',
  TV_SPECIAL: 'Special',
  MOVIE: 'Movie',
  SPECIAL: 'Special',
  OVA: 'OVA',
  ONA: 'ONA',
  MUSIC: 'Music',
  MANGA: 'Manga',
  NOVEL: 'Novel',
  ONE_SHOT: 'One shot',
  [TvType.TVSERIES]: 'TV',
  [TvType.MOVIE]: 'Movie',
};

/** What a title is, as the catalogue's format reads on a card ("TV", "Movie", "One shot") */
export const formatLabel = (type?: string) => (type ? (FORMAT_LABELS[type] ?? type) : undefined);

/** "7.9": AniList scores out of 100, TMDB out of 10 */
export const scoreValue = (rating?: number) => (rating ? (rating > 10 ? rating / 10 : rating).toFixed(1) : undefined);

/** "★ 7.9" */
export const scoreLabel = (rating?: number) => {
  const score = scoreValue(rating);
  return score ? `★ ${score}` : undefined;
};

const count = (value: unknown, unit: string) =>
  typeof value === 'number' && value > 0 ? `${value.toLocaleString()} ${unit}` : undefined;

/** "1999 · 1,180 eps", "1997 · 1,217 ch", a movie's year alone, or "Not yet released" before it starts */
export const mediaDetails = (item: MediaItem, mediaType: MediaType) => {
  if (isNotOut(item)) return 'Not yet released';
  const year = releaseYear(item);
  // A movie's one episode says nothing
  const length =
    mediaType === MediaType.MANGA
      ? count(item.totalChapters, 'ch')
      : isMovieType(item.type)
        ? undefined
        : count(item.totalEpisodes, 'eps');
  return [year, length].filter(Boolean).join(' · ');
};

const COUNTRIES: Partial<Record<string, string>> = { JP: 'Japan', KR: 'Korea', CN: 'China', TW: 'Taiwan' };
/** AniList's country of origin, by name where it's one of the usual ones ("JP" is "Japan") */
export const countryName = (code?: string) => (code ? (COUNTRIES[code] ?? code) : undefined);

/** A movie, rather than a show with episodes: a movie's one episode has no number to show */
export const isMovieType = (type?: string) => type === MediaFormat.MOVIE || type === TvType.MOVIE;

export type DatedInfo = {
  status?: unknown;
  releaseDate?: unknown;
  startDate?: { year?: number | null; month?: number | null; day?: number | null } | null;
};

const STATUS_LABELS: Partial<Record<string, string>> = {
  [MediaStatus.ONGOING]: 'Releasing',
  [MediaStatus.COMPLETED]: 'Finished',
  [MediaStatus.NOT_YET_AIRED]: 'Not yet released',
  [MediaStatus.HIATUS]: 'On hiatus',
  [MediaStatus.CANCELLED]: 'Cancelled',
};
export const statusLabel = (status?: unknown) => (typeof status === 'string' ? STATUS_LABELS[status] : undefined);

export const releaseYear = (info?: { releaseDate?: unknown }) =>
  info?.releaseDate ? String(info.releaseDate).slice(0, 4) : undefined;

/** A title that hasn't come out: AniList's "not yet released", or TMDB's planned, in-production and rumoured films */
export const isNotOut = (info?: DatedInfo) => info?.status === MediaStatus.NOT_YET_AIRED;

/** When a title comes or came out, as far as it's known: AniList's start date, else TMDB's release date or year */
export const releaseDay = (info?: DatedInfo) =>
  partialDate(info?.startDate) ?? calendarDate(info?.releaseDate) ?? releaseYear(info);

/** "Coming Jul 2027", "Coming Feb 17, 2028", "Coming 2028", or "Not out yet" with no date */
export const comingLabel = (info?: DatedInfo) => {
  const day = releaseDay(info);
  return day ? `Coming ${day}` : 'Not out yet';
};
