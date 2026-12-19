import React, { type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useSearch, type SearchFilters } from '@/api/mediaQueries';
import { toCardItems } from '@/components/media/CardList';
import { Button } from '@/components/ui/Button';
import { SkeletonGroup } from '@/components/ui/heroui';
import { List } from '@/components/ui/List';
import { ErrorState, ListEmptyState } from '@/components/ui/ListEmptyState';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { MediaType } from '@/constants/types';
import { isFiltered } from '@/features/search/filters';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { describeError, queryError } from '@/utils/errors';
import { infoTitle, mediaTypeLabel, type MediaItem } from '@/utils/media';
import { searchHref } from '@/utils/routes';
import { POSTER_WIDTH, RESULT_ROW_HEIGHT, SearchResultRow } from './SearchResultRow';
import { useTitleLanguage } from '@/hooks/useTitleLanguage';
import { useShownWindowDimensions } from '@/hooks/useShownWindowDimensions';
import { SIDE_PANE_WIDTH } from '@/utils/layout';
import { isTV } from '@/utils/tv';
import { motionStyles } from '@/utils/motion';

// Anime and manga share titles, so a search that finds nothing in one may be looking for the other
const OTHER_TYPE: Partial<Record<MediaType, MediaType>> = {
  [MediaType.ANIME]: MediaType.MANGA,
  [MediaType.MANGA]: MediaType.ANIME,
};

const LoadingRows = () => (
  <SkeletonGroup isLoading animation={false}>
    {Array.from({ length: 6 }).map((_, index) => (
      <HUXStack key={index} className="items-center gap-3.5 px-4" style={{ height: RESULT_ROW_HEIGHT }}>
        <SkeletonGroup.Item className="rounded-md" style={{ width: POSTER_WIDTH, height: RESULT_ROW_HEIGHT - 16 }} />
        <HUYStack className="flex-1 gap-2">
          <SkeletonGroup.Item className="h-4 w-3/5 rounded" />
          <SkeletonGroup.Item className="h-3 w-2/5 rounded" />
        </HUYStack>
      </HUXStack>
    ))}
  </SkeletonGroup>
);

interface SearchResultsProps {
  mediaType: MediaType;
  query: string;
  filters: SearchFilters;
  /** A result was opened: the query is worth keeping as a recent search */
  onOpen: () => void;
  onClearFilters: () => void;
  /** Under the offline state: what still works without a connection (the recent searches) */
  offlineExtra?: ReactNode;
}

/** A search's results as rows, loading more at the end, or why there are none and the likely fix */
export const SearchResults = ({
  mediaType,
  query,
  filters,
  onOpen,
  onClearFilters,
  offlineExtra,
}: SearchResultsProps) => {
  const router = useRouter();
  const theme = useCurrentTheme();
  const titleLanguage = useTitleLanguage();
  // As many phone-wide columns of rows as fit: one on a phone, three across a tablet held sideways
  const { width } = useShownWindowDimensions();
  const columns = isTV ? 1 : Math.max(1, Math.floor(width / SIDE_PANE_WIDTH));
  const search = useSearch<MediaItem>(mediaType, query, true, filters);
  const items = toCardItems(search.data);
  const error = queryError(search);
  const label = mediaTypeLabel(mediaType).toLowerCase();
  const filtered = isFiltered(filters);

  const otherType = OTHER_TYPE[mediaType];
  const noResults = search.isSuccess && items.length === 0;
  // Only for a search without filters: the other type's search doesn't apply them
  const other = useSearch<MediaItem>(otherType ?? mediaType, query, noResults && !!otherType && !filtered);
  const otherMatch = otherType && !filtered ? infoTitle(toCardItems(other.data)[0], titleLanguage) : undefined;
  const fadeIn = useReducedMotion() ? undefined : motionStyles.fadeIn;

  if (search.isLoading) return <LoadingRows />;

  // Keyed, so a state that replaces another (an error, then results) fades in too
  if (error) {
    if (describeError(error).kind === 'offline') {
      return (
        <Animated.View key="offline" className="flex-1" style={fadeIn}>
          <ListEmptyState
            testID="search-offline"
            title="Search needs a connection"
            description="We'll search as soon as you're back online. Your downloads and saved rows still work.">
            <Button testID="search-retry" variant="outline" size="sm" onPress={() => search.refetch()}>
              <Button.Label>Try again</Button.Label>
            </Button>
          </ListEmptyState>
          {offlineExtra}
        </Animated.View>
      );
    }
    return (
      <Animated.View key="error" style={fadeIn}>
        <ErrorState error={error} what="results">
          <Button testID="search-retry" variant="outline" size="sm" onPress={() => search.refetch()}>
            <Button.Label>Try again</Button.Label>
          </Button>
        </ErrorState>
      </Animated.View>
    );
  }

  if (items.length === 0) {
    const otherLabel = otherType && mediaTypeLabel(otherType);
    return (
      <Animated.View key="empty" style={fadeIn}>
        <ListEmptyState
          testID="no-results"
          icon="search-outline"
          title={`No ${label} for “${query}”`}
          description={
            otherMatch
              ? `It matches a ${otherLabel?.toLowerCase()}: “${otherMatch}”. Search there, or try the English or Japanese title.`
              : filtered
                ? 'Nothing matches with these filters. Clear them, or try the English or Japanese title.'
                : 'Try the English or Japanese title.'
          }>
          {otherMatch && otherType && (
            <Button
              testID="search-other-type"
              size="sm"
              hasTVPreferredFocus
              onPress={() => router.replace(searchHref(otherType, query))}>
              <Button.Label>Search {otherLabel}</Button.Label>
            </Button>
          )}
          {filtered && (
            <Button testID="search-clear-filters" size="sm" variant="ghost" onPress={onClearFilters}>
              <Button.Label className="text-accent">Clear filters</Button.Label>
            </Button>
          )}
        </ListEmptyState>
      </Animated.View>
    );
  }

  return (
    <Animated.View key="results" className="flex-1" style={fadeIn}>
      <List<MediaItem>
        // A new query or filter starts at the top; FlashList would keep the last first row in view
        key={`${query}|${JSON.stringify(filters)}|${columns}`}
        testID="search-results"
        data={items}
        numColumns={columns}
        keyExtractor={(item) => `${item.type}-${item.id}`}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => <SearchResultRow item={item} mediaType={mediaType} onOpen={onOpen} />}
        onEndReached={() => search.hasNextPage && !search.isFetchingNextPage && search.fetchNextPage()}
        onEndReachedThreshold={0.6}
        ListFooterComponent={
          <View className="items-center pb-32 pt-4">
            {search.isFetchingNextPage && <ActivityIndicator color={theme.muted} />}
          </View>
        }
      />
    </Animated.View>
  );
};
