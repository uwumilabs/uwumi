import { ThemedView } from '@/components/ui/ui-primitives';
import { NoResults } from '@/components/ui/ListEmptyState';
import { DownloadedOnlyBanner, DownloadedOnlyEmpty } from '@/features/downloads/components/DownloadedOnly';
import { CardList } from '@/components/media/CardList';
import { HorizontalTabs } from '@/components/ui/HorizontalTabs';
import { MediaType } from '@/constants/types';
import { useDownloadedOnlyFilter } from '@/features/downloads/stores/useDownloadStore';
import { useFavoriteStore } from '@/stores/useFavoriteStore';
import { useUnwatchedCounts } from '@/api/favoriteQueries';
import { infoTitle, MEDIA_TABS } from '@/utils/media';
import React from 'react';
import { View } from 'react-native';

const EMPTY_FAVORITES = (
  <NoResults icon="heart-outline" title="No favorites yet" hint="Tap the heart on a show's page to save it here." />
);

const Favorites = () => {
  const favorites = useFavoriteStore((state) => state.favorites);
  const unwatched = useUnwatchedCounts(favorites);
  const downloadedOnly = useDownloadedOnlyFilter();
  // Manga has no downloads, so "Downloaded only" leaves it alone
  const ofType = (mediaType: MediaType) =>
    favorites.filter(
      (item) =>
        item.mediaType === mediaType &&
        (mediaType === MediaType.MANGA || !downloadedOnly || downloadedOnly(String(item.id), infoTitle(item))),
    );
  const favoriteCount = (mediaType: MediaType) => favorites.filter((item) => item.mediaType === mediaType).length;
  const tabItems = MEDIA_TABS.map(({ mediaType, label }) => ({
    key: mediaType,
    label,
    content: (
      <View testID="favorites-list" className="h-full">
        <CardList
          staticData={ofType(mediaType)}
          mediaType={mediaType}
          emptyState={
            mediaType === MediaType.MANGA ? (
              EMPTY_FAVORITES
            ) : (
              <DownloadedOnlyEmpty hidden={`You have ${favoriteCount(mediaType)} favorites`} empty={EMPTY_FAVORITES} />
            )
          }
          badges={unwatched}
        />
      </View>
    ),
  }));
  return (
    <ThemedView testID="favorites-screen">
      <DownloadedOnlyBanner />
      <HorizontalTabs items={tabItems} />
    </ThemedView>
  );
};

export default Favorites;
