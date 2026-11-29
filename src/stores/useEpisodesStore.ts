import { create } from 'zustand';

interface NowPlayingState {
  /** The episode the watch screen is playing, while it's open */
  currentUniqueId: string | null;
  setCurrentUniqueId: (uniqueId: string | null) => void;
}

export const useNowPlayingStore = create<NowPlayingState>((set) => ({
  currentUniqueId: null,
  setCurrentUniqueId: (currentUniqueId) => set({ currentUniqueId }),
}));

// Keyed by `${mediaType}-${showId}`, so each show keeps its own season for the session
interface SeasonState {
  seasons: Record<string, number>;
  setSeason: (showKey: string, season: number) => void;
}

export const useSeasonStore = create<SeasonState>((set) => ({
  seasons: {},
  setSeason: (showKey, season) => set((state) => ({ seasons: { ...state.seasons, [showKey]: season } })),
}));
