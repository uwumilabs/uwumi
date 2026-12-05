import { create } from 'zustand';
import { MediaType } from '@/constants/types';

/** What the TV home's hero shows about the focused card */
export interface HeroItem {
  /** The row the card is in */
  kicker: string;
  title: string;
  meta: string[];
  /** After the details, in green: "Releasing" while it airs */
  status?: string;
  /** Its place in the tab's Trending, for the top few: the kicker becomes a "#1 Trending" chip */
  rank?: number;
  description?: string;
  image?: string;
  /** What Hold OK offers, when the card has a menu */
  holdHint?: string;
}

interface HomeHeroState {
  heroes: Partial<Record<MediaType, HeroItem>>;
  show: (mediaType: MediaType, hero: HeroItem) => void;
}

/** In memory, per tab: each tab's hero keeps its own card */
export const useHomeHeroStore = create<HomeHeroState>()((set) => ({
  heroes: {},
  show: (mediaType, hero) => set((state) => ({ heroes: { ...state.heroes, [mediaType]: hero } })),
}));
