import React, { memo, useCallback, useMemo } from 'react';
import { useRouter } from 'expo-router';
import { MediaCarousel } from '@/components/media/MediaCarousel';
import { useUnwatchedCounts } from '@/api/favoriteQueries';
import { MediaType } from '@/constants/types';
import { useFavoriteStore } from '@/stores/useFavoriteStore';
import { SETTINGS_SCREENS } from '@/utils/routes';
import type { MediaItem } from '@/utils/media';

/** Favorites with episodes out since the viewer last caught up, newest favorite first. Hidden when there are none. */
export const NewFromFavoritesRow = memo(
  ({ mediaType, onItemFocus }: { mediaType: MediaType; onItemFocus?: (item: MediaItem) => void }) => {
    const router = useRouter();
    const allFavorites = useFavoriteStore((state) => state.favorites);
    const favorites = useMemo(
      () => allFavorites.filter((item) => item.mediaType === mediaType).reverse(),
      [allFavorites, mediaType],
    );
    const unwatched = useUnwatchedCounts(favorites, { startedOnly: true });
    const items = useMemo(() => favorites.filter((item) => unwatched.has(item)), [favorites, unwatched]);
    const openFavorites = useCallback(() => router.push(SETTINGS_SCREENS.favorites.href), [router]);

    if (items.length === 0) return null;
    return (
      <MediaCarousel
        title="New from your favorites"
        items={items}
        mediaType={mediaType}
        badges={unwatched}
        onAll={openFavorites}
        onItemFocus={onItemFocus}
      />
    );
  },
);
NewFromFavoritesRow.displayName = 'NewFromFavoritesRow';
