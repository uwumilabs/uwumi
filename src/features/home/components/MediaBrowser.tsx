import React, { memo, useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { infoHref, SETTINGS_SCREENS, searchHref } from '@/utils/routes';
import { Platform, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import Animated, { css, useReducedMotion } from 'react-native-reanimated';
import { useIsFocused, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { MediaStatus } from 'react-native-consumet/core';
import { SearchField, SkeletonGroup } from '@/components/ui/heroui';
import { MediaType } from '@/constants/types';
import { mediaFeedKey, mediaFeeds, useMediaFeed } from '@/api/mediaQueries';
import {
  formatLabel,
  infoTitle,
  mediaDetails,
  mediaTypeLabel,
  scoreLabel,
  scoreValue,
  type MediaItem,
} from '@/utils/media';
import { descriptionText } from '@/utils/format';
import { cachedMediaInfo } from '@/api/infoQueries';
import { useUnwatchedCounts } from '@/api/favoriteQueries';
import { useFavoriteStore, useFavoriteToggle } from '@/stores/useFavoriteStore';
import { isTV, tvFocusScrollProps, TV_SNAP_CENTER } from '@/utils/tv';
import { CardChip, CardScrim, toCardItems } from '@/components/media/CardList';
import { MediaCarousel } from '@/components/media/MediaCarousel';
import { IoniconsIcon, MaterialIconsIcon } from '@/components/ui/Icons';
import { Image } from '@/components/ui/Image';
import { useShownWindowDimensions } from '@/hooks/useShownWindowDimensions';
import {
  ContinueReadingRow,
  ContinueWatchingRow,
  useContinueWatchingItems,
  type ContinueWatchingFocus,
} from '@/features/history/components/ContinueWatchingRow';
import { continueWatchingEpisodeLabel } from '@/features/history/hooks/useHistory';
import { RippleButton, ThemedView } from '@/components/ui/ui-primitives';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { HomeHero } from './HomeHero';
import { HomeAnnouncement } from '@/features/announcements/components/AnnouncementCard';
import { AutoBackupCard } from '@/features/data/components/AutoBackupCard';
import { useHomeHeroStore } from '@/features/home/stores/useHomeHeroStore';
import { PerfProfiler } from '@/perf/perfHarness';
import { useTitleLanguage } from '@/hooks/useTitleLanguage';
import { ThemedRefreshControl } from '@/components/ui/ThemedRefreshControl';
import { motionStyles, closeGap } from '@/utils/motion';

interface MediaBrowserProps {
  mediaType: MediaType;
}

const FEED_TITLES = { trending: 'Trending', popular: 'Popular' } as const;

// The top of Trending: the phone's spotlight cards, and on TV the cards whose hero shows their rank
const TOP_TRENDING = 5;
const SPOTLIGHT_GAP = 12;
const SPOTLIGHT_INSET = 16;
const SPOTLIGHT_ASPECT = 0.56;
// Of the window's height: a window held sideways would otherwise show nothing but the first card's picture
const SPOTLIGHT_MAX_HEIGHT = 0.45;
const SPOTLIGHT_INTERVAL_MS = 5000;
const DOT_FILL = css.keyframes({ from: { width: '0%' }, to: { width: '100%' } });

const SpotlightCard = ({
  item,
  rank,
  mediaType,
  width,
  height,
}: {
  item: MediaItem;
  rank: number;
  mediaType: MediaType;
  width: number;
  height: number;
}) => {
  const router = useRouter();
  const title = infoTitle(item, useTitleLanguage()) ?? '';
  const favorite = useFavoriteToggle({ id: item.id, type: item.type, mediaType, title, image: item.image });
  const score = scoreValue(item.rating as number | undefined);
  const format = formatLabel(item.type);
  const details = mediaDetails(item, mediaType);
  const meta = [scoreLabel(item.rating as number | undefined), format, details].filter(Boolean).join(' · ');
  // AniList results carry the cover's main colour, shown while the picture loads
  const tint = typeof item.color === 'string' ? item.color : undefined;

  return (
    <RippleButton
      testID="home-spotlight-card"
      accessibilityLabel={[`Number ${rank} in trending`, title, format, score && `rated ${score}`, details]
        .filter(Boolean)
        .join(', ')}
      onPress={() => router.push(infoHref({ mediaType, id: item.id, type: item.type, image: item.image, title }))}
      className="overflow-hidden rounded-[18px] bg-default p-0"
      style={{ width, height, backgroundColor: tint }}>
      {/* The wide picture: AniList's banner or TMDB's backdrop, else the poster */}
      <Image
        source={(item.cover as string | undefined) || item.image}
        style={{ width: '100%', height: '100%' }}
        contentFit="cover"
      />
      <CardScrim />
      <View className="absolute inset-x-3.5 bottom-3.5 flex-row items-end gap-3">
        <View className="min-w-0 flex-1 gap-1">
          <View className="flex-row">
            <CardChip tone="rank" label={`#${rank} trending`} />
          </View>
          <Text className="text-[24px] font-extrabold leading-7 text-white" numberOfLines={2}>
            {title}
          </Text>
          {!!meta && (
            <Text className="text-xs text-white/80" numberOfLines={1}>
              {meta}
            </Text>
          )}
        </View>
        <RippleButton
          testID="home-spotlight-favorite"
          accessibilityLabel={favorite.isFavorited ? `Remove ${title} from favorites` : `Add ${title} to favorites`}
          onPress={favorite.toggle}
          className="size-10 items-center justify-center rounded-full border border-white/20 bg-black/45 p-0">
          {/* The info screen's heart: Material's glyph on Android, Ionicons' (iOS's own shape) on iOS */}
          {Platform.OS === 'ios' ? (
            <IoniconsIcon name={favorite.isFavorited ? 'heart' : 'heart-outline'} size={20} color="#ffffff" />
          ) : (
            <MaterialIconsIcon name={favorite.isFavorited ? 'favorite' : 'favorite-border'} size={22} color="#ffffff" />
          )}
        </RippleButton>
      </View>
    </RippleButton>
  );
};

/**
 * Phone: the top of the tab's Trending feed as wide cards above the rows, which the Trending row then skips. They turn
 * by themselves, the first again after the last, and can be swiped. It reads the same query as the Trending row, so it
 * costs no request; if that feed fails, the row below says so and this shows nothing.
 */
const TrendingSpotlight = memo(({ mediaType }: { mediaType: MediaType }) => {
  const { width: screenWidth, height: screenHeight } = useShownWindowDimensions();
  const width = screenWidth - SPOTLIGHT_INSET * 2;
  const height = Math.round(Math.min(width * SPOTLIGHT_ASPECT, screenHeight * SPOTLIGHT_MAX_HEIGHT));
  const page = width + SPOTLIGHT_GAP;
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [index, setIndex] = useState(0);
  const [dragging, setDragging] = useState(false);
  const feed = useMediaFeed<MediaItem>(mediaType, 'trending');
  const items = useMemo(() => toCardItems(feed.data?.pages[0]?.results).slice(0, TOP_TRENDING), [feed.data]);
  const loading = feed.isLoading && !feed.data;
  // As in the rows below: only cards that replace the skeleton fade in
  const [waited, setWaited] = useState(loading);
  if (loading && !waited) setWaited(true);
  const focused = useIsFocused();
  // The card on screen's dot fills over its time and turns to the next card as it ends: none with reduced motion, and
  // held while a finger is on the cards or another tab or screen is shown
  const reducedMotion = useReducedMotion();
  const turns = !reducedMotion && items.length > 1;
  const held = dragging || !focused;

  // The dots follow the scroll, so turning is only a scroll
  const turn = () => scrollRef.current?.scrollTo({ x: ((index + 1) % items.length) * page, animated: true });

  if (loading) {
    return (
      <SkeletonGroup isLoading animation={false}>
        <View style={{ paddingHorizontal: SPOTLIGHT_INSET }}>
          <SkeletonGroup.Item className="rounded-[18px]" style={{ height }} />
        </View>
      </SkeletonGroup>
    );
  }
  if (items.length === 0) return null;

  return (
    <Animated.View
      testID="home-spotlight"
      className="gap-2"
      style={waited && !reducedMotion ? motionStyles.fadeIn : undefined}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={page}
        disableIntervalMomentum
        contentContainerStyle={{ paddingHorizontal: SPOTLIGHT_INSET, gap: SPOTLIGHT_GAP }}
        // A new width leaves the old offset between two cards: new card widths (a turned tablet), or the frame the player
        // turned while home was hidden. Back to the card shown
        onContentSizeChange={() => scrollRef.current?.scrollTo({ x: index * page, animated: false })}
        onLayout={() => scrollRef.current?.scrollTo({ x: index * page, animated: false })}
        onScrollBeginDrag={() => setDragging(true)}
        onScrollEndDrag={() => setDragging(false)}
        // The card more than half in, so the dot moves during a swipe rather than once it has settled
        scrollEventThrottle={16}
        onScroll={({ nativeEvent }) =>
          setIndex(Math.min(items.length - 1, Math.max(0, Math.round(nativeEvent.contentOffset.x / page))))
        }>
        {items.map((item, i) => (
          <SpotlightCard key={item.id} item={item} rank={i + 1} mediaType={mediaType} width={width} height={height} />
        ))}
      </ScrollView>
      <View
        className="flex-row justify-center gap-1.5"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        {items.map((item, i) => (
          <Animated.View
            key={item.id}
            className={`h-1.5 overflow-hidden rounded-full ${i === index && !turns ? 'bg-foreground' : 'bg-muted/50'}`}
            style={{ width: i === index ? 16 : 6, transitionProperty: 'width', transitionDuration: 200 }}>
            {i === index && turns && (
              <Animated.View
                className="h-full rounded-full bg-foreground"
                style={{
                  animationName: DOT_FILL,
                  animationDuration: SPOTLIGHT_INTERVAL_MS,
                  animationTimingFunction: 'linear',
                  // Repeating, so a turn cut short by a finger, landing back on this card, turns again later
                  animationIterationCount: 'infinite',
                  animationPlayState: held ? 'paused' : 'running',
                }}
                onCSSAnimationIteration={turn}
              />
            )}
          </Animated.View>
        ))}
      </View>
    </Animated.View>
  );
});
TrendingSpotlight.displayName = 'TrendingSpotlight';

/** Favorites with episodes out since the viewer last caught up, newest favorite first. Hidden when there are none. */
const NewFromFavoritesRow = memo(
  ({ mediaType, onItemFocus }: { mediaType: MediaType; onItemFocus?: (item: MediaItem, index: number) => void }) => {
    const router = useRouter();
    const allFavorites = useFavoriteStore((state) => state.favorites);
    const favorites = useMemo(
      () => allFavorites.filter((item) => item.mediaType === mediaType).reverse(),
      [allFavorites, mediaType],
    );
    const unwatched = useUnwatchedCounts(favorites, { startedOnly: true });
    const items = useMemo(() => favorites.filter((item) => unwatched.has(item)), [favorites, unwatched]);
    const openFavorites = useCallback(() => router.push(SETTINGS_SCREENS.favorites.href), [router]);
    const reducedMotion = useReducedMotion();

    if (items.length === 0) return null;
    return (
      <Animated.View style={reducedMotion ? undefined : motionStyles.fadeIn}>
        <MediaCarousel
          title="New from your favorites"
          items={items}
          mediaType={mediaType}
          badges={unwatched}
          onAll={openFavorites}
          onItemFocus={onItemFocus}
        />
      </Animated.View>
    );
  },
);
NewFromFavoritesRow.displayName = 'NewFromFavoritesRow';

const MediaBrowserView: React.FC<MediaBrowserProps> = ({ mediaType }) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const label = mediaTypeLabel(mediaType);

  const rows = useMemo(() => mediaFeeds(mediaType).map((feed) => ({ feed, title: FEED_TITLES[feed] })), [mediaType]);
  // TV starts on the first Continue watching card when there is one, else on the first feed's
  const hasContinueRow = useContinueWatchingItems(mediaType).length > 0;
  const showHero = useHomeHeroStore((state) => state.show);
  const titleLanguage = useTitleLanguage();

  // `ranked`: the row is Trending, whose top cards show their place
  const heroFromCard =
    (kicker: string, ranked = false) =>
    (item: MediaItem, index: number) =>
      showHero(mediaType, {
        kicker,
        rank: ranked && index < TOP_TRENDING ? index + 1 : undefined,
        title: infoTitle(item, titleLanguage) ?? '',
        meta: [
          scoreLabel(item.rating as number | undefined),
          formatLabel(item.type),
          mediaDetails(item, mediaType),
        ].filter((part): part is string => !!part),
        status: item.status === MediaStatus.ONGOING ? 'Releasing' : undefined,
        description: descriptionText(item.description),
        image: (item.cover as string | undefined) || item.image,
      });

  const heroFromHistory: ContinueWatchingFocus = (entry, { isCompleted, minutesLeft }) => {
    const info = cachedMediaInfo(queryClient, { ...entry.infoParams, mediaType: entry.mediaType });
    showHero(mediaType, {
      kicker: 'Continue watching',
      title: entry.showTitle,
      meta: isCompleted
        ? ['Watched', 'next episode']
        : [continueWatchingEpisodeLabel(entry), minutesLeft ? `${minutesLeft} min left` : undefined].filter(
            (part): part is string => !!part,
          ),
      description: info ? descriptionText(info.description) : entry.watchParams.title,
      image: info?.cover || entry.watchParams.poster || entry.showImage,
      holdHint: 'Go to show, mark watched, remove',
    });
  };

  const openSearch = useCallback(() => {
    router.push(searchHref(mediaType));
  }, [router, mediaType]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all(rows.map(({ feed }) => queryClient.refetchQueries({ queryKey: mediaFeedKey(mediaType, feed) })));
    setRefreshing(false);
  }, [queryClient, rows, mediaType]);

  const feed = (
    <ScrollView
      testID="home-feed"
      contentContainerClassName="gap-6 pb-32"
      showsVerticalScrollIndicator={false}
      {...tvFocusScrollProps(16)}
      refreshControl={isTV ? undefined : <ThemedRefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      {/* Looks like the search field but only opens the search screen, so the keyboard never opens here */}
      <View scrollSnapAlign={TV_SNAP_CENTER}>
        <OfflineBanner />
        {/* No focus scale: it spans the screen, so growing would push it past the edges */}
        <RippleButton testID="home-search" onPress={openSearch} className="mx-3 mt-3 p-0 rounded-2xl" focusScale={1}>
          <View pointerEvents="none">
            <SearchField value="">
              <SearchField.Group>
                <SearchField.SearchIcon />
                <SearchField.Input editable={false} focusable={false} placeholder={`Search ${label.toLowerCase()}`} />
              </SearchField.Group>
            </SearchField>
          </View>
        </RippleButton>
      </View>

      <HomeAnnouncement />
      {!isTV && <AutoBackupCard />}

      {/* Moves up into the room the cards above leave as they go */}
      <Animated.View className="gap-6" layout={closeGap}>
        {!isTV && <TrendingSpotlight mediaType={mediaType} />}

        {mediaType === MediaType.MANGA ? (
          <ContinueReadingRow />
        ) : (
          <ContinueWatchingRow mediaType={mediaType} onItemFocus={isTV ? heroFromHistory : undefined} />
        )}

        {/* Moves up into the room the Continue row leaves when its last card is removed */}
        <Animated.View className="gap-6" layout={closeGap}>
          {mediaType !== MediaType.MANGA && (
            <NewFromFavoritesRow
              mediaType={mediaType}
              onItemFocus={isTV ? heroFromCard('New from your favorites') : undefined}
            />
          )}
          {rows.map(({ feed, title }, index) => (
            <MediaCarousel
              key={feed}
              title={title}
              browseTitle={`${title} ${label}`}
              feed={feed}
              mediaType={mediaType}
              isFirstRow={index === 0 && !hasContinueRow}
              onItemFocus={isTV ? heroFromCard(title, feed === 'trending') : undefined}
              skip={!isTV && feed === 'trending' ? TOP_TRENDING : undefined}
            />
          ))}
        </Animated.View>
      </Animated.View>
    </ScrollView>
  );

  // TV: the focused card's details stay above the rows as they scroll
  return isTV ? (
    <View className="flex-1">
      <HomeHero mediaType={mediaType} />
      {feed}
    </View>
  ) : (
    feed
  );
};

const MediaBrowser = memo(MediaBrowserView);
MediaBrowser.displayName = 'MediaBrowser';

/** NativeTabs mounts every tab at launch, so a tab's content renders the first time it's opened and stays after. */
const LazyTab = ({ children }: { children: ReactNode }) => {
  const focused = useIsFocused();
  const [opened, setOpened] = useState(focused);
  if (focused && !opened) setOpened(true);
  return opened ? <>{children}</> : null;
};

/** A home tab: its media type's rows, built the first time the tab opens */
export const MediaTabScreen = ({ name, mediaType }: { name: string; mediaType: MediaType }) => (
  <PerfProfiler id={`${name} tab`}>
    <ThemedView testID={`${name}-screen`}>
      <LazyTab>
        <MediaBrowser mediaType={mediaType} />
      </LazyTab>
    </ThemedView>
  </PerfProfiler>
);
