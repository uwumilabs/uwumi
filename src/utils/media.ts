import { MediaFormat, TvType, type IAnimeResult, type IMovieResult } from 'react-native-consumet';
import { MediaType, type MetaProvider } from '@/constants/types';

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

/** A title's name, which providers give as a string or as romaji/english: romaji first, as AniList's cards show it */
export const infoTitle = (info?: { title?: string | { english?: string; romaji?: string; native?: string } }) =>
  typeof info?.title === 'string'
    ? info.title
    : info?.title?.romaji || info?.title?.english || info?.title?.native || undefined;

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

/** A card's second line: what it is and its score out of 10 ("TV · ★ 7.9") */
export const cardMeta = (item: { type?: string; rating?: number }) => {
  const format = item.type ? (FORMAT_LABELS[item.type] ?? item.type) : undefined;
  // AniList scores out of 100, TMDB out of 10
  const score = item.rating ? (item.rating > 10 ? item.rating / 10 : item.rating).toFixed(1) : undefined;
  return [format, score && `★ ${score}`].filter(Boolean).join(' · ');
};

/** A movie, rather than a show with episodes: a movie's one episode has no number to show */
export const isMovieType = (type?: string) => type === MediaFormat.MOVIE || type === TvType.MOVIE;
