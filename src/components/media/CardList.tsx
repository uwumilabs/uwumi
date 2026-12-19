import React, { memo, useCallback } from 'react';
import { useRouter } from 'expo-router';
import { AnimatedImage } from '@/components/ui/Image';
import { MediaFeedType, MediaType } from '@/constants/types';
import { ISearch, MediaStatus } from 'react-native-consumet/core';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { isTV } from '@/utils/tv';
import { InfiniteData } from '@tanstack/react-query';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { HUXStack } from '@/components/ui/ui-primitives';
import { ErrorState } from '@/components/ui/ListEmptyState';
import { describeError, queryError } from '@/utils/errors';
import { Button } from '@/components/ui/Button';
import { useMediaFeed, useSearch } from '@/api/mediaQueries';
import { useCardGridDimensions } from '@/hooks/useCardGridDimensions';
import { CARD_TITLE_SIZE, posterFlight, titleToInfo } from '@/utils/motion';
import { infoHref, sharedTransitionTags } from '@/utils/routes';
import { formatLabel, infoTitle, mediaDetails, scoreValue, type MediaItem } from '@/utils/media';
import { List } from '@/components/ui/List';
import { Card, cn, SkeletonGroup } from '@/components/ui/heroui';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { useTitleLanguage } from '@/hooks/useTitleLanguage';
import { ThemedRefreshControl } from '@/components/ui/ThemedRefreshControl';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { IoniconsIcon } from '@/components/ui/Icons';
import { LinearGradient } from '@/components/ui/LinearGradient';

/** A poster card's height to its width; TV cards are taller */
export const CARD_ASPECT = isTV ? 3.2 / 2 : 3 / 2;
export const CARD_ASPECT_CLASS = isTV ? 'aspect-[2/3.2]' : 'aspect-2/3';
export const CARD_RADIUS = 10;

// Clear over the top of the art, then dark enough at the foot that white text reads on any picture
const SCRIM = ['rgba(0,0,0,0)', 'rgba(0,0,0,0.6)', 'rgba(0,0,0,0.92)'] as const;
const SCRIM_STOPS = [0.42, 0.7, 1] as const;
// The chips are always dark, so the star keeps the dark theme's amber in either theme
const STAR = '#efb000';

/** The fade behind a card's title, over its picture */
export const CardScrim = () => (
  <LinearGradient pointerEvents="none" colors={SCRIM} locations={SCRIM_STOPS} style={StyleSheet.absoluteFill} />
);

type ChipTone = 'glass' | 'new' | 'soon' | 'rank';

/** A tone's fill and text: the theme's, except the glass chip, which is dark on any picture in either theme */
const chipColors = (tone: ChipTone, theme: ReturnType<typeof useCurrentTheme>) =>
  tone === 'new'
    ? [theme.success, theme.successForeground]
    : tone === 'soon'
      ? [theme.accent, theme.accentForeground]
      : tone === 'rank'
        ? [theme.warning, theme.warningForeground]
        : ['rgba(0,0,0,0.65)', '#ffffff'];

/** A small label on a card's picture: its score (with a star), its format, "2 new", "Soon" or its trending rank */
export const CardChip = ({
  label,
  tone = 'glass',
  star,
  shrink,
}: {
  label: string;
  tone?: ChipTone;
  star?: boolean;
  /** Gives way to the chip beside it on a narrow card */
  shrink?: boolean;
}) => {
  const [fill, text] = chipColors(tone, useCurrentTheme());
  return (
    <View
      className={cn('flex-row items-center gap-0.5 rounded-md', isTV ? 'h-6 px-2' : 'h-5 px-1.5')}
      style={{ flexShrink: shrink ? 1 : 0, backgroundColor: fill }}>
      {star && <IoniconsIcon name="star" size={isTV ? 12 : 10} color={STAR} />}
      <Text
        className={cn(isTV ? 'text-[12px]' : 'text-[10px]', 'font-extrabold uppercase')}
        style={{ letterSpacing: 0.4, color: text }}
        numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
};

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
  onFocus?: (item: MediaItem, index: number) => void;
  badge?: number;
}

// TMDB movie and TV ids share a numeric space, so the id alone isn't unique.
export const cardKey = (item: MediaItem) => `${item.type}-${item.id}`;
const AnimatedStyledCard = Animated.createAnimatedComponent(Card);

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
    const tags = isSearch ? undefined : sharedTransitionTags(mediaType, item.id, sharedTag);
    const score = scoreValue(item.rating as number | undefined);
    const details = mediaDetails(item, mediaType);
    const format = formatLabel(item.type);
    const soon = item.status === MediaStatus.NOT_YET_AIRED;
    // The chips sit above the title on the picture; read the title first
    const label = [title, format, badge && `${badge} new`, soon ? 'coming soon' : score && `rated ${score}`, details]
      .filter(Boolean)
      .join(', ');
    // "N new" and "Soon" take the score's corner; a new-episodes card keeps its score in the line under the title
    const corner = badge ? (
      <CardChip tone="new" label={`${badge} new`} />
    ) : soon ? (
      <CardChip tone="soon" label="Soon" />
    ) : score ? (
      <CardChip star label={score} />
    ) : null;
    // AniList results carry the cover's main colour; consumet's result type leaves it out
    const tint = 'color' in item && typeof item.color === 'string' ? item.color : undefined;

    const handlePress = useCallback(() => {
      onPress?.(item);
      router.push(infoHref({ mediaType, id: item.id, type: item.type, image: item.image, title, sharedTag }));
    }, [router, mediaType, item, title, sharedTag, onPress]);

    return (
      <TVFocusWrapper
        testID="media-card"
        accessibilityLabel={label}
        className={isTV ? 'p-0' : 'p-0 rounded-none'}
        hasTVPreferredFocus={isTV && (preferredFocus ?? index === 0) ? true : undefined}
        onFocus={onFocus && (() => onFocus(item, index))}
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
              sharedTransitionTag={tags?.poster}
              sharedTransitionStyle={tags ? posterFlight : undefined}
              allowDownscaling={!tags}
              className="absolute inset-0"
            />
            <CardScrim />
            <View className="absolute inset-x-1.5 top-1.5 flex-row justify-between gap-1">
              {corner ?? <View />}
              {!!format && <CardChip label={format} shrink />}
            </View>
            <View className={cn('absolute gap-0.5', isTV ? 'inset-x-2.5 bottom-2.5' : 'inset-x-2 bottom-2')}>
              <Animated.View sharedTransitionTag={tags?.title} sharedTransitionStyle={tags ? titleToInfo : undefined}>
                <Card.Title
                  className={cn('m-0 p-0 font-bold text-white', isTV ? 'text-[15px] leading-[19px]' : 'leading-4')}
                  style={isTV ? undefined : { fontSize: CARD_TITLE_SIZE }}
                  numberOfLines={2}>
                  {title}
                </Card.Title>
              </Animated.View>
              {!!(details || (badge && score)) && (
                <Text
                  className={cn('text-white/75', isTV ? 'text-[12px] leading-4' : 'text-[11px] leading-[14px]')}
                  numberOfLines={1}>
                  {[badge && score && `★ ${score}`, details].filter(Boolean).join(' · ')}
                </Text>
              )}
            </View>
          </Card.Body>
        </AnimatedStyledCard>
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
  const filteredItems = toCardItems(data);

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
