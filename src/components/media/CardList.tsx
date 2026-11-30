import React, { memo, useCallback, useMemo } from 'react';
import { useRouter } from 'expo-router';
import { AnimatedImage } from '@/components/ui/Image';
import { MediaFeedType, MediaType } from '@/constants/types';
import { ISearch } from 'react-native-consumet';
import { ActivityIndicator, Text, View } from 'react-native';
import { isTV } from '@/utils/tv';
import { InfiniteData } from '@tanstack/react-query';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { HUXStack } from '@/components/ui/ui-primitives';
import { ErrorState } from '@/components/ui/ListEmptyState';
import { describeError, queryError } from '@/utils/errors';
import { Button } from '@/components/ui/Button';
import { useMediaFeed, useSearch } from '@/api/mediaQueries';
import { useCardGridDimensions } from '@/hooks/useCardGridDimensions';
import { infoHref, sharedTransitionTags } from '@/utils/routes';
import { cardMeta, infoTitle, type MediaItem } from '@/utils/media';
import { List } from '@/components/ui/List';
import { Card, SkeletonGroup } from '@/components/ui/heroui';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { useTitleLanguage } from '@/hooks/useTitleLanguage';
import { ThemedRefreshControl } from '@/components/ui/ThemedRefreshControl';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';

/** A poster card's height to its width; TV cards are taller */
export const CARD_ASPECT = isTV ? 3.2 / 2 : 3 / 2;
export const CARD_ASPECT_CLASS = isTV ? 'aspect-[2/3.2]' : 'aspect-2/3';
export const CARD_RADIUS = 10;
/** The title and meta line under a poster */
export const CARD_CAPTION_HEIGHT = 46;

export interface CardListProps {
  staticData?: MediaItem[] | undefined;
  mediaFeedType?: MediaFeedType;
  mediaType: MediaType;
  searchQuery?: string;
  onItemPress?: (item: MediaItem) => void;
  /** Shown when the list is empty, instead of the generic "No results found" */
  emptyState?: React.ReactElement;
  badges?: ReadonlyMap<MediaItem, number>;
}

export interface MediaCardProps {
  item: MediaItem;
  index: number;
  mediaType: MediaType;
  isSearch?: boolean;
  preferredFocus?: boolean;
  animateEntry?: boolean;
  sharedTag?: string;
  onPress?: (item: MediaItem) => void;
  /** TV: the card took the D-pad focus */
  onFocus?: (item: MediaItem) => void;
  badge?: number;
}

// TMDB movie and TV ids share a numeric space, so the id alone isn't unique.
export const cardKey = (item: MediaItem) => `${item.type}-${item.id}`;
const AnimatedStyledCard = Animated.createAnimatedComponent(Card);
const AnimatedStyledCardTitle = Animated.createAnimatedComponent(Card.Title);

const isInfiniteData = (
  data: InfiniteData<ISearch<MediaItem>> | MediaItem[] | undefined,
): data is InfiniteData<ISearch<MediaItem>> => !!data && 'pages' in data;

/** Flattens feed pages into displayable cards: de-duplicated and with a usable image. */
export const toCardItems = (data: InfiniteData<ISearch<MediaItem>> | MediaItem[] | undefined): MediaItem[] => {
  if (!data) return [];
  const items = isInfiniteData(data) ? data.pages.flatMap((page) => (page.results ?? []) as MediaItem[]) : data;
  // Paged feeds (e.g. TMDB trending) repeat items across pages as ranks shift; a duplicate
  // key makes FlashList render the item in its later slot and leave a hole at the earlier one.
  const seen = new Set<string>();
  return items.filter((item) => {
    if (!item.image || item.image.includes('/originalundefined') || item.image.includes('/originalnull')) return false;
    if (item.id == null) return true;
    const key = cardKey(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const CardSkeleton = ({ isLoading, grid }: { isLoading: boolean; grid: ReturnType<typeof useCardGridDimensions> }) => {
  const cardHeight = grid.itemWidth * CARD_ASPECT;
  const usableHeight = Math.max(grid.screenHeight - grid.verticalPadding * 2, cardHeight);
  const rows = Math.max(2, Math.ceil(usableHeight / (cardHeight + grid.itemSpacing * 2)));
  const skeletonCount = rows * grid.numColumns;

  return (
    <SkeletonGroup isLoading={isLoading} animation={false}>
      <View
        className="flex-row flex-wrap"
        style={{
          paddingHorizontal: grid.horizontalPadding,
          paddingVertical: grid.verticalPadding,
        }}>
        {Array.from({ length: skeletonCount }).map((_, i) => (
          <View key={i} style={{ width: `${100 / grid.numColumns}%`, padding: grid.itemSpacing }}>
            <View className={CARD_ASPECT_CLASS}>
              <SkeletonGroup.Item className="w-full h-full rounded-lg" />
            </View>
          </View>
        ))}
      </View>
    </SkeletonGroup>
  );
};

export const MediaCard: React.FC<MediaCardProps> = memo(
  ({ item, index, mediaType, isSearch, preferredFocus, animateEntry = true, sharedTag, onPress, onFocus, badge }) => {
    const router = useRouter();
    const title = infoTitle(item, useTitleLanguage());
    const transitionTags = isSearch ? undefined : sharedTransitionTags(item.id, sharedTag);
    const meta = cardMeta(item);
    // AniList results carry the cover's main colour; consumet's result type leaves it out
    const tint = 'color' in item && typeof item.color === 'string' ? item.color : undefined;

    const handlePress = useCallback(() => {
      onPress?.(item);
      router.push(infoHref({ mediaType, id: item.id, type: item.type, image: item.image, title, sharedTag }));
    }, [router, mediaType, item, title, sharedTag, onPress]);

    return (
      <TVFocusWrapper
        testID="media-card"
        className={isTV ? 'p-0' : 'p-0 rounded-none'}
        hasTVPreferredFocus={isTV && (preferredFocus ?? index === 0) ? true : undefined}
        onFocus={onFocus && (() => onFocus(item))}
        onPress={handlePress}>
        <AnimatedStyledCard
          entering={animateEntry && !isSearch && index < 12 ? FadeInDown.delay(50 * index).duration(300) : undefined}
          // Height comes from the aspect ratio alone; flex-1 let FlashList's horizontal cells collapse it to 0
          className={`w-full rounded-[10px] overflow-hidden p-0 ${CARD_ASPECT_CLASS}`}
          // The title's own colour (AniList's) while its poster loads
          style={tint ? { backgroundColor: tint } : undefined}>
          <Card.Body className="w-full h-full p-0 relative">
            <AnimatedImage
              source={{ uri: item.image }}
              style={{ borderRadius: CARD_RADIUS, zIndex: 0 }}
              width="100%"
              height="100%"
              sharedTransitionTag={transitionTags?.image}
              className="absolute inset-0"
            />
            {!!badge && (
              <Text className="absolute left-2 top-2 z-20 rounded-md bg-success px-2 py-0.5 text-[11px] font-black text-success-foreground">
                {`${badge} new`}
              </Text>
            )}
          </Card.Body>
        </AnimatedStyledCard>
        <View className="gap-0.5 pt-1.5" style={{ height: CARD_CAPTION_HEIGHT }}>
          <AnimatedStyledCardTitle
            className="m-0 p-0 text-[15px] font-semibold text-foreground"
            numberOfLines={1}
            sharedTransitionTag={transitionTags?.title}
            ellipsizeMode="tail">
            {title}
          </AnimatedStyledCardTitle>
          {!!meta && (
            <Text className="text-[13px] text-muted" numberOfLines={1}>
              {meta}
            </Text>
          )}
        </View>
      </TVFocusWrapper>
    );
  },
);

MediaCard.displayName = 'MediaCard';

const CardListView: React.FC<CardListProps> = ({
  staticData,
  mediaFeedType,
  mediaType,
  searchQuery = '',
  onItemPress,
  emptyState,
  badges,
}) => {
  const theme = useCurrentTheme();
  const isSearch = mediaFeedType === 'search';
  const searchResult = useSearch<MediaItem>(mediaType, searchQuery, !staticData && isSearch);
  const feedResult = useMediaFeed<MediaItem>(mediaType, isSearch || !mediaFeedType ? 'trending' : mediaFeedType, {
    enabled: !staticData && !isSearch,
  });

  const activeResult = staticData
    ? {
        data: undefined,
        isLoading: false,
        error: null,
        fetchStatus: 'idle',
        refetch: () => {},
        fetchNextPage: () => {},
        hasNextPage: false,
      }
    : isSearch
      ? searchResult
      : feedResult;

  const { data: dynamicData, isLoading, refetch, fetchNextPage, hasNextPage } = activeResult;
  const error = queryError(activeResult);

  const data = staticData || dynamicData;
  const filteredItems = useMemo(() => toCardItems(data), [data]);

  /*
  this is used in key to force re-render of flashlist when screen width changes,
   to fix layout issues on orientation change from /watch/[mediaType] screen
  */
  const grid = useCardGridDimensions();
  if (isLoading && !data) {
    return <CardSkeleton isLoading={isLoading} grid={grid} />;
  }

  if (error) {
    return (
      <ErrorState error={error} what={isSearch ? 'search' : 'this list'}>
        <Button
          testID="card-list-retry"
          size="sm"
          // Offline it reloads by itself once the connection is back, so retrying is the quiet option
          variant={describeError(error).kind === 'offline' ? 'outline' : 'primary'}
          hasTVPreferredFocus
          onPress={() => refetch()}>
          <Button.Label>Try again</Button.Label>
        </Button>
      </ErrorState>
    );
  }

  return (
    <List<MediaItem>
      testID="media-card-grid"
      key={`${grid.screenWidth}-${mediaType}-${mediaFeedType}-${grid.numColumns}`}
      data={filteredItems}
      {...(emptyState && { ListEmptyComponent: emptyState })}
      renderItem={({ item, index }) => (
        <View style={{ width: grid.itemWidth, padding: grid.itemSpacing }}>
          <MediaCard
            item={item}
            index={index}
            mediaType={mediaType}
            isSearch={isSearch}
            // Search results must not pull TV focus away from the search input
            preferredFocus={!isSearch && index === 0}
            onPress={onItemPress}
            badge={badges?.get(item)}
          />
        </View>
      )}
      extraData={badges}
      numColumns={grid.numColumns}
      keyExtractor={(item, index) => (item.id != null ? cardKey(item) : `fallback-${index}`)}
      contentContainerStyle={{ paddingHorizontal: grid.horizontalPadding, paddingVertical: grid.verticalPadding }}
      refreshControl={
        isTV ? undefined : <ThemedRefreshControl refreshing={!!isLoading} onRefresh={() => void refetch()} />
      }
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      onEndReached={() => {
        if (hasNextPage) {
          fetchNextPage?.();
        }
      }}
      onEndReachedThreshold={1.5}
      ListFooterComponent={
        hasNextPage ? (
          <HUXStack className="p-2 justify-center">
            <ActivityIndicator size="small" color={theme.muted} />
          </HUXStack>
        ) : (
          <View className="h-25" />
        )
      }
    />
  );
};

export const CardList = memo(CardListView);
CardList.displayName = 'CardList';
