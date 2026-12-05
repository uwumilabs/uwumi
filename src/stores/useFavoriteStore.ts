import { create } from 'zustand';
import type { MediaItem } from '@/utils/media';
import { persist } from 'zustand/middleware';
import type { MediaType } from '@/constants/types';
import { haptics } from '@/lib/haptics';
import { persistStorage } from '@/lib/MMKV';

type TitleRef = { id: string | number; type?: unknown };

/** The same title: TMDB movie and TV ids share a numeric space, so the type tells them apart where both have one */
export const isSameTitle = (a: TitleRef, b: TitleRef) =>
  String(a.id) === String(b.id) && (!a.type || !b.type || a.type === b.type);

interface FavoriteState {
  favorites: MediaItem[];
  addFavorite: (item: MediaItem) => void;
  removeFavorite: (title: TitleRef) => void;
}

export const useFavoriteStore = create<FavoriteState>()(
  persist(
    (set) => ({
      favorites: [],
      addFavorite: (item) => set((state) => ({ favorites: [...state.favorites, item] })),
      removeFavorite: (title) =>
        set((state) => ({ favorites: state.favorites.filter((item) => !isSameTitle(item, title)) })),
    }),
    {
      name: 'favorites',
      storage: persistStorage,
    },
  ),
);

/** A title's place in favorites and the toggle for it; a new favorite keeps the title and picture its cards show */
export const useFavoriteToggle = ({
  id,
  type,
  mediaType,
  title,
  image,
}: {
  id: string;
  type?: MediaItem['type'];
  mediaType: MediaType;
  title?: string;
  image?: string;
}) => {
  const isFavorited = useFavoriteStore((state) => state.favorites.some((item) => isSameTitle(item, { id, type })));
  const toggle = () => {
    haptics.light();
    const { addFavorite, removeFavorite } = useFavoriteStore.getState();
    if (isFavorited) removeFavorite({ id, type });
    else addFavorite({ id, image: image ?? '', type, mediaType, title: title ?? '' });
  };
  return { isFavorited, toggle };
};
