import { useCallback, useMemo } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from '@/lib/MMKV';
import { MediaType } from '@/constants/types';

export type FillerFilter = 'show' | 'hide' | 'only';
export type EpisodeOrder = 'oldest' | 'newest';
export type EpisodeRows = 'compact' | 'thumbnails';

/** What narrows one show's list */
interface ShowFilters {
  unwatchedOnly: boolean;
  downloadedOnly: boolean;
  filler: FillerFilter;
}

export interface EpisodeFilters extends ShowFilters {
  order: EpisodeOrder;
  /** Unset: the media type's own (compact for anime, thumbnails for TV shows) */
  rows?: EpisodeRows;
}

interface EpisodeFilterState {
  /** How lists look, for every show: the order, and the rows per media type */
  order: EpisodeOrder;
  rows: Partial<Record<MediaType, EpisodeRows>>;
  /** Each show's own filters, by `${mediaType}:${id}` */
  shows: Record<string, ShowFilters>;
  set: (show: string, mediaType: MediaType, filters: Partial<EpisodeFilters>) => void;
  reset: (show: string, mediaType: MediaType) => void;
}

const NO_FILTERS: ShowFilters = { unwatchedOnly: false, downloadedOnly: false, filler: 'show' };
const isNoFilter = ({ unwatchedOnly, downloadedOnly, filler }: ShowFilters) =>
  !unwatchedOnly && !downloadedOnly && filler === 'show';

const createFilterStore = (name: string) =>
  create<EpisodeFilterState>()(
    persist(
      (set) => ({
        order: 'oldest',
        rows: {},
        shows: {},
        set: (show, mediaType, { order, rows, ...filters }) =>
          set((state) => {
            const showFilters = { ...NO_FILTERS, ...state.shows[show], ...filters };
            const shows = { ...state.shows };
            // A show back to no filters takes no space
            if (isNoFilter(showFilters)) delete shows[show];
            else shows[show] = showFilters;
            return {
              shows,
              ...(order && { order }),
              ...(rows && { rows: { ...state.rows, [mediaType]: rows } }),
            };
          }),
        reset: (show, mediaType) =>
          set((state) => {
            const shows = { ...state.shows };
            delete shows[show];
            const rows = { ...state.rows };
            delete rows[mediaType];
            return { shows, order: 'oldest', rows };
          }),
      }),
      { name, storage: persistStorage, partialize: ({ order, rows, shows }) => ({ order, rows, shows }) },
    ),
  );
export type FilterStore = ReturnType<typeof createFilterStore>;

/** The episode lists' filters, order and rows; saved */
export const useEpisodeFilterStore = createFilterStore('episodeFilters');
/** A manga's chapter list's (only "unread only" and the order apply); saved */
export const useChapterFilterStore = createFilterStore('chapterFilters');

export interface ShowFilterControls extends EpisodeFilters {
  set: (filters: Partial<EpisodeFilters>) => void;
  reset: () => void;
  /** Anything narrows or reorders the list, for the dot on the filter button */
  active: boolean;
}

/**
 * One show's filters, order and rows, and how to change them. The store is a hook, so its parameter's name starts with
 * `use`: the React Compiler treats a call through any other name as a plain function and may skip it, which changes
 * the hook order between renders.
 */
export const useShowFilters = (useStore: FilterStore, mediaType: MediaType, id: string): ShowFilterControls => {
  const show = `${mediaType}:${id}`;
  const showFilters = useStore((state) => state.shows[show]);
  const order = useStore((state) => state.order);
  const rows = useStore((state) => state.rows[mediaType]);
  const setFilters = useStore((state) => state.set);
  const resetFilters = useStore((state) => state.reset);
  const set = useCallback(
    (filters: Partial<EpisodeFilters>) => setFilters(show, mediaType, filters),
    [setFilters, show, mediaType],
  );
  const reset = useCallback(() => resetFilters(show, mediaType), [resetFilters, show, mediaType]);
  return useMemo(() => {
    const filters = showFilters ?? NO_FILTERS;
    return { ...filters, order, rows, set, reset, active: !isNoFilter(filters) || order !== 'oldest' };
  }, [showFilters, order, rows, set, reset]);
};

// One hook per store, so pages never pass a hook as a value: the React Compiler skips a component that does
/** One show's episode filters, order and rows */
export const useEpisodeShowFilters = (mediaType: MediaType, id: string) =>
  useShowFilters(useEpisodeFilterStore, mediaType, id);
/** One manga's chapter filters and order */
export const useChapterShowFilters = (id: string) => useShowFilters(useChapterFilterStore, MediaType.MANGA, id);
