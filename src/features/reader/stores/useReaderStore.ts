import { createContext, useContext } from 'react';
import { createStore, type StoreApi, useStore } from 'zustand';

export interface ReaderState {
  /** The chapter on screen: the long strip runs on into the next one */
  chapterId: string;
  /** Its page on screen, from 1, of how many; 0 until one shows */
  page: number;
  count: number;
  /** A chapter card fills the screen instead of a page (paged, and the TV's strip) */
  card: 'start' | 'end' | null;
  /** TV: the card's button the remote is on; the pages keep the focus, so the card's buttons stay out of its way */
  cardAction: 'read' | 'all';
  /** The header and the bottom bar */
  menu: boolean;
  settings: boolean;
  /** The tap zones on screen: counts up each time they're shown, 0 once a tap takes them away */
  hint: number;
  showPage: (chapterId: string, page: number, count: number) => void;
  showCard: (card: 'start' | 'end', action?: 'read' | 'all') => void;
  setCardAction: (action: 'read' | 'all') => void;
  toggleMenu: () => void;
  setMenu: (menu: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  showHint: () => void;
  hideHint: () => void;
}

export type ReaderStore = StoreApi<ReaderState>;

/**
 * What a reader shows over its pages, apart from the route: a page turn or the menu re-renders only the parts that
 * read them, not the page list. One per reader screen, made with it, so opening a reader never touches another's.
 */
export const createReaderStore = (chapterId: string): ReaderStore =>
  createStore<ReaderState>()((set, get) => ({
    chapterId,
    page: 0,
    count: 0,
    card: null,
    cardAction: 'read',
    menu: false,
    settings: false,
    hint: 0,
    showPage: (shownId, page, count) => set({ chapterId: shownId, page, count, card: null }),
    showCard: (card, action) => set((state) => ({ card, cardAction: action ?? state.cardAction })),
    setCardAction: (cardAction) => set({ cardAction }),
    toggleMenu: () => set((state) => ({ menu: !state.menu, hint: 0 })),
    setMenu: (menu) => set({ menu }),
    setSettingsOpen: (settings) => set({ settings }),
    showHint: () => set((state) => ({ hint: state.hint + 1, menu: false, settings: false })),
    hideHint: () => {
      if (get().hint) set({ hint: 0 });
    },
  }));

export const ReaderStoreContext = createContext<ReaderStore | null>(null);

/** The reader screen's own store, for handlers that read it as they run */
export const useReaderStoreApi = () => {
  const store = useContext(ReaderStoreContext);
  if (!store) throw new Error('The reader store needs the reader screen around it');
  return store;
};

export const useReaderStore = <T>(selector: (state: ReaderState) => T) => useStore(useReaderStoreApi(), selector);
