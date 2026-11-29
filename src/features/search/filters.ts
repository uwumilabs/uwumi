import type { ChoiceOption } from '@/components/ui/ChoiceDialog';
import type { SearchFilters } from '@/api/mediaQueries';
import { MediaType } from '@/constants/types';

// `undefined` is "any": the search leaves that filter out
type FilterOptions<T> = ChoiceOption<T | undefined>[];

const ANIME_FORMATS: FilterOptions<string> = [
  { label: 'All', value: undefined },
  { label: 'TV', value: 'TV' },
  { label: 'Movie', value: 'MOVIE' },
  { label: 'OVA', value: 'OVA' },
  { label: 'ONA', value: 'ONA' },
];
const MANGA_FORMATS: FilterOptions<string> = [
  { label: 'All', value: undefined },
  { label: 'Manga', value: 'MANGA' },
  { label: 'Novel', value: 'NOVEL' },
  { label: 'One shot', value: 'ONE_SHOT' },
];
const MOVIE_FORMATS: FilterOptions<string> = [
  { label: 'All', value: undefined },
  { label: 'Movies', value: 'movie' },
  { label: 'TV shows', value: 'tv' },
];

export const FORMAT_OPTIONS: Record<MediaType, FilterOptions<string>> = {
  [MediaType.ANIME]: ANIME_FORMATS,
  [MediaType.MANGA]: MANGA_FORMATS,
  [MediaType.MOVIE]: MOVIE_FORMATS,
};

// Next year's titles are announced already. The catalogues filter by one year, not a range, so the menu keeps to
// recent ones: an older title is found by its name
const YEARS = 8;
const lastYear = new Date().getFullYear() + 1;
export const YEAR_OPTIONS: FilterOptions<number> = [
  { label: 'Any year', value: undefined },
  ...Array.from({ length: YEARS }, (_, i) => ({ label: String(lastYear - i), value: lastYear - i })),
];

export const STATUS_OPTIONS: FilterOptions<string> = [
  { label: 'Any status', value: undefined },
  { label: 'Releasing', value: 'RELEASING' },
  { label: 'Finished', value: 'FINISHED' },
  { label: 'Not yet released', value: 'NOT_YET_RELEASED' },
  { label: 'On hiatus', value: 'HIATUS' },
  { label: 'Cancelled', value: 'CANCELLED' },
];

export const SORT_OPTIONS: FilterOptions<string> = [
  { label: 'Best match', value: undefined },
  { label: 'Popular', value: 'POPULARITY_DESC' },
  { label: 'Top rated', value: 'SCORE_DESC' },
  { label: 'Newest', value: 'START_DATE_DESC' },
];

/** TMDB's search takes only a type and a year; AniList takes every filter */
export const hasStatusAndSort = (mediaType: MediaType) => mediaType !== MediaType.MOVIE;

export const isFiltered = ({ format, year, status, sort }: SearchFilters) => !!(format || year || status || sort);
