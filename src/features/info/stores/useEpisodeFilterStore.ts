import { create } from 'zustand';

export type FillerFilter = 'show' | 'hide' | 'only';
export type EpisodeOrder = 'oldest' | 'newest';
export type EpisodeRows = 'compact' | 'thumbnails';

interface EpisodeFilters {
  unwatchedOnly: boolean;
  downloadedOnly: boolean;
  filler: FillerFilter;
  order: EpisodeOrder;
  /** Unset: the media type's own (compact for anime, thumbnails for TV shows) */
  rows?: EpisodeRows;
}

interface EpisodeFilterState extends EpisodeFilters {
  set: (filters: Partial<EpisodeFilters>) => void;
  reset: () => void;
}

const DEFAULTS: EpisodeFilters = {
  unwatchedOnly: false,
  downloadedOnly: false,
  filler: 'show',
  order: 'oldest',
  rows: undefined,
};

const createFilterStore = () =>
  create<EpisodeFilterState>()((set) => ({
    ...DEFAULTS,
    set: (filters) => set(filters),
    reset: () => set(DEFAULTS),
  }));
export type FilterStore = ReturnType<typeof createFilterStore>;

/** The episode list's filters, for the session: every show's list opens with them, as Aniyomi's do */
export const useEpisodeFilterStore = createFilterStore();
/** A manga's chapter list's (only "unread only" and the order apply) */
export const useChapterFilterStore = createFilterStore();

/** Whether anything narrows or reorders the list, for the dot on the filter button */
export const useFiltersActive = (store: FilterStore = useEpisodeFilterStore) =>
  store((state) => state.unwatchedOnly || state.downloadedOnly || state.filler !== 'show' || state.order !== 'oldest');
export const useEpisodeFiltersActive = () => useFiltersActive(useEpisodeFilterStore);
