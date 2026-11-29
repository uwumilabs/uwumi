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

/** The episode list's filters, for the session: every show's list opens with them, as Aniyomi's do */
export const useEpisodeFilterStore = create<EpisodeFilterState>()((set) => ({
  ...DEFAULTS,
  set: (filters) => set(filters),
  reset: () => set(DEFAULTS),
}));

/** Whether anything narrows or reorders the list, for the dot on the filter button */
export const useEpisodeFiltersActive = () =>
  useEpisodeFilterStore(
    (state) => state.unwatchedOnly || state.downloadedOnly || state.filler !== 'show' || state.order !== 'oldest',
  );
