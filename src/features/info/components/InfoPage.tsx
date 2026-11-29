import React, { memo, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import { FlashList, type FlashListRef, type ViewToken } from '@shopify/flash-list';
import { ScrollView as GestureScrollView } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useMediaInfo } from '@/api/infoQueries';
import { MenuChip } from '@/components/native/menu/MenuChip';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Button } from '@/components/ui/Button';
import { TabRow } from '@/components/ui/HorizontalTabs';
import { SearchField } from '@/components/ui/heroui';
import { IoniconsIcon } from '@/components/ui/Icons';
import { ListEmptyState, ProviderEmptyState } from '@/components/ui/ListEmptyState';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { MediaType } from '@/constants/types';
import { continueLabel, useContinueTarget, useWatchedCount } from '@/features/info/hooks/useContinueTarget';
import { trackPageScroll, type PageScroll } from '@/features/info/hooks/pageScroll';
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
import { EpisodeRow, episodeKey, PULSE_MS, PULSE_TIMES, usePulseStore } from './EpisodeRow';
import { InfoHeader } from './InfoHeader';

type Tab = 'episodes' | 'about';
type Row =
  | { kind: 'tabs' }
  | { kind: 'controls' }
  | { kind: 'seasons' }
  | { kind: 'ranges' }
  | { kind: 'episode'; item: EpisodeItem }
  | { kind: 'upcoming' }
  | { kind: 'loading' }
  | { kind: 'failed' }
  | { kind: 'warning' }
  | { kind: 'no-match' }
  | { kind: 'plays-from' }
  | { kind: 'about' };

const AnimatedFlashList = Animated.createAnimatedComponent(FlashList) as unknown as typeof FlashList;

// Episodes past this many get range chips to jump between
const RANGE_SIZE = 100;
const TABS_HEIGHT = 46;
const airingFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

interface Range {
  start: number;
  end: number;
  label: string;
}

/** A row of chips: one per 100 episodes, the one in view highlighted, each with how much of it is watched */
const RangeChips = ({
  ranges,
  episodes,
  current,
  onPick,
}: {
  ranges: Range[];
  episodes: EpisodeItem[];
  current: number;
  onPick: (range: Range) => void;
}) => {
  // As a string, so progress saves don't re-render the chips unless a count changes
  const watchedKey = useWatchProgressStore((state) =>
    ranges
      .map(({ start, end }) => {
        let count = 0;
        for (let i = start; i <= end; i++) {
          const id = episodes[i]?.uniqueId;
          if (id && state.progresses[id]?.isCompleted) count++;
        }
        return count;
      })
      .join(','),
  );
  const watched = watchedKey.split(',').map(Number);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-2 px-4 py-1"
      contentOffset={{ x: Math.max(0, current - 2) * 96, y: 0 }}>
      {ranges.map((range, index) => {
        const selected = index === current;
        const share = (watched[index] ?? 0) / (range.end - range.start + 1);
        return (
          <TVFocusWrapper
            key={range.start}
            testID="episode-range"
            focusScale={1}
            focusBorderRadius={10}
            onPress={() => onPick(range)}
            className={`h-9 justify-center gap-1 rounded-[10px] px-3 ${selected ? 'bg-accent/15' : 'bg-surface-tertiary'}`}>
            <Text className={`text-[13px] ${selected ? 'font-bold text-accent' : 'font-semibold text-subtle'}`}>
              {range.label}
            </Text>
            <View className="h-0.5 overflow-hidden rounded-sm bg-border">
              <View className="h-full bg-accent/70" style={{ width: `${share * 100}%` }} />
            </View>
          </TVFocusWrapper>
        );
      })}
    </ScrollView>
  );
};

/** The info page: the header, then Episodes and About tabs in one scrolling list, the tabs pinned under the bar */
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

  const [tab, setTab] = useState<Tab>('episodes');
  const [now] = useState(() => Date.now());
  const [query, setQuery] = useState('');
  const [rangeIndex, setRangeIndex] = useState(0);
  const [sheet, setSheet] = useState<{ open: boolean; episode: EpisodeItem | null; startAt?: 'download' }>({
    open: false,
    episode: null,
  });
  // The header has scrolled under the bar: the tabs pin below it and "Continue" floats over the episodes
  const [pinned, setPinned] = useState(false);
  // TV's first focus waits for the list to be drawn: FlashList replaces what it renders on its first pass
  const [drawn, setDrawn] = useState(false);
  const listRef = useRef<FlashListRef<Row>>(null);
  // Where the header ends and the pinned tabs begin
  const headerBottom = useSharedValue(0);

  // TV shows list their episodes with stills, as the board does; anime keep to compact numbered rows
  const thumbnails = mediaType === MediaType.MOVIE;
  const showDuration = data?.duration ? Number(data.duration) : undefined;
  const hasSeasons = !!movieSeasons && !isMovie && movieSeasons.length > 1;

  const shownEpisodes = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return episodes;
    return episodes.filter(
      (episode) => String(episodeNumber(episode) ?? '').startsWith(term) || episode.title?.toLowerCase().includes(term),
    );
  }, [episodes, query]);

  const ranges = useMemo<Range[]>(() => {
    if (query || episodes.length <= RANGE_SIZE) return [];
    const result: Range[] = [];
    for (let start = 0; start < episodes.length; start += RANGE_SIZE) {
      const end = Math.min(start + RANGE_SIZE, episodes.length) - 1;
      const first = episodeNumber(episodes[start]) ?? start + 1;
      const last = episodeNumber(episodes[end]) ?? end + 1;
      result.push({ start, end, label: `${first}–${last}` });
    }
    return result;
  }, [episodes, query]);

  const nextAiring = mediaType === MediaType.ANIME ? nextAiringTime(data) : undefined;
  const rows = useMemo<Row[]>(() => {
    const list: Row[] = [];
    // A film has no episodes to list: the page is its header and its details
    if (isMovie) return [{ kind: 'plays-from' }, { kind: 'about' }];
    list.push({ kind: 'tabs' });
    if (tab === 'about') return [...list, { kind: 'about' }];
    list.push({ kind: 'controls' });
    if (hasSeasons) list.push({ kind: 'seasons' });
    if (ranges.length) list.push({ kind: 'ranges' });
    if (error && episodes.length) list.push({ kind: 'warning' });
    if (isLoading) return [...list, { kind: 'loading' }];
    if (!episodes.length) return [...list, { kind: 'failed' }];
    if (!shownEpisodes.length) return [...list, { kind: 'no-match' }];
    for (const item of shownEpisodes) list.push({ kind: 'episode', item });
    if (nextAiring && !query) list.push({ kind: 'upcoming' });
    return list;
  }, [isMovie, tab, hasSeasons, ranges.length, error, episodes.length, isLoading, shownEpisodes, nextAiring, query]);

  const openSheet = useCallback((episode: EpisodeItem) => setSheet({ open: true, episode }), []);
  const openDownload = useCallback(
    (episode: EpisodeItem) => setSheet({ open: true, episode, startAt: 'download' }),
    [],
  );

  // Scrolls an episode into view and blinks its row. Far into a long list the first scroll is aimed with estimated
  // heights; once there the rows are measured, so a second, short scroll settles on it.
  const pulseTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const scrollToEpisode = useCallback(
    (episode: EpisodeItem) => {
      const index = rows.findIndex((row) => row.kind === 'episode' && row.item === episode);
      if (index < 0) return;
      const scrollTo = () => listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.3 });
      scrollTo()
        ?.then(scrollTo)
        .then(() => {
          usePulseStore.setState({ key: episodeKey(episode), at: Date.now() });
          clearTimeout(pulseTimerRef.current);
          pulseTimerRef.current = setTimeout(() => usePulseStore.setState({ key: null }), PULSE_MS * PULSE_TIMES);
        });
    },
    [rows],
  );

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

  const pickRange = (range: Range) => {
    const first = episodes[range.start];
    const index = rows.findIndex((row) => row.kind === 'episode' && row.item === first);
    if (index < 0) return;
    // Aimed with estimated heights first; once there the rows are measured, so a second scroll settles on it
    const scrollTo = () =>
      // FlashList's viewOffset scrolls further when positive: negative leaves room for the bar and the pinned tabs
      listRef.current?.scrollToIndex({ index, animated: true, viewOffset: -(headerHeight + TABS_HEIGHT) });
    scrollTo()?.then(scrollTo);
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

  // With the tabs pinned, the new tab starts at its top rather than wherever the old one was scrolled to. Scrolled once
  // the new rows are laid out: until a row is measured the list is estimated short, and an offset past that is clamped
  const pinAfterLayoutRef = useRef<number | null>(null);
  const pinTabs = () => {
    const offset = pinAfterLayoutRef.current;
    if (offset === null) return;
    pinAfterLayoutRef.current = null;
    // A frame later, once the list has taken the new row's height as its content size
    requestAnimationFrame(() => {
      listRef.current?.scrollToOffset({ offset, animated: false });
    });
  };
  const changeTab = (next: string) => {
    const pinnedAt = headerBottom.get() - headerHeight;
    pinAfterLayoutRef.current = scroll.y.get() > pinnedAt ? pinnedAt : null;
    setTab(next as Tab);
  };

  const onScroll = useAnimatedScrollHandler((event) => trackPageScroll(scroll, event));
  const isPinned = () => {
    'worklet';
    return headerBottom.get() > 0 && scroll.y.get() >= headerBottom.get() - headerHeight;
  };
  useAnimatedReaction(isPinned, (now, before) => {
    if (now !== before) scheduleOnRN(setPinned, now);
  });
  // The pinned tabs show on the UI thread, in step with the scroll; React only switches their touches on
  const pinnedTabsStyle = useAnimatedStyle(() => ({ opacity: isPinned() ? 1 : 0 }));

  const providerChip = (
    <MenuChip
      testID="episode-provider-select"
      title="Source"
      options={providers[mediaType].map(({ name, value }) => ({ label: name, value }))}
      value={nav.provider}
      onChange={(value) => setProvider(mediaType, value)}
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

  const tabsRow = (
    <View style={{ backgroundColor: theme.screenBackground }} className="border-b border-border/60">
      <TabRow
        testID="info-tabs"
        align="start"
        tabs={[
          { key: 'episodes', label: 'Episodes', badge: episodes.length ? episodes.length.toLocaleString() : undefined },
          { key: 'about', label: 'About' },
        ]}
        value={tab}
        onChange={changeTab}
      />
    </View>
  );

  const renderItem = ({ item: row }: { item: Row }) => {
    switch (row.kind) {
      case 'tabs':
        return tabsRow;
      case 'controls':
        return (
          <HUYStack className="gap-2 px-4 pt-2.5">
            <SearchField value={query} onChange={setQuery}>
              <SearchField.Group>
                <SearchField.SearchIcon />
                <SearchField.Input
                  testID="episode-search"
                  placeholder="Episode number or title"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <SearchField.ClearButton />
              </SearchField.Group>
            </SearchField>
            <HUXStack className="min-h-7 items-center justify-between">
              <Text className="text-[13px] text-subtle" style={{ fontVariant: ['tabular-nums'] }}>
                {episodes.length ? `${watched.toLocaleString()} of ${episodes.length.toLocaleString()} watched` : ''}
              </Text>
              {providerChip}
            </HUXStack>
          </HUYStack>
        );
      case 'seasons':
        return (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-4 pt-2">
            {movieSeasons!.map((season, index) => {
              const selected = index === activeSeason;
              const count = season.episodes?.length;
              return (
                <TVFocusWrapper
                  key={index}
                  testID="episode-season"
                  focusScale={1}
                  focusBorderRadius={10}
                  onPress={() => setSeason(index)}
                  className={`h-9 justify-center rounded-[10px] px-3 ${selected ? 'bg-accent/15' : 'bg-surface-tertiary'}`}>
                  <Text className={`text-[13px] ${selected ? 'font-bold text-accent' : 'font-semibold text-subtle'}`}>
                    {selected ? `Season ${index + 1}` : `S${index + 1}`}
                    {count ? ` · ${count}` : ''}
                  </Text>
                </TVFocusWrapper>
              );
            })}
          </ScrollView>
        );
      case 'ranges':
        return <RangeChips ranges={ranges} episodes={episodes} current={rangeIndex} onPick={pickRange} />;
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
            onOpenActions={openSheet}
            onDownload={openDownload}
          />
        );
      case 'upcoming': {
        const next = (data?.nextAiringEpisode as { episode?: number } | undefined)?.episode;
        return (
          <HUXStack className="min-h-[72px] items-center gap-3 px-4 py-2.5">
            <Text className="w-[52px] text-[15px] font-semibold text-subtle">{next ?? ''}</Text>
            <Text className="flex-1 text-[15px] font-medium text-muted">Airs {airingFormat.format(nextAiring!)}</Text>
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
        return <ListEmptyState icon="search-outline" title={`No episode matches “${query}”`} />;
      case 'plays-from':
        return (
          <HUXStack className="mx-4 mt-1 items-center gap-2 rounded-xl bg-surface-tertiary px-3 py-1.5">
            <View className="size-2 rounded-full bg-success" />
            <Text className="flex-1 text-[13px] text-muted">Plays from</Text>
            {providerChip}
          </HUXStack>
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
            <InfoHeader onDownload={openDownload} focusPlay={drawn} />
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
        {...tvFocusScrollProps(16 + headerHeight + TABS_HEIGHT)}
      />
      {/* FlashList's sticky headers also shift the row by their offset before it pins, so the tabs pin by hand,
          below the bar, which is solid by then on both platforms */}
      {!isMovie && (
        <Animated.View
          pointerEvents={pinned ? 'box-none' : 'none'}
          style={[{ position: 'absolute', left: 0, right: 0, top: headerHeight }, pinnedTabsStyle]}>
          {tabsRow}
        </Animated.View>
      )}
      {tab === 'episodes' && target && pinned && !isTV && (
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
