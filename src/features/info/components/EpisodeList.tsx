import { ActivityIndicator, Pressable, StyleSheet, View, Text, TextProps } from 'react-native';
import { useShownWindowDimensions } from '@/hooks/useShownWindowDimensions';
import { episodeWatchHref, useInfoParams } from '@/utils/routes';
import { FlashListRef } from '@shopify/flash-list';
import React, { useRef, useState, useCallback, useContext, useMemo, memo, ReactNode } from 'react';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useIsFocused, useRouter } from 'expo-router';
import ReanimatedSwipeable, { SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { ScrollView as GestureScrollView } from 'react-native-gesture-handler';
import Animated, {
  SharedValue,
  css,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { haptics } from '@/lib/haptics';
import { create } from 'zustand';
import { useNowPlayingStore, useEpisodeDisplayStore } from '@/stores/useEpisodesStore';
import {
  episodeImage,
  episodeLabel,
  episodeNumber,
  episodeRangeLabel,
  seasonEpisodeLabel,
  episodeSeason,
  type EpisodeContext,
  type EpisodeItem,
} from '@/utils/episodes';
import { innerRadius } from '@/utils/layout';
import { isMovieType } from '@/utils/media';
import { EpisodeThumbnail } from '@/components/media/EpisodeThumbnail';
import { useWatchProgressStore } from '@/stores/useWatchProgressStore';
import { useDownloadStore } from '@/features/downloads/stores/useDownloadStore';
import { isActive } from '@/features/downloads/model';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useListJump, LIST_SHADOW_SIZE } from '@/hooks/useListJump';
import { trackPageScroll, type PageScroll } from '@/features/info/hooks/pageScroll';
import { useEpisodeList } from '@/hooks/useEpisodeList';
import { WavyAnimation } from '@/components/media/WavyAnimation';
import EpisodeActionsSheet from './EpisodeActionsSheet';
import { EpisodeDisplayMode } from '@/constants/types';
import { formatTime } from '@/utils/format';
import { isTV, tvFocusScrollProps, TV_SNAP_CENTER } from '@/utils/tv';
import { Select } from '@/components/ui/Select';
import { useProviders, useProviderStore } from '@/stores/useProviderStore';
import { List } from '@/components/ui/List';
import { HUYStack, HUXStack } from '@/components/ui/ui-primitives';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { LinearGradient } from '@/components/ui/LinearGradient';
import { ListJumpBar } from '@/components/ui/ListJumpBar';
import { ProviderEmptyState } from '@/components/ui/ListEmptyState';
import { Card, cn, ScrollShadow } from '@/components/ui/heroui';
import { Button } from '@/components/ui/Button';
import { IoniconsIcon, MaterialIconsIcon } from '@/components/ui/Icons';

const CARD_RADIUS = 16;
const CARD_PADDING = 6;

const LoadingState = () => {
  const pureBlackBackground = useCurrentTheme().isPureBlack;
  return (
    <Card className={cn('mx-4 mt-6 bg-background', pureBlackBackground && 'bg-black')}>
      <HUYStack className="items-center gap-3 px-6 py-10">
        <ActivityIndicator size="large" />
        <Text className="text-sm font-semibold text-foreground/80">Fetching episodes…</Text>
      </HUYStack>
    </Card>
  );
};

const StyledText = ({ children, ...props }: { children: ReactNode } & TextProps) => {
  return (
    <Text {...props} className="text-[10px] text-overlay-foreground">
      {children}
    </Text>
  );
};

const ListPressable = memo(
  ({
    item,
    children,
    nav,
    onOpenActions,
  }: {
    item: EpisodeItem;
    children: React.ReactNode;
    nav: EpisodeContext;
    onOpenActions: (item: EpisodeItem) => void;
  }) => {
    const router = useRouter();
    // Without an id (not on this provider) the watch screen says so
    const navigateToEpisode = useCallback(() => router.push(episodeWatchHref(item, nav)), [router, item, nav]);

    const handleLongPress = useCallback(() => {
      haptics.medium();
      onOpenActions(item);
    }, [item, onOpenActions]);

    return (
      <TVFocusWrapper
        testID="episode-row"
        onPress={navigateToEpisode}
        onLongPress={handleLongPress}
        focusScale={1}
        focusBorderRadius={CARD_RADIUS}
        containerStyle={{ marginHorizontal: 8 }}
        style={{ borderRadius: CARD_RADIUS }}
        className="my-1">
        {children}
      </TVFocusWrapper>
    );
  },
);

ListPressable.displayName = 'ListPressable';

const releaseDateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });

// The episode playing is marked while the player is open over the info screen, so it only animates in view
const NowPlayingWave = () => <WavyAnimation paused={!useIsFocused()} />;

// Rows subscribe to their own episode's progress, so a progress write re-renders one row, not the list
const EpisodeProgress = memo(({ uniqueId, isCurrent }: { uniqueId?: string; isCurrent: boolean }) => {
  const progress = useWatchProgressStore((state) => (uniqueId ? state.progresses[uniqueId] : undefined));

  if (isCurrent) return <NowPlayingWave />;
  if (progress?.isCompleted) return <IoniconsIcon name="eye-off-outline" color="white" size={15} />;
  if (progress?.currentTime && progress.progress > 0) {
    return (
      <StyledText>
        {formatTime(progress.currentTime)}/{formatTime(progress.duration)}
      </StyledText>
    );
  }
  return <IoniconsIcon name="eye-outline" color="white" size={15} />;
});

const ProgressAndAirDate = memo(({ item, isCurrent }: { item: EpisodeItem; isCurrent: boolean }) => {
  const date = item?.releaseDate ? new Date(item.releaseDate) : null;
  const isValidDate = !!date && !Number.isNaN(date.getTime());
  return (
    <HUXStack className="items-center justify-between w-full">
      <View>
        <EpisodeProgress uniqueId={item?.uniqueId as string} isCurrent={isCurrent} />
      </View>
      <StyledText>{isValidDate ? releaseDateFormat.format(date) : '—'}</StyledText>
    </HUXStack>
  );
});

EpisodeProgress.displayName = 'EpisodeProgress';
ProgressAndAirDate.displayName = 'ProgressAndAirDate';

const SwipeAction = memo(
  ({
    drag,
    uniqueId,
    backgroundColor,
  }: {
    drag: SharedValue<number>;
    uniqueId?: string;
    backgroundColor: string | undefined;
  }) => {
    const THRESHOLD = 100;
    const isCompleted = useWatchProgressStore((state) => !!(uniqueId && state.progresses[uniqueId]?.isCompleted));

    const animatedStyle = useAnimatedStyle(() => {
      const progress = Math.min(Math.abs(drag.value) / THRESHOLD, 1);
      return { transform: [{ scale: 0.9 + progress * 0.1 }], opacity: progress > 0 ? 1 : 0 };
    });

    const firstIconStyle = useAnimatedStyle(() => {
      const progress = Math.min(Math.abs(drag.value) / THRESHOLD, 1);
      const opacity = interpolate(progress, [0, 0.5], [1, 0], Extrapolation.CLAMP);
      return { opacity };
    });

    const secondIconStyle = useAnimatedStyle(() => {
      const progress = Math.min(Math.abs(drag.value) / THRESHOLD, 1);
      const opacity = interpolate(progress, [0.5, 1], [0, 1], Extrapolation.CLAMP);
      return { opacity };
    });

    return (
      <Animated.View
        style={[
          animatedStyle,
          { width: 100, justifyContent: 'center', alignItems: 'center', borderRadius: CARD_RADIUS, backgroundColor },
        ]}>
        <Animated.View
          style={[{ ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'center' }, firstIconStyle]}>
          {isCompleted ? (
            <IoniconsIcon name="eye-off-outline" color="white" size={24} />
          ) : (
            <IoniconsIcon name="eye-outline" color="white" size={24} />
          )}
        </Animated.View>

        <Animated.View
          style={[{ ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'center' }, secondIconStyle]}>
          {isCompleted ? (
            <IoniconsIcon name="eye-outline" color="white" size={24} />
          ) : (
            <IoniconsIcon name="eye-off-outline" color="white" size={24} />
          )}
        </Animated.View>
      </Animated.View>
    );
  },
);

SwipeAction.displayName = 'SwipeAction';

// A movie is its one episode, so it has no EP number to show
type EpisodeContentOptions = { isCurrent: boolean; pureBlackBackground: boolean; isMovie: boolean };

// Downloads are saved under the episode's uniqueId. Only the status is read, so progress ticks don't re-render rows
const DownloadBadge = ({ uniqueId, size }: { uniqueId?: string; size: number }) => {
  const status = useDownloadStore((state) => (uniqueId ? state.downloads[uniqueId]?.status : undefined));
  if (status === 'completed') return <IoniconsIcon name="arrow-down-circle" size={size} />;
  if (isActive(status)) return <IoniconsIcon name="cloud-download-outline" size={size} />;
  return null;
};

const EpisodeContent = ({
  item,
  displayMode,
  isCurrent,
  pureBlackBackground,
  isMovie,
}: { item: EpisodeItem; displayMode: EpisodeDisplayMode } & EpisodeContentOptions) => {
  if (displayMode === EpisodeDisplayMode.TitleOnly || displayMode === EpisodeDisplayMode.NumberOnly) {
    const titleOnly = displayMode === EpisodeDisplayMode.TitleOnly;
    return (
      <HUYStack
        className={cn('flex-1 gap-2 bg-background p-3 shadow-md', pureBlackBackground && 'bg-black')}
        style={{ borderRadius: CARD_RADIUS }}>
        <HUXStack className="flex-1 items-center justify-between gap-2">
          <Text className="flex-1 text-base font-semibold text-foreground" numberOfLines={titleOnly ? 2 : 1}>
            {titleOnly || isMovie ? item.title : episodeLabel(episodeNumber(item))}
          </Text>
          <HUXStack className="flex-row items-center gap-1 ml-auto">
            <DownloadBadge uniqueId={item?.uniqueId} size={18} />
            <MaterialIconsIcon name="closed-caption-off" size={18} />
            {item?.isDubbed ? <IoniconsIcon name="mic" size={18} /> : null}
          </HUXStack>
        </HUXStack>
        <ProgressAndAirDate item={item} isCurrent={isCurrent} />
      </HUYStack>
    );
  }
  return (
    <Card
      className={cn(
        'flex-row gap-3 overflow-hidden bg-background shadow-md border-0',
        pureBlackBackground && 'bg-black',
        isCurrent && 'border-2 border-default',
      )}
      style={{ borderRadius: CARD_RADIUS, padding: CARD_PADDING }}>
      <EpisodeThumbnail
        image={episodeImage(item)}
        label={isMovie ? undefined : episodeLabel(episodeNumber(item))}
        uniqueId={item?.uniqueId}
        width={160}
        height={107}
        radius={innerRadius(CARD_RADIUS, CARD_PADDING)}
      />
      <HUYStack className="flex-1 justify-between gap-2 px-2 ">
        <Card.Header className="flex-row">
          <HUXStack className="flex-1 items-center justify-between gap-2">
            <Card.Title className="w-4/5" numberOfLines={1}>
              {item.title}
            </Card.Title>
            <HUXStack className="items-center gap-1">
              <DownloadBadge uniqueId={item?.uniqueId} size={14} />
              <MaterialIconsIcon name="closed-caption-off" size={12} />
              {item?.isDubbed ? <IoniconsIcon name="mic" size={12} /> : null}
            </HUXStack>
          </HUXStack>
        </Card.Header>

        <Card.Description className="text-xs text-foreground/85" numberOfLines={3}>
          {item?.description}
        </Card.Description>
        <Card.Footer>
          <HUXStack className="items-center justify-between">
            <ProgressAndAirDate item={item} isCurrent={isCurrent} />
          </HUXStack>
        </Card.Footer>
      </HUYStack>
    </Card>
  );
};

// Marks the row a jump landed on: the border blinks three times. A CSS animation, so it runs on the UI thread
const PULSE_MS = 600;
const PULSE_TIMES = 3;

const episodeKey = (item: EpisodeItem) => item.id ?? item.uniqueId ?? String(episodeNumber(item));

// The row a jump landed on, by list key; `at` remounts the border so the same row can blink again
const usePulseStore = create<{ key: string | null; at: number }>(() => ({ key: null, at: 0 }));

const PulseBorder = () => {
  const accent = useCurrentTheme()?.accent;
  return <Animated.View pointerEvents="none" style={[pulseStyles.border, { borderColor: accent }]} />;
};

interface EpisodeRowProps {
  item: EpisodeItem;
  displayMode: EpisodeDisplayMode;
  isMovie: boolean;
  nav: EpisodeContext;
  actionColor?: string;
  onToggleComplete: (item: EpisodeItem) => void;
  onOpenActions: (item: EpisodeItem) => void;
}

// Each row selects whether it's the current episode, so the list's own re-renders skip the rows
const EpisodeRow = memo(
  ({ item, displayMode, isMovie, nav, actionColor, onToggleComplete, onOpenActions }: EpisodeRowProps) => {
    const isCurrent = useNowPlayingStore((state) => !!item?.uniqueId && state.currentUniqueId === item.uniqueId);
    const pulse = usePulseStore((state) => (state.key === episodeKey(item) ? state.at : 0));
    const pureBlackBackground = useCurrentTheme().isPureBlack;
    const swipeableRef = useRef<SwipeableMethods | null>(null);

    const row = (
      <View scrollSnapAlign={TV_SNAP_CENTER}>
        <ListPressable item={item} nav={nav} onOpenActions={onOpenActions}>
          <EpisodeContent
            item={item}
            displayMode={displayMode}
            isCurrent={isCurrent}
            pureBlackBackground={pureBlackBackground}
            isMovie={isMovie}
          />
        </ListPressable>
        {pulse ? <PulseBorder key={pulse} /> : null}
      </View>
    );
    if (isTV) return row;

    return (
      <ReanimatedSwipeable
        ref={swipeableRef}
        friction={2}
        enableTrackpadTwoFingerGesture
        rightThreshold={40}
        onSwipeableOpen={() => {
          onToggleComplete(item);
          swipeableRef.current?.close();
        }}
        onSwipeableWillOpen={haptics.light}
        onSwipeableWillClose={haptics.light}
        renderRightActions={(_progress, drag) => (
          <SwipeAction drag={drag} uniqueId={item?.uniqueId as string} backgroundColor={actionColor} />
        )}>
        {row}
      </ReanimatedSwipeable>
    );
  },
);
EpisodeRow.displayName = 'EpisodeRow';

interface EpisodeListProps {
  /** Rendered above the episode controls, inside the list, so it scrolls with the episodes. */
  header?: ReactNode;
  /** Rendered after the episode window */
  footer?: ReactNode;
  scroll: PageScroll;
}

// Info screen: episodes scroll inside a window of 3-5 full rows, sized to the screen, so the page around them stays put
const EPISODE_ROW_HEIGHT = 131;
const WINDOW_MIN_ROWS = 3;
const WINDOW_MAX_ROWS = 5;
// Room for the controls row and the margins around the window
const WINDOW_CHROME = 120;

const EpisodeListView = ({ header, footer, scroll }: EpisodeListProps) => {
  const { mediaType, type, id, episode: sharedEpisode, season: sharedSeason } = useInfoParams();
  const isMovie = isMovieType(type);
  const { height: screenHeight } = useShownWindowDimensions();
  const windowRows = Math.max(
    WINDOW_MIN_ROWS,
    Math.min(WINDOW_MAX_ROWS, Math.floor((screenHeight - WINDOW_CHROME) / EPISODE_ROW_HEIGHT)),
  );
  const currentTheme = useCurrentTheme();
  const flashListRef = useRef<FlashListRef<EpisodeItem>>(null);
  const pageRef = useRef<React.ComponentRef<typeof Animated.ScrollView>>(null);
  const windowTopRef = useRef(0);
  // The info screen's header floats over the page, so scrolls stop below it
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const onPageScroll = useAnimatedScrollHandler((event) => trackPageScroll(scroll, event));
  const setProvider = useProviderStore((state) => state.setProvider);
  const { episodes, context: nav, movieSeasons, activeSeason, setSeason, isLoading, error, refetch } = useEpisodeList();
  const providers = useProviders();

  const currentUniqueId = useNowPlayingStore((state) => state.currentUniqueId);
  const displayMode = useEpisodeDisplayStore((state) => state.displayMode);
  const setDisplayMode = useEpisodeDisplayStore((state) => state.setDisplayMode);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [selectedEpisode, setSelectedEpisode] = useState<EpisodeItem | null>(null);

  const {
    listProps,
    ranges: episodeRanges,
    rangeValue,
    jumpToRange,
    resetScroll,
    jumpBar,
  } = useListJump({ items: episodes, listRef: flashListRef, rangeLabel: episodeRangeLabel });

  // Every season's episodes in order, so "Continue" can point past the end of the season on screen
  const shownSeason = movieSeasons ? activeSeason : 0;
  const continueEntries = useMemo(() => {
    const seasons: EpisodeItem[][] = movieSeasons ? movieSeasons.map((season) => season.episodes ?? []) : [episodes];
    return seasons.flatMap((seasonEpisodes, season) =>
      seasonEpisodes.map((episode, index) => ({ episode, season, index })),
    );
  }, [movieSeasons, episodes]);

  // Where "Continue" points: the episode being watched, else the furthest one with progress, or the one after it if
  // that one is finished. No chip without progress, or once the last episode is finished.
  const continueIndex = useWatchProgressStore(
    useCallback(
      ({ progresses }) => {
        const uniqueIdAt = (index: number) => continueEntries[index].episode.uniqueId as string;
        let index = continueEntries.findIndex(({ episode }) => episode.uniqueId === currentUniqueId);
        if (index < 0) {
          index = continueEntries.length - 1;
          while (index >= 0 && !progresses[uniqueIdAt(index)]) index--;
        }
        if (index < 0) return -1;
        if (!progresses[uniqueIdAt(index)]?.isCompleted) return index;
        return index < continueEntries.length - 1 ? index + 1 : -1;
      },
      [continueEntries, currentUniqueId],
    ),
  );
  // A shared link's episode, which the chip points at instead of the one being watched
  const sharedIndex = useMemo(() => {
    if (!sharedEpisode) return -1;
    return continueEntries.findIndex(
      ({ episode, season }) =>
        String(episodeNumber(episode)) === sharedEpisode &&
        (!sharedSeason || String(episodeSeason(episode) ?? season + 1) === sharedSeason),
    );
  }, [sharedEpisode, sharedSeason, continueEntries]);
  const targetIndex = sharedIndex >= 0 ? sharedIndex : continueIndex;
  const continueTarget = targetIndex >= 0 ? continueEntries[targetIndex] : undefined;

  // Set when "Continue" switches season, and scrolled to once that season's rows are laid out
  const pendingScrollRef = useRef<{ season: number; index: number } | null>(null);
  // Far into a long list the scroll is aimed with estimated row heights; once there the rows are measured, so a
  // second, short scroll settles on the episode
  const pulseTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const scrollToEpisode = (index: number) => {
    const target = episodes[index];
    // The window may be below the fold, e.g. when a shared link opens the screen
    pageRef.current?.scrollTo({ y: Math.max(0, windowTopRef.current - headerHeight), animated: true });
    const scroll = () => flashListRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.3 });
    scroll()
      ?.then(scroll)
      .then(() => {
        if (!target) return;
        usePulseStore.setState({ key: episodeKey(target), at: Date.now() });
        // Cleared afterwards, so a recycled row scrolled back into view doesn't blink again
        clearTimeout(pulseTimerRef.current);
        pulseTimerRef.current = setTimeout(() => usePulseStore.setState({ key: null }), PULSE_MS * PULSE_TIMES);
      });
  };
  const scrollToContinue = () => {
    if (!continueTarget) return;
    if (continueTarget.season === shownSeason) {
      scrollToEpisode(continueTarget.index);
      return;
    }
    pendingScrollRef.current = { season: continueTarget.season, index: continueTarget.index };
    setSeason(continueTarget.season);
  };
  const scrollToPending = () => {
    const pending = pendingScrollRef.current;
    if (!pending || pending.season !== shownSeason || pending.index >= episodes.length) return;
    pendingScrollRef.current = null;
    scrollToEpisode(pending.index);
  };
  // A shared link opens at its episode: once per link, as soon as the list has rows to scroll
  const sharedJumpKey = sharedIndex >= 0 ? `${id}|${sharedSeason ?? ''}|${sharedEpisode}` : null;
  const jumpedToSharedRef = useRef<string | null>(null);
  const onListLayout = () => {
    if (sharedJumpKey && jumpedToSharedRef.current !== sharedJumpKey && episodes.length > 0) {
      jumpedToSharedRef.current = sharedJumpKey;
      scrollToContinue();
      return;
    }
    scrollToPending();
  };

  const handleProviderChange = useCallback(
    (value: string) => {
      setProvider(mediaType, value);
    },
    [mediaType, setProvider],
  );

  const handleToggleComplete = useCallback((item: EpisodeItem) => {
    if (!item?.uniqueId) return;
    useWatchProgressStore.getState().toggleWatched(item.uniqueId);
    haptics.success();
  }, []);

  const openActions = useCallback((item: EpisodeItem) => {
    setSelectedEpisode(item);
    setSheetOpen(true);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: EpisodeItem }) => (
      <EpisodeRow
        item={item}
        displayMode={displayMode}
        isMovie={isMovie}
        nav={nav}
        actionColor={currentTheme.default}
        onToggleComplete={handleToggleComplete}
        onOpenActions={openActions}
      />
    ),
    [displayMode, isMovie, nav, currentTheme.default, handleToggleComplete, openActions],
  );

  const controls = (
    <HUXStack className="w-full flex-wrap items-center justify-center gap-5 px-4 py-2">
      <Select
        testID="episode-provider-select"
        SelectItem={providers[mediaType]}
        SelectLabel="Provider"
        value={nav.provider}
        onValueChange={handleProviderChange}
      />
      {movieSeasons && !isMovie && (
        <Select
          testID="episode-season-select"
          SelectItem={
            movieSeasons?.map((_: any, index: number): { name: string; value: string } => ({
              name: `Season ${index + 1}`,
              value: String(index),
            })) || []
          }
          SelectLabel="Season"
          value={String(activeSeason)}
          onValueChange={(value: string) => {
            setSeason(Number(value));
          }}
        />
      )}
      {episodeRanges.length > 0 && (
        <Select
          testID="episode-range-select"
          SelectItem={episodeRanges}
          SelectLabel="Episodes"
          value={rangeValue}
          onValueChange={jumpToRange}
        />
      )}
      <Pressable
        testID="episode-display-toggle"
        accessibilityRole="button"
        accessibilityLabel={
          displayMode === EpisodeDisplayMode.FullMetadata
            ? 'Show titles only'
            : displayMode === EpisodeDisplayMode.TitleOnly
              ? 'Show numbers only'
              : 'Show full details'
        }
        onPress={() => {
          setDisplayMode(
            displayMode === EpisodeDisplayMode.FullMetadata
              ? EpisodeDisplayMode.TitleOnly
              : displayMode === EpisodeDisplayMode.TitleOnly
                ? EpisodeDisplayMode.NumberOnly
                : EpisodeDisplayMode.FullMetadata,
          );
          // The new display mode remounts the list at the top
          resetScroll();
        }}>
        {displayMode === EpisodeDisplayMode.FullMetadata ? (
          <IoniconsIcon name="list" />
        ) : displayMode === EpisodeDisplayMode.TitleOnly ? (
          <MaterialIconsIcon name="format-list-numbered" />
        ) : (
          <IoniconsIcon name="image-outline" />
        )}
      </Pressable>
      {continueTarget && (
        // TV: the screen opens on it, the action a viewer most likely came for
        <Button
          testID="episode-continue"
          variant="secondary"
          size="sm"
          onPress={scrollToContinue}
          hasTVPreferredFocus={isTV}>
          <IoniconsIcon name="play" size={14} color={currentTheme?.foreground} />
          <Button.Label>
            {`${sharedIndex >= 0 ? 'Shared' : 'Continue'} · ${seasonEpisodeLabel(continueTarget.season === shownSeason ? undefined : continueTarget.season + 1, episodeNumber(continueTarget.episode))}`}
          </Button.Label>
        </Button>
      )}
    </HUXStack>
  );

  const list = (
    <List<EpisodeItem>
      testID="episode-list"
      ref={flashListRef}
      {...listProps}
      {...tvFocusScrollProps(0)}
      onCommitLayoutEffect={onListLayout}
      // No blank space after the last row inside the TV window
      ListFooterComponent={null}
      // Android: lets the window scroll inside the page by touch
      nestedScrollEnabled
      // Its scroll cancels the rows' swipe; with RN's ScrollView a flick drifting sideways woke the swipe, which
      // took the touch and stopped the scroll and its fling
      renderScrollComponent={GestureScrollView}
      data={isLoading ? [] : episodes}
      // Rendered inside the list so `header` stays visible
      ListEmptyComponent={
        isLoading ? (
          <LoadingState />
        ) : (
          <ProviderEmptyState
            providers={providers[mediaType]}
            provider={nav.provider}
            error={error}
            onRetry={() => refetch()}
            onProviderChange={handleProviderChange}
            itemsLabel="episodes"
          />
        )
      }
      keyExtractor={episodeKey}
      renderItem={renderItem}
    />
  );

  const sheet = (
    <EpisodeActionsSheet open={sheetOpen} onOpenChange={setSheetOpen} episode={selectedEpisode} context={nav} />
  );

  // The page scrolls; the episodes scroll inside a window with fades at its edges
  return (
    <>
      <Animated.ScrollView
        ref={pageRef}
        className="flex-1"
        onScroll={onPageScroll}
        showsVerticalScrollIndicator={false}
        {...tvFocusScrollProps(16 + headerHeight)}>
        {header}
        {/* TV: focus entering the controls or an episode lines both up at the top of the screen */}
        <View
          scrollSnapAlign={isTV ? 'start' : undefined}
          onLayout={(event) => {
            windowTopRef.current = event.nativeEvent.layout.y;
          }}>
          {controls}
          {/* A failing provider leaves TMDB's episodes listed without its ids; say why they won't play */}
          {!!error && episodes.length > 0 && (
            <ProviderEmptyState
              providers={providers[mediaType]}
              provider={nav.provider}
              error={error}
              onRetry={() => refetch()}
              onProviderChange={handleProviderChange}
              itemsLabel="episodes"
            />
          )}
          <View className="px-2" style={{ height: windowRows * EPISODE_ROW_HEIGHT }}>
            <ScrollShadow
              key={displayMode}
              className="flex-1"
              size={LIST_SHADOW_SIZE}
              color={currentTheme.screenBackground}
              LinearGradientComponent={LinearGradient}>
              {list}
            </ScrollShadow>
            {/* Back to top over the window; the range picker is in the controls above it */}
            <ListJumpBar {...jumpBar} bottom={12} />
          </View>
        </View>
        {footer}
        <View className="h-8" />
      </Animated.ScrollView>
      {sheet}
    </>
  );
};

// Over the card, which sits inside the row's my-1
const pulseStyles = css.create({
  border: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 4,
    bottom: 4,
    borderWidth: 2,
    borderRadius: CARD_RADIUS,
    opacity: 0,
    animationName: css.keyframes({ from: { opacity: 0 }, '50%': { opacity: 1 }, to: { opacity: 0 } }),
    animationDuration: PULSE_MS,
    animationIterationCount: PULSE_TIMES,
    animationTimingFunction: 'ease-in-out',
  },
});

export const EpisodeList = memo(EpisodeListView);
EpisodeList.displayName = 'EpisodeList';
