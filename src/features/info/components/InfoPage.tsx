import React, { memo, useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { FlashList, type FlashListRef, type ViewToken } from '@shopify/flash-list';
import { ScrollView as GestureScrollView } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useMediaInfo } from '@/api/infoQueries';
import { MenuChip } from '@/components/native/menu/MenuChip';
import { Button } from '@/components/ui/Button';
import { IoniconsIcon } from '@/components/ui/Icons';
import {
  ErrorState,
  ListEmptyState,
  ProviderEmptyState,
  TryEncryptedDnsButton,
  useCanOfferEncryptedDns,
} from '@/components/ui/ListEmptyState';
import { useTakingLong } from '@/hooks/useTakingLong';
import { queryError } from '@/utils/errors';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { MediaType } from '@/constants/types';
import { useDownloadStore } from '@/features/downloads/stores/useDownloadStore';
import { continueLabel, useContinueTarget, useWatchedCount } from '@/features/info/hooks/useContinueTarget';
import type { PageScroll } from '@/features/info/hooks/pageScroll';
import { usePinnedStrip } from '@/features/info/hooks/usePinnedStrip';
import { useEpisodeShowFilters, type EpisodeFilters } from '@/stores/useEpisodeFilterStore';
import { useEpisodeSelectionStore, useIsSelecting } from '@/features/info/stores/useEpisodeSelectionStore';
import { episodeKey } from '@/features/info/hooks/useSelectionActions';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useEpisodeList } from '@/hooks/useEpisodeList';
import { useProviders, useProviderStore } from '@/stores/useProviderStore';
import { useWatchProgressStore } from '@/stores/useWatchProgressStore';
import { episodeNumber, type EpisodeItem } from '@/utils/episodes';
import { comingLabel, isMovieType, nextAiringTime } from '@/utils/media';
import { episodeWatchHref, useInfoParams } from '@/utils/routes';
import { isTV, tvFocusScrollProps } from '@/utils/tv';
import { SIDE_PANE_WIDTH } from '@/utils/layout';
import { AboutTab } from './AboutTab';
import EpisodeActionsSheet from './EpisodeActionsSheet';
import { EpisodeFilterSheet } from './EpisodeFilterSheet';
import { EpisodeRow, PULSE_MS, PULSE_TIMES, usePulseStore } from './EpisodeRow';
import { EpisodeScrubber } from './EpisodeScrubber';
import { EpisodeStrip } from './EpisodeStrip';
import { RANGE_SIZE, useEpisodeRanges, type EpisodeRange } from '@/features/info/hooks/useEpisodeRanges';
import { GoToEpisodeSheet } from './GoToEpisodeSheet';
import { InfoHeader } from './InfoHeader';
import { HeaderFollowsScroll } from '@/modules/header-scroll/headerScroll';
import { dropIn, liftOut, riseIn, sinkOut } from '@/utils/motion';

type Tab = 'episodes' | 'about';
type Row =
  | { kind: 'strip' }
  | { kind: 'episode'; item: EpisodeItem }
  | { kind: 'upcoming' }
  | { kind: 'loading' }
  | { kind: 'failed' }
  | { kind: 'warning' }
  | { kind: 'no-match' }
  | { kind: 'not-out' }
  | { kind: 'about' };

// How long the info may load before the page suggests encrypted DNS
const INFO_SLOW_MS = 8000;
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
const useShownEpisodes = (
  episodes: EpisodeItem[],
  query: string,
  { unwatchedOnly, downloadedOnly, filler, order }: EpisodeFilters,
) => {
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

/**
 * While episodes are selected, how to select a run of them, under the bar. The bar itself (the count, Select all, a way
 * out) and the toolbar are the native header's: `InfoTopBar.android.tsx` and `InfoTopBar.ios.tsx`.
 */
const SelectionHint = ({ top }: { top: number }) => {
  const theme = useCurrentTheme();
  const selecting = useIsSelecting();
  if (!selecting) return null;
  return (
    <Animated.View
      entering={dropIn}
      exiting={liftOut}
      pointerEvents="none"
      className="absolute inset-x-0 flex-row items-center gap-2 px-4 py-2"
      style={{ top, backgroundColor: theme.screenBackground, zIndex: 20, elevation: 20 }}>
      <IoniconsIcon name="information-circle-outline" size={16} color={theme.muted} />
      <Text className="flex-1 text-[13px] leading-[18px] text-muted">
        Long-press another episode to select everything between.
      </Text>
    </Animated.View>
  );
};

/** The info page: the header, then Episodes and About tabs in one scrolling list, the strip pinned under the bar */
const InfoPageView = ({ scroll }: { scroll: PageScroll }) => {
  const router = useRouter();
  const { mediaType, type } = useInfoParams();
  const isMovie = isMovieType(type);
  const theme = useCurrentTheme();
  const info = useMediaInfo();
  const { data } = info;
  // Without its info the page has only the card's title to show
  const infoError = data ? null : queryError(info);
  // A network that blocks TMDB makes the info wait for timeouts (a minute with the retry) before it fails
  const infoSlow = useTakingLong(!data && !infoError && info.isFetching, INFO_SLOW_MS);
  const canOfferDns = useCanOfferEncryptedDns();
  const {
    episodes,
    context: nav,
    movieSeasons,
    activeSeason,
    setSeason,
    isLoading,
    error,
    refetch,
    notOut,
  } = useEpisodeList();
  const providers = useProviders();
  const setProvider = useProviderStore((state) => state.setProvider);
  const { target, sharedKey } = useContinueTarget({ episodes, movieSeasons });
  const watched = useWatchedCount(episodes);
  const filters = useEpisodeShowFilters(mediaType, nav.id);
  const { active: filtersActive, rows: rowsSetting, order } = filters;
  const selecting = useIsSelecting();

  const [tab, setTab] = useState<Tab>('episodes');
  const [now] = useState(() => Date.now());
  const [query, setQuery] = useState('');
  const [rangeIndex, setRangeIndex] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [goToOpen, setGoToOpen] = useState(false);
  // Mounted the first time it opens: it builds its content on every page render, and most visits never open it
  const [goToMounted, setGoToMounted] = useState(false);
  if (goToOpen && !goToMounted) setGoToMounted(true);
  const [sheet, setSheet] = useState<{ open: boolean; episode: EpisodeItem | null; startAt?: 'download' }>({
    open: false,
    episode: null,
  });
  // The header has scrolled under the bar: the strip pins below it and "Continue" floats over the episodes
  // TV's first focus waits for the list to be drawn: FlashList replaces what it renders on its first pass
  const [drawn, setDrawn] = useState(false);
  const listRef = useRef<FlashListRef<Row>>(null);
  const strip = usePinnedStrip(scroll, listRef);
  const { headerHeight } = strip;
  const savedRowRef = useRef<number | null>(null);

  // TV shows list their episodes with stills, as the board does; anime keep to compact numbered rows
  const defaultRows = mediaType === MediaType.MOVIE ? 'thumbnails' : 'compact';
  const thumbnails = (rowsSetting ?? defaultRows) === 'thumbnails';
  const showDuration = data?.duration ? Number(data.duration) : undefined;
  const hasSeasons = !!movieSeasons && !isMovie && movieSeasons.length > 1;
  const shownEpisodes = useShownEpisodes(episodes, query, filters);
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
    // Two panes show the strip above the list instead
    const list: Row[] = strip.twoPanes ? [] : [{ kind: 'strip' }];
    if (tab === 'about') return [...list, { kind: 'about' }];
    if (notOut) return [...list, { kind: 'not-out' }];
    if (error && episodes.length) list.push({ kind: 'warning' });
    if (isLoading) return [...list, { kind: 'loading' }];
    if (!episodes.length) return [...list, { kind: 'failed' }];
    if (!shownEpisodes.length) return [...list, { kind: 'no-match' }];
    for (const item of shownEpisodes) list.push({ kind: 'episode', item });
    if (nextAiring && listsAll) list.push({ kind: 'upcoming' });
    return list;
  }, [isMovie, strip.twoPanes, tab, notOut, error, episodes.length, isLoading, shownEpisodes, nextAiring, listsAll]);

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
  const openMore = useEffectEvent((moreKey: string) => {
    useEpisodeSelectionStore.getState().clearMore();
    const episode = episodes.find((item) => episodeKey(item) === moreKey);
    if (episode) setSheet({ open: true, episode });
  });
  useEffect(
    () =>
      useEpisodeSelectionStore.subscribe(({ moreKey }) => {
        if (moreKey) openMore(moreKey);
      }),
    [],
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
      const scrollTo = () => listRef.current?.scrollToIndex({ index, animated: true, viewOffset: -strip.coveredTop });
      scrollTo()
        ?.then(scrollTo)
        .then(() => {
          if (!pulse) return;
          usePulseStore.setState({ key: episodeKey(episode), at: Date.now() });
          clearTimeout(pulseTimerRef.current);
          pulseTimerRef.current = setTimeout(() => usePulseStore.setState({ key: null }), PULSE_MS * PULSE_TIMES);
        });
    },
    [rows, strip.coveredTop],
  );

  const changeTab = (next: Tab) => {
    strip.keepPinned();
    setTab(next);
  };

  // A shared link opens at its episode, once, as soon as the list has its rows; a target in another season switches
  // to that season first
  const jumpedRef = useRef<string | null>(null);
  const onListLayout = () => {
    // The episodes' estimated height already reaches the pinned offset; the About tab pins once it's measured
    if (strip.pinPending() && tab === 'episodes') strip.pinNow();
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

  // The fast-scroll thumb places the row it names under the pinned strip, from the list's own layout of it (estimated
  // for rows not drawn yet, and measured from below the list's header), with one plain scroll
  const firstEpisodeRow = rows.findIndex((row) => row.kind === 'episode');
  const scrubTo = (fraction: number) => {
    if (firstEpisodeRow < 0) return;
    const index = firstEpisodeRow + Math.round(fraction * (shownEpisodes.length - 1));
    const layout = listRef.current?.getLayout(index);
    if (!layout) return;
    listRef.current?.scrollToOffset({ offset: strip.offsetOfRow(layout.y), animated: false });
  };
  const goTo = (episode: EpisodeItem) => {
    setQuery('');
    requestAnimationFrame(() => scrollToEpisode(episode));
  };

  const source = (
    <MenuChip
      testID="episode-provider-select"
      title="Extension"
      look="link"
      options={providers[mediaType].map(({ name, value }) => ({ label: name, value }))}
      value={nav.provider}
      onChange={(value) => setProvider(mediaType, value)}
    />
  );

  const stripRow = (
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
              progressText: episodes.length
                ? [seasonPeriod, `${watched.toLocaleString()} of ${episodes.length.toLocaleString()} watched`]
                    .filter(Boolean)
                    .join(' · ')
                : '',
              source,
              searchable: episodes.length > SEARCH_MIN,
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
        // Pinned, the copy over the list is the one screen readers get
        return (
          <View
            onLayout={strip.onStripLayout}
            accessibilityElementsHidden={strip.pinned}
            importantForAccessibility={strip.pinned ? 'no-hide-descendants' : 'auto'}>
            {stripRow}
          </View>
        );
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
      case 'not-out':
        return (
          <ListEmptyState
            icon="calendar-outline"
            title={comingLabel(data)}
            description="Its episodes show here once it starts"
          />
        );
      case 'no-match':
        return (
          <ListEmptyState
            icon="search-outline"
            title={query ? `No episode matches “${query}”` : 'No episodes with these filters'}>
            {filtersActive && (
              <Button testID="episode-filter-clear" size="sm" variant="ghost" onPress={filters.reset}>
                <Button.Label className="text-accent">Clear filters</Button.Label>
              </Button>
            )}
          </ListEmptyState>
        );
      case 'about':
        return (
          <View onLayout={strip.pinNow}>
            {infoError ? (
              <View className="px-4 pt-3">
                <ErrorState variant="card" error={infoError} what={isMovie ? 'this movie' : 'this show'}>
                  <Button testID="info-retry" size="sm" hasTVPreferredFocus onPress={() => void info.refetch()}>
                    <Button.Label>Try again</Button.Label>
                  </Button>
                </ErrorState>
              </View>
            ) : infoSlow && canOfferDns ? (
              <View className="px-4 pt-3">
                <ListEmptyState
                  variant="card"
                  icon="hourglass-outline"
                  title="Still loading"
                  description={`${isMovie ? 'Movie' : 'Show'} info is taking longer than usual. Your network may be blocking it.`}>
                  <TryEncryptedDnsButton />
                </ListEmptyState>
              </View>
            ) : (
              <AboutTab />
            )}
          </View>
        );
    }
  };

  const header = (
    <View onLayout={strip.onHeaderLayout}>
      {/* iOS: the native header follows the list; two panes keep it see-through */}
      {!strip.twoPanes && <HeaderFollowsScroll />}
      <InfoHeader
        onDownload={openDownload}
        focusPlay={drawn}
        afterActions={
          // A film that isn't out yet plays from nowhere
          isMovie &&
          !notOut && (
            <HUXStack className="min-h-12 items-center gap-2 rounded-xl bg-surface-tertiary pl-3">
              {/* Whether the extension has the film: found, failed, or still looking */}
              <View
                className="size-2 rounded-full"
                style={{
                  backgroundColor: episodes.length ? theme.success : error ? theme.danger : theme.subtle,
                }}
              />
              <Text className="flex-1 text-[13px] text-muted">Plays from</Text>
              {source}
            </HUXStack>
          )
        }
      />
    </View>
  );

  const list = (
    <AnimatedFlashList
      ref={listRef}
      testID="info-page"
      data={rows}
      renderItem={renderItem}
      keyExtractor={(row) => (row.kind === 'episode' ? episodeKey(row.item) : row.kind)}
      getItemType={(row) => row.kind}
      ListHeaderComponent={strip.twoPanes ? undefined : header}
      ListFooterComponent={<View className="h-28" />}
      onScroll={strip.onScroll}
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
      {...tvFocusScrollProps(16 + headerHeight + strip.stripHeight)}
    />
  );

  // Over the episodes, from the screen's top: in the list's pane with two panes
  const overList = (
    <>
      {tab === 'episodes' && strip.pinned && !selecting && !isTV && shownEpisodes.length >= SCRUBBER_MIN && (
        <EpisodeScrubber
          scroll={strip.listScroll}
          pinnedAt={strip.pinnedAt}
          top={headerHeight + strip.stripHeight + 8}
          // Clear of the floating "Continue"
          bottom={target ? 100 : 32}
          count={shownEpisodes.length}
          labelOf={(index) => String(episodeNumber(shownEpisodes[index]) ?? index + 1)}
          onScrub={scrubTo}
          onTap={() => setGoToOpen(true)}
        />
      )}
      {tab === 'episodes' && target && strip.pinned && !selecting && !isTV && (
        <Animated.View
          entering={riseIn}
          exiting={sinkOut}
          pointerEvents="box-none"
          className="absolute bottom-8 right-4">
          <Button
            testID="episode-continue"
            className="h-[52px] gap-2 rounded-2xl pl-4 pr-5 shadow-lg"
            onPress={() => router.push(episodeWatchHref(target.episode, nav))}>
            <IoniconsIcon name="play" size={16} color={theme.accentForeground} />
            <Button.Label className="font-bold">
              Continue {continueLabel(target, hasSeasons).replace('Ep ', '')}
            </Button.Label>
          </Button>
        </Animated.View>
      )}
    </>
  );

  return (
    <>
      {strip.twoPanes ? (
        <View className="flex-1 flex-row">
          <Animated.ScrollView
            style={{ width: SIDE_PANE_WIDTH, flexGrow: 0 }}
            onScroll={strip.onHeaderPaneScroll}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}>
            {header}
          </Animated.ScrollView>
          <View className="flex-1" style={{ paddingTop: headerHeight }}>
            {!isMovie && <View onLayout={strip.onStripLayout}>{stripRow}</View>}
            {list}
            {overList}
          </View>
        </View>
      ) : (
        <>
          {list}
          {/* FlashList's sticky headers also shift the row by their offset before it pins, so the strip pins by hand,
              below the bar, which is solid by then on both platforms */}
          {!isMovie && strip.showsPinnedCopy && (
            <Animated.View
              pointerEvents={strip.pinned ? 'box-none' : 'none'}
              accessibilityElementsHidden={!strip.pinned}
              importantForAccessibility={strip.pinned ? 'auto' : 'no-hide-descendants'}
              style={[{ position: 'absolute', left: 0, right: 0, top: headerHeight }, strip.stripStyle]}>
              {stripRow}
            </Animated.View>
          )}
          {overList}
        </>
      )}
      <SelectionHint top={headerHeight} />
      {goToMounted && (
        <GoToEpisodeSheet
          open={goToOpen}
          onOpenChange={setGoToOpen}
          episodes={episodes}
          ranges={allRanges}
          upNext={target && !hasSeasons ? target.episode : undefined}
          onGo={goTo}
        />
      )}
      <EpisodeFilterSheet
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        context={nav}
        defaultRows={defaultRows}
        hasFiller={mediaType === MediaType.ANIME}
        filters={filters}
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
