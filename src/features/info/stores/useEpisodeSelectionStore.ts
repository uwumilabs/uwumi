import { create } from 'zustand';

interface EpisodeSelectionState {
  /** Selected episodes by list key; null when not selecting */
  selected: Record<string, true> | null;
  /** The episode the last long press picked, which a long press on another selects up to */
  anchor: string | null;
  /** Every listed episode's key, in the list's order: for "select between" and "select all" */
  keys: string[];
  /** An episode whose actions sheet the page should open ("More" in the selection's toolbar) */
  moreKey: string | null;
  start: (key: string, keys: string[]) => void;
  toggle: (key: string) => void;
  /** Adds every key between the anchor and this one, the long press's "select between" */
  extend: (key: string, keys: string[]) => void;
  selectAll: () => void;
  clear: () => void;
  requestMore: (key: string) => void;
  clearMore: () => void;
}

/** The info page's episode selection, in memory: long press starts it, and it ends with the page */
export const useEpisodeSelectionStore = create<EpisodeSelectionState>()((set, get) => ({
  selected: null,
  anchor: null,
  keys: [],
  moreKey: null,
  start: (key, keys) => set({ selected: { [key]: true }, anchor: key, keys }),
  toggle: (key) =>
    set((state) => {
      const selected = { ...state.selected };
      if (selected[key]) delete selected[key];
      else selected[key] = true;
      // Unselecting the last one ends the selection, as Aniyomi's does
      return { selected: Object.keys(selected).length ? selected : null };
    }),
  extend: (key, keys) => {
    const { anchor, selected } = get();
    const from = anchor ? keys.indexOf(anchor) : -1;
    const to = keys.indexOf(key);
    if (from < 0 || to < 0) return set({ selected: { ...selected, [key]: true }, anchor: key, keys });
    const between = keys.slice(Math.min(from, to), Math.max(from, to) + 1);
    set({
      selected: { ...selected, ...Object.fromEntries(between.map((k) => [k, true] as const)) },
      anchor: key,
      keys,
    });
  },
  selectAll: () => set((state) => ({ selected: Object.fromEntries(state.keys.map((k) => [k, true] as const)) })),
  clear: () => set({ selected: null, anchor: null }),
  requestMore: (key) => set({ selected: null, anchor: null, moreKey: key }),
  clearMore: () => set({ moreKey: null }),
}));

export const useIsSelecting = () => useEpisodeSelectionStore((state) => state.selected !== null);
