import React, { memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import { FlashList, type FlashListRef, type ViewToken } from '@shopify/flash-list';
import { ScrollView as GestureScrollView } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useMediaInfo } from '@/api/infoQueries';
import { MenuChip } from '@/components/native/menu/MenuChip';
import { Button } from '@/components/ui/Button';
import { IoniconsIcon } from '@/components/ui/Icons';
import { ListEmptyState, ProviderEmptyState } from '@/components/ui/ListEmptyState';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { MediaType } from '@/constants/types';
import { useDownloadStore } from '@/features/downloads/stores/useDownloadStore';
import { continueLabel, useContinueTarget, useWatchedCount } from '@/features/info/hooks/useContinueTarget';
import { trackPageScroll, type PageScroll } from '@/features/info/hooks/pageScroll';
import { useEpisodeFilterStore, useEpisodeFiltersActive } from '@/features/info/stores/useEpisodeFilterStore';
import { useEpisodeSelectionStore, useIsSelecting } from '@/features/info/stores/useEpisodeSelectionStore';
import { episodeKey } from '@/features/info/hooks/useSelectionActions';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useEpisodeList } from '@/hooks/useEpisodeList';
import { useProviders, useProviderStore } from '@/stores/useProviderStore';
import { useWatchProgressStore } from '@/stores/useWatchProgressStore';
import { episodeNumber, type EpisodeItem } from '@/utils/episodes';
import { isMovieType, nextAiringTime } from '@/utils/media';
import { episodeWatchHref, useInfoParams } from '@/utils/routes';
import { isTV, tvFocusScrollProps } from '@/utils/tv';
import { AboutTab } from './AboutTab';
import EpisodeActionsSheet from './EpisodeActionsSheet';
import { EpisodeFilterSheet } from './EpisodeFilterSheet';
import { EpisodeRow, PULSE_MS, PULSE_TIMES, usePulseStore } from './EpisodeRow';
import { EpisodeScrubber } from './EpisodeScrubber';
import { EpisodeSelectionBars } from './EpisodeSelectionBars';
import { EpisodeStrip } from './EpisodeStrip';
import { RANGE_SIZE, useEpisodeRanges, type EpisodeRange } from '@/features/info/hooks/useEpisodeRanges';
import { GoToEpisodeSheet } from './GoToEpisodeSheet';
import { InfoHeader } from './InfoHeader';

type Tab = 'episodes' | 'about';
type Row =
  | { kind: 'strip' }
  | { kind: 'episode'; item: EpisodeItem }
  | { kind: 'upcoming' }
  | { kind: 'loading' }
  | { kind: 'failed' }
  | { kind: 'warning' }
  | { kind: 'no-match' }
  | { kind: 'about' };

const AnimatedFlashList = Animated.createAnimatedComponent(FlashList) as unknown as typeof FlashList;

const NO_RANGES: EpisodeRange[] = [];
// Lists longer than this get the search field (a show's season is short enough to scroll)
const SEARCH_MIN = 30;
// Lists this long get the fast-scroll thumb
const SCRUBBER_MIN = 50;
const airingFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

/** The episodes the filters leave, in the chosen order, then those matching the search */
const useShownEpisodes = (episodes: EpisodeItem[], query: string) => {
  const { unwatchedOnly, downloadedOnly, filler, order } = useEpisodeFilterStore();
  // As strings, so progress saves and download ticks don't re-filter unless the answer changes
  const watchedKey = useWatchProgressStore((state) =>
    unwatchedOnly
      ? episodes.map(({ uniqueId }) => (uniqueId && state.progresses[uniqueId]?.isCompleted ? 1 : 0)).join('')
      : '',
  );
  const downloadedKey = useDownloadStore((state) =>
    downloadedOnly
      ? episodes.map(({ uniqueId }) => (uniqueId && state.downloads[uniqueId]?.status === 'completed' ? 1 : 0)).join('')
      : '',
  );

  return useMemo(() => {
    const term = query.trim().toLowerCase();
    const shown = episodes.filter((episode, index) => {
      if (unwatchedOnly && watchedKey[index] === '1') return false;
      if (downloadedOnly && downloadedKey[index] !== '1') return false;
      const isFiller = !!(episode as { isFiller?: boolean }).isFiller;
      if ((filler === 'hide' && isFiller) || (filler === 'only' && !isFiller)) return false;
      return (
        !term || String(episodeNumber(episode) ?? '').startsWith(term) || !!episode.title?.toLowerCase().includes(term)
      );
    });
    return order === 'newest' ? shown.reverse() : shown;
  }, [episodes, query, unwatchedOnly, downloadedOnly, filler, order, watchedKey, downloadedKey]);
};

/** The info page: the header, then Episodes and About tabs in one scrolling list, the strip pinned under the bar */
const InfoPageView = ({ scroll }: { scroll: PageScroll }) => {
  const router = useRouter();
  const { mediaType, type } = useInfoParams();
  const isMovie = isMovieType(type);
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const theme = useCurrentTheme();
  const { data } = useMediaInfo();
  const { episodes, context: nav, movieSeasons, activeSeason, setSeason, isLoading, error, refetch } = useEpisodeList();
  const providers = useProviders();
  const setProvider = useProviderStore((state) => state.setProvider);
  const { target, sharedKey } = useContinueTarget({ episodes, movieSeasons });
  const watched = useWatchedCount(episodes);
  const filtersActive = useEpisodeFiltersActive();
  const rowsSetting = useEpisodeFilterStore((state) => state.rows);
  const order = useEpisodeFilterStore((state) => state.order);
  const selecting = useIsSelecting();

  const [tab, setTab] = useState<Tab>('episodes');
  const [now] = useState(() => Date.now());
  const [query, setQuery] = useState('');
  const [rangeIndex, setRangeIndex] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [goToOpen, setGoToOpen] = useState(false);
  const [sheet, setSheet] = useState<{ open: boolean; episode: EpisodeItem | null; startAt?: 'download' }>({
    open: false,
    episode: null,
  });
  // The header has scrolled under the bar: the strip pins below it and "Continue" floats over the episodes
  const [pinned, setPinned] = useState(false);
  // TV's first focus waits for the list to be drawn: FlashList replaces what it renders on its first pass
  const [drawn, setDrawn] = useState(false);
  const listRef = useRef<FlashListRef<Row>>(null);
  const savedRowRef = useRef<number | null>(null);
  // Where the header ends and the strip begins, and how tall the pinned strip is
  const headerBottom = useSharedValue(0);
  const pinnedAt = useDerivedValue(() => headerBottom.get() - headerHeight);
  const [stripHeight, setStripHeight] = useState(0);

  // TV shows list their episodes with stills, as the board does; anime keep to compact numbered rows
  const defaultRows = mediaType === MediaType.MOVIE ? 'thumbnails' : 'compact';
  const thumbnails = (rowsSetting ?? defaultRows) === 'thumbnails';
  const showDuration = data?.duration ? Number(data.duration) : undefined;
  const hasSeasons = !!movieSeasons && !isMovie && movieSeasons.length > 1;
  const shownEpisodes = useShownEpisodes(episodes, query);
  // A show counts every season's episodes; its strip says when the season shown aired
  const totalEpisodes = hasSeasons
    ? movieSeasons!.reduce((sum, season) => sum + (season.episodes?.length ?? 0), 0)
    : undefined;
  const seasonPeriod = useMemo(() => {
    if (!hasSeasons) return undefined;
    const years = episodes
      .map((episode) => (episode.releaseDate ? new Date(episode.releaseDate).getFullYear() : NaN))
      .filter((year) => !Number.isNaN(year));
    if (!years.length) return undefined;
    const [first, last] = [Math.min(...years), Math.max(...years)];
    return first === last ? String(first) : `${first}–${last}`;
  }, [hasSeasons, episodes]);
  const listsAll = shownEpisodes.length === episodes.length && order === 'oldest';

  // Every range, for the "Go to episode" sheet; the strip's chips only while the list shows every episode in order
  const allRanges = useEpisodeRanges(episodes);
  const ranges = listsAll ? allRanges : NO_RANGES;

  const nextAiring = mediaType === MediaType.ANIME ? nextAiringTime(data) : undefined;
  const rows = useMemo<Row[]>(() => {
    // A film has no episodes to list: the page is its header and its details
    if (isMovie) return [{ kind: 'about' }];
    const list: Row[] = [{ kind: 'strip' }];
    if (tab === 'about') return [...list, { kind: 'about' }];
    if (error && episodes.length) list.push({ kind: 'warning' });
    if (isLoading) return [...list, { kind: 'loading' }];
    if (!episodes.length) return [...list, { kind: 'failed' }];
    if (!shownEpisodes.length) return [...list, { kind: 'no-match' }];
    for (const item of shownEpisodes) list.push({ kind: 'episode', item });
    if (nextAiring && listsAll) list.push({ kind: 'upcoming' });
    return list;
  }, [isMovie, tab, error, episodes.length, isLoading, shownEpisodes, nextAiring, listsAll]);

  // A long press starts a selection, or while selecting selects everything up to the row pressed
  const longPressRow = useCallback(
    (episode: EpisodeItem) => {
      const selection = useEpisodeSelectionStore.getState();
      const keys = shownEpisodes.map(episodeKey);
      if (selection.selected) selection.extend(episodeKey(episode), keys);
      else selection.start(episodeKey(episode), keys);
    },
    [shownEpisodes],
  );
  // "More" in the selection's toolbar (in the native header on iOS) opens that episode's actions
  useEffect(
    () =>
      useEpisodeSelectionStore.subscribe(({ moreKey }) => {
        if (!moreKey) return;
        useEpisodeSelectionStore.getState().clearMore();
        const episode = episodes.find((item) => episodeKey(item) === moreKey);
        if (episode) setSheet({ open: true, episode });
      }),
    [episodes],
  );
  // The player turns the window to landscape over this page, which lays its rows out again and moves the list
  // without a scroll event: keep the row the viewer was at, and go back to it (which refreshes the page's scroll)
  useFocusEffect(
    useCallback(() => {
      const list = listRef.current;
      const saved = savedRowRef.current;
      if (list && saved !== null) {
        savedRowRef.current = null;
        requestAnimationFrame(() => list.scrollToIndex({ index: saved, animated: false }));
      }
      return () => {
        const first = listRef.current?.getFirstVisibleIndex() ?? -1;
        // Still on the header, the list is where it was left
        savedRowRef.current = first > 0 ? first : null;
      };
    }, []),
  );
  // The selection is the page's: it ends with it
  useEffect(() => () => useEpisodeSelectionStore.getState().clear(), []);
  const openDownload = useCallback(
    (episode: EpisodeItem) => setSheet({ open: true, episode, startAt: 'download' }),
    [],
  );

  // An episode's row, scrolled to just below the pinned strip. Far into a long list the first scroll is aimed with
  // estimated heights; once there the rows are measured, so a second, short scroll settles on it.
  const pulseTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const scrollToEpisode = useCallback(
    (episode: EpisodeItem, { pulse = true }: { pulse?: boolean } = {}) => {
      const index = rows.findIndex((row) => row.kind === 'episode' && row.item === episode);
      if (index < 0) return;
      // FlashList's viewOffset scrolls further when positive: negative leaves room for the bar and the strip
      const scrollTo = () =>
        listRef.current?.scrollToIndex({ index, animated: true, viewOffset: -(headerHeight + stripHeight) });
      scrollTo()
        ?.then(scrollTo)
        .then(() => {
          if (!pulse) return;
          usePulseStore.setState({ key: episodeKey(episode), at: Date.now() });
          clearTimeout(pulseTimerRef.current);
          pulseTimerRef.current = setTimeout(() => usePulseStore.setState({ key: null }), PULSE_MS * PULSE_TIMES);
        });
    },
    [rows, headerHeight, stripHeight],
  );

  // With the strip pinned, a new tab starts at its top rather than wherever the old one was scrolled to. Scrolled
  // once the new rows are laid out: until a row is measured the list is estimated short, and an offset past that is
  // clamped
  const pinAfterLayoutRef = useRef<number | null>(null);
  const pinTabs = () => {
    const offset = pinAfterLayoutRef.current;
    if (offset === null) return;
    pinAfterLayoutRef.current = null;
    // A frame later, once the list has taken the new row's height as its content size
    requestAnimationFrame(() => listRef.current?.scrollToOffset({ offset, animated: false }));
  };
  const changeTab = (next: Tab) => {
    const pinnedAt = headerBottom.get() - headerHeight;
    pinAfterLayoutRef.current = scroll.y.get() > pinnedAt ? pinnedAt : null;
    setTab(next);
  };

  // A shared link opens at its episode, once, as soon as the list has its rows; a target in another season switches
  // to that season first
  const jumpedRef = useRef<string | null>(null);
  const onListLayout = () => {
    // The episodes' estimated height already reaches the pinned offset; the About tab pins once it's measured
    if (pinAfterLayoutRef.current !== null && tab === 'episodes') pinTabs();
    if (!sharedKey || jumpedRef.current === sharedKey || !target || !episodes.length) return;
    if (hasSeasons && target.season !== activeSeason) {
      setSeason(target.season);
      return;
    }
    jumpedRef.current = sharedKey;
    scrollToEpisode(target.episode);
  };

  // Return in the search with an episode's number goes to it, rather than leaving one row listed
  const submitQuery = () => {
    const number = query.trim();
    const episode = /^\d+$/.test(number) && episodes.find((item) => String(episodeNumber(item)) === number);
    if (!episode) return;
    setQuery('');
    requestAnimationFrame(() => scrollToEpisode(episode));
  };

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken<Row>[] }) => {
      if (!ranges.length) return;
      const first = viewableItems.find(({ item }) => item.kind === 'episode')?.item;
      if (first?.kind !== 'episode') return;
      const index = episodes.indexOf(first.item);
      if (index >= 0) setRangeIndex(Math.floor(index / RANGE_SIZE));
    },
    [ranges.length, episodes],
  );

  // The fast-scroll thumb moves the list without animating, the row under the strip being the one it names
  const firstEpisodeRow = rows.findIndex((row) => row.kind === 'episode');
  const scrubTo = (index: number) => {
    if (firstEpisodeRow < 0) return;
    listRef.current?.scrollToIndex({
      index: firstEpisodeRow + index,
      animated: false,
      viewOffset: -(headerHeight + stripHeight),
    });
  };
  const goTo = (episode: EpisodeItem) => {
    setQuery('');
    requestAnimationFrame(() => scrollToEpisode(episode));
  };

  const onScroll = useAnimatedScrollHandler((event) => trackPageScroll(scroll, event));
  const isPinned = () => {
    'worklet';
    return headerBottom.get() > 0 && scroll.y.get() >= headerBottom.get() - headerHeight;
  };
  useAnimatedReaction(isPinned, (now, before) => {
    if (now !== before) scheduleOnRN(setPinned, now);
  });
  // The pinned strip shows on the UI thread, in step with the scroll; React only switches its touches on
  const pinnedStripStyle = useAnimatedStyle(() => ({ opacity: isPinned() ? 1 : 0 }));

  const source = (
    <MenuChip
      testID="episode-provider-select"
      title="Source"
      look="link"
      options={providers[mediaType].map(({ name, value }) => ({ label: name, value }))}
      value={nav.provider}
      onChange={(value) => setProvider(mediaType, value)}
    />
  );

  const strip = (
    <EpisodeStrip
      tab={tab}
      onTabChange={changeTab}
      episodes={episodes}
      total={totalEpisodes}
      controls={
        tab === 'episodes'
          ? {
              query,
              onQueryChange: setQuery,
              onQuerySubmit: submitQuery,
              filtersActive,
              onOpenFilters: () => setFiltersOpen(true),
              watched,
              source,
              searchable: episodes.length > SEARCH_MIN,
              period: seasonPeriod,
              seasons: hasSeasons
                ? movieSeasons!.map((season, index) => ({
                    label: `${index === activeSeason ? 'Season ' : 'S'}${index + 1}${season.episodes?.length ? ` · ${season.episodes.length}` : ''}`,
                    selected: index === activeSeason,
                    onPress: () => setSeason(index),
                  }))
                : undefined,
              ranges,
              rangeIndex,
              onPickRange: (range) => {
                const first = episodes[range.start];
                if (first) scrollToEpisode(first, { pulse: false });
              },
            }
          : undefined
      }
    />
  );

  const providerState = (
    <ProviderEmptyState
      providers={providers[mediaType]}
      provider={nav.provider}
      error={error}
      onRetry={() => refetch()}
      onProviderChange={(value) => setProvider(mediaType, value)}
      itemsLabel="episodes"
    />
  );

  const renderItem = ({ item: row }: { item: Row }) => {
    switch (row.kind) {
      case 'strip':
        return strip;
      case 'episode':
        return (
          <EpisodeRow
            item={row.item}
            nav={nav}
            thumbnails={thumbnails}
            isMovie={isMovie}
            isUpNext={!!target && target.episode === row.item}
            duration={showDuration}
            now={now}
            onLongPress={longPressRow}
            onDownload={openDownload}
          />
        );
      case 'upcoming': {
        const next = (data?.nextAiringEpisode as { episode?: number } | undefined)?.episode;
        return (
          <HUXStack className="min-h-[72px] items-center gap-3 px-4 py-2.5">
            <Text className="w-[52px] text-[15px] font-semibold text-subtle">{next ?? ''}</Text>
            <HUYStack className="flex-1 gap-[3px]">
              <Text className="text-[15px] font-medium text-muted">Airs {airingFormat.format(nextAiring!)}</Text>
            </HUYStack>
          </HUXStack>
        );
      }
      case 'loading':
        return (
          <HUYStack className="items-center gap-3 py-10">
            <ActivityIndicator color={theme.muted} />
            <Text className="text-sm text-muted">Fetching episodes…</Text>
          </HUYStack>
        );
      case 'failed':
      case 'warning':
        return <View className="px-4 pt-3">{providerState}</View>;
      case 'no-match':
        return (
          <ListEmptyState
            icon="search-outline"
            title={query ? `No episode matches “${query}”` : 'No episodes with these filters'}>
            {filtersActive && (
              <Button
                testID="episode-filter-clear"
                size="sm"
                variant="ghost"
                onPress={useEpisodeFilterStore.getState().reset}>
                <Button.Label className="text-accent">Clear filters</Button.Label>
              </Button>
            )}
          </ListEmptyState>
        );
      case 'about':
        return (
          <View onLayout={pinTabs}>
            <AboutTab />
          </View>
        );
    }
  };

  return (
    <>
      <AnimatedFlashList
        ref={listRef}
        testID="info-page"
        data={rows}
        renderItem={renderItem}
        keyExtractor={(row) => (row.kind === 'episode' ? episodeKey(row.item) : row.kind)}
        getItemType={(row) => row.kind}
        ListHeaderComponent={
          <View onLayout={(event) => headerBottom.set(event.nativeEvent.layout.height)}>
            <InfoHeader
              onDownload={openDownload}
              focusPlay={drawn}
              afterActions={
                isMovie && (
                  <HUXStack className="items-center gap-2 rounded-xl bg-surface-tertiary pl-3">
                    <View className="size-2 rounded-full bg-success" />
                    <Text className="flex-1 text-[13px] text-muted">Plays from</Text>
                    {source}
                  </HUXStack>
                )
              }
            />
          </View>
        }
        ListFooterComponent={<View className="h-28" />}
        onScroll={onScroll}
        onViewableItemsChanged={onViewableItemsChanged}
        onCommitLayoutEffect={onListLayout}
        onLoad={isTV ? () => setDrawn(true) : undefined}
        // Its anchoring would hold a row in place as a tab or a season replaces them; the page scrolls itself instead
        maintainVisibleContentPosition={{ disabled: true }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        // Its scroll cancels the rows' swipe; with React Native's a flick drifting sideways woke the swipe
        renderScrollComponent={GestureScrollView}
        removeClippedSubviews={isTV ? false : undefined}
        {...tvFocusScrollProps(16 + headerHeight + stripHeight)}
      />
      {/* FlashList's sticky headers also shift the row by their offset before it pins, so the strip pins by hand,
          below the bar, which is solid by then on both platforms */}
      {!isMovie && (
        <Animated.View
          pointerEvents={pinned ? 'box-none' : 'none'}
          onLayout={(event) => setStripHeight(event.nativeEvent.layout.height)}
          style={[{ position: 'absolute', left: 0, right: 0, top: headerHeight }, pinnedStripStyle]}>
          {strip}
        </Animated.View>
      )}
      <EpisodeSelectionBars headerHeight={headerHeight} />
      {tab === 'episodes' && pinned && !selecting && !isTV && shownEpisodes.length >= SCRUBBER_MIN && (
        <EpisodeScrubber
          scroll={scroll}
          pinnedAt={pinnedAt}
          top={headerHeight + stripHeight + 8}
          // Clear of the floating "Continue"
          bottom={target ? 100 : 32}
          count={shownEpisodes.length}
          labelOf={(index) => String(episodeNumber(shownEpisodes[index]) ?? index + 1)}
          onScrub={scrubTo}
          onTap={() => setGoToOpen(true)}
        />
      )}
      {tab === 'episodes' && target && pinned && !selecting && !isTV && (
        <View pointerEvents="box-none" className="absolute bottom-8 right-4">
          <Button
            testID="episode-continue"
            className="h-[52px] gap-2 rounded-2xl pl-4 pr-5 shadow-lg"
            onPress={() => router.push(episodeWatchHref(target.episode, nav))}>
            <IoniconsIcon name="play" size={16} color={theme.accentForeground} />
            <Button.Label className="font-bold">
              Continue {continueLabel(target, hasSeasons).replace('Ep ', '')}
            </Button.Label>
          </Button>
        </View>
      )}
      <GoToEpisodeSheet
        open={goToOpen}
        onOpenChange={setGoToOpen}
        episodes={episodes}
        ranges={allRanges}
        upNext={target && !hasSeasons ? target.episode : undefined}
        onGo={goTo}
      />
      <EpisodeFilterSheet
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        context={nav}
        defaultRows={defaultRows}
        hasFiller={mediaType === MediaType.ANIME}
      />
      <EpisodeActionsSheet
        open={sheet.open}
        onOpenChange={(open) => setSheet((current) => ({ ...current, open }))}
        episode={sheet.episode}
        context={nav}
        startAt={sheet.startAt}
      />
    </>
  );
};

export const InfoPage = memo(InfoPageView);
InfoPage.displayName = 'InfoPage';
