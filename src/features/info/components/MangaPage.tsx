import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { ScrollView as GestureScrollView } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { MediaStatus, type IMangaChapter } from 'react-native-consumet/core';
import { useMediaInfo, useShownTitle } from '@/api/infoQueries';
import { useMangaChapters } from '@/api/mangaQueries';
import { MenuChip } from '@/components/native/menu/MenuChip';
import { Progress } from '@/components/native/progress/Progress';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Button } from '@/components/ui/Button';
import { IoniconsIcon } from '@/components/ui/Icons';
import { Image } from '@/components/ui/Image';
import { ListEmptyState, ProviderEmptyState } from '@/components/ui/ListEmptyState';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { MediaType } from '@/constants/types';
import type { PageScroll } from '@/features/info/hooks/pageScroll';
import { usePinnedStrip } from '@/features/info/hooks/usePinnedStrip';
import { useChapterShowFilters } from '@/stores/useEpisodeFilterStore';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useTitleLanguage } from '@/hooks/useTitleLanguage';
import { useContinueWatchingStore } from '@/stores/useContinueWatchingStore';
import {
  mangaProgressKey,
  resumePage,
  useMangaProgressStore,
  type MangaProgress,
} from '@/stores/useMangaProgressStore';
import { useActiveProvider, useProviders, useProviderStore } from '@/stores/useProviderStore';
import { queryError } from '@/utils/errors';
import { chapterDetails, chapterTitle } from '@/utils/manga';
import { formatLabel, infoTitle, type MediaItem } from '@/utils/media';
import { infoHref, readerHref, useShowParams } from '@/utils/routes';
import { SIDE_PANE_WIDTH } from '@/utils/layout';
import { isTV, tvFocusScrollProps, TV_SNAP_START } from '@/utils/tv';
import { AboutTab } from './AboutTab';
import { EpisodeFilterSheet } from './EpisodeFilterSheet';
import { EpisodeScrubber } from './EpisodeScrubber';
import { EpisodeStrip } from './EpisodeStrip';
import { InfoHeader } from './InfoHeader';
import { HeaderFollowsScroll } from '@/modules/header-scroll/headerScroll';

type Tab = 'episodes' | 'about';
type Row =
  | { kind: 'strip' }
  | { kind: 'chapter'; chapter: IMangaChapter }
  | { kind: 'loading' }
  | { kind: 'failed' }
  | { kind: 'no-match' }
  | { kind: 'about' };

const DIMMED = { opacity: 0.5 };
// TV: room above the focused chapter for the one before it
const CHAPTER_CONTEXT = 72;
const AnimatedFlashList = Animated.createAnimatedComponent(FlashList) as unknown as typeof FlashList;
// Lists this long get the fast-scroll thumb, and longer than this the search field
const SCRUBBER_MIN = 50;
const SEARCH_MIN = 30;
const ANIME_FORMATS = new Set(['TV', 'TV_SHORT', 'MOVIE', 'OVA', 'ONA', 'SPECIAL']);

/** Where reading goes on: the last chapter opened, at its page, or the one after it once that one was read through */
const continueAt = (chapters: IMangaChapter[], progress?: MangaProgress) => {
  if (!progress) return chapters[0] ? { chapter: chapters[0], page: 1, started: false } : undefined;
  const index = chapters.findIndex(({ id }) => id === progress.lastChapterId);
  if (index < 0) return chapters[0] ? { chapter: chapters[0], page: 1, started: false } : undefined;
  const page = resumePage(progress, progress.lastChapterId);
  const finished = page === 1 && progress.read.includes(progress.lastChapterId);
  if (finished && chapters[index + 1]) return { chapter: chapters[index + 1], page: 1, started: true };
  return { chapter: chapters[index], page, started: true };
};

const chapterLabel = (chapter: IMangaChapter) =>
  chapter.chapterNumber !== undefined ? `Chapter ${chapter.chapterNumber}` : chapterTitle(chapter);

/** A chapter: its number and title, then read, where reading stopped, or when it came out */
const ChapterRow = memo(
  ({
    chapter,
    read,
    current,
    page,
    pageCount,
    onOpen,
  }: {
    chapter: IMangaChapter;
    read: boolean;
    /** The chapter Continue opens: highlighted, with how far reading got */
    current: boolean;
    page?: number;
    pageCount?: number;
    onOpen: (chapter: IMangaChapter, page?: number) => void;
  }) => {
    const theme = useCurrentTheme();
    const label = chapterLabel(chapter);
    const title = chapterTitle(chapter);
    // The site's own name for it, when it says more than the number
    const name = title !== label && !title.startsWith(label) ? title : undefined;
    const details = chapterDetails(chapter);
    const inProgress = current && !!page && page > 1;
    // A read chapter dims its words, not the row, which draws the TV focus ring
    const dim = read && !current ? DIMMED : undefined;

    return (
      <View scrollSnapAlign={TV_SNAP_START}>
        <TVFocusWrapper
          testID="chapter-row"
          focusScale={1}
          focusBorderRadius={14}
          onPress={() => onOpen(chapter, inProgress ? page : undefined)}
          // TV: plain rows keep the focus ring's width from the screen's edges
          className={`flex-row items-center gap-3 ${current ? 'mx-2 my-0.5 min-h-16 rounded-[14px] bg-accent/10 p-2' : isTV ? 'mx-1.5 min-h-14 px-2.5 py-2' : 'min-h-14 px-4 py-2'}`}>
          <HUYStack className={`min-w-0 flex-1 ${inProgress ? 'gap-1.5' : 'gap-0.5'}`} style={dim}>
            <Text
              className={`text-[15px] ${current ? 'font-semibold text-accent' : 'font-medium text-foreground'}`}
              numberOfLines={1}>
              {label}
              {name ? <Text className="font-normal text-muted">{` · ${name}`}</Text> : null}
            </Text>
            {inProgress ? (
              <HUXStack className="items-center gap-2">
                <Progress className="flex-1" value={pageCount ? (page / pageCount) * 100 : 0} />
                <Text className="text-xs text-muted" style={{ fontVariant: ['tabular-nums'] }}>
                  Page {page}
                  {pageCount ? ` of ${pageCount}` : ''}
                </Text>
              </HUXStack>
            ) : read ? (
              <Text className="text-xs text-subtle">Read</Text>
            ) : details ? (
              <Text className="text-xs text-subtle" numberOfLines={1}>
                {details}
              </Text>
            ) : null}
          </HUYStack>
          {read && !current && <IoniconsIcon name="checkmark" size={20} color={theme.subtle} style={dim} />}
        </TVFocusWrapper>
      </View>
    );
  },
);
ChapterRow.displayName = 'ChapterRow';

/** The anime made from this manga, with the episode the viewer is on, under the story */
const AnimeAdaptation = () => {
  const router = useRouter();
  const theme = useCurrentTheme();
  const titleLanguage = useTitleLanguage();
  const { data } = useMediaInfo();
  const relations = (data as { relations?: (MediaItem & { relationType?: string; episodes?: number })[] } | undefined)
    ?.relations;
  const watching = useContinueWatchingStore((state) => state.entries);
  // The series over its specials and films: one being watched, then TV, then the one still airing (AniList gives it
  // no episode count yet), then the longest
  const anime = useMemo(() => {
    const score = (relation: MediaItem & { episodes?: number }) => [
      Number(watching.some(({ key }) => key === `${MediaType.ANIME}-${relation.id}`)),
      Number(relation.type === 'TV'),
      Number(relation.status === MediaStatus.ONGOING),
      relation.episodes ?? 0,
    ];
    return relations
      ?.filter((relation) => relation.relationType === 'ADAPTATION' && ANIME_FORMATS.has(String(relation.type)))
      .sort((a, b) => {
        const [x, y] = [score(a), score(b)];
        const differs = y.findIndex((value, i) => value !== x[i]);
        return differs < 0 ? 0 : y[differs] - x[differs];
      })[0];
  }, [relations, watching]);
  const onEpisode = useContinueWatchingStore((state) =>
    anime
      ? state.entries.find(({ key }) => key === `${MediaType.ANIME}-${anime.id}`)?.watchParams.episodeNumber
      : undefined,
  );
  if (!anime) return null;
  const title = infoTitle(anime, titleLanguage);
  const details = [
    formatLabel(anime.type),
    anime.episodes ? `${anime.episodes.toLocaleString()} episodes` : undefined,
    onEpisode ? `you're on Ep ${onEpisode}` : undefined,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <TVFocusWrapper
      testID="manga-anime-adaptation"
      focusScale={1}
      focusBorderRadius={14}
      onPress={() =>
        router.push(infoHref({ mediaType: MediaType.ANIME, id: anime.id, type: anime.type, image: anime.image, title }))
      }
      className="flex-row items-center gap-3 rounded-[14px] bg-surface-tertiary p-2">
      <View className="h-[62px] w-11 overflow-hidden rounded-md bg-surface">
        <Image source={anime.image} style={{ width: '100%', height: '100%' }} />
      </View>
      <HUYStack className="min-w-0 flex-1 gap-0.5">
        <Text className="text-[11px] font-semibold uppercase tracking-wider text-warning">Anime adaptation</Text>
        <Text className="text-[15px] font-semibold text-foreground" numberOfLines={1}>
          {title}
        </Text>
        {!!details && <Text className="text-xs text-subtle">{details}</Text>}
      </HUYStack>
      <IoniconsIcon name="chevron-forward" size={18} color={theme.subtle} />
    </TVFocusWrapper>
  );
};

/** A manga's info page: the header, then Chapters and About tabs in one scrolling list, the strip pinned under the bar */
const MangaPageView = ({ scroll }: { scroll: PageScroll }) => {
  const router = useRouter();
  const theme = useCurrentTheme();
  const { id } = useShowParams();
  const provider = useActiveProvider(MediaType.MANGA);
  const providers = useProviders().manga;
  const setProvider = useProviderStore((state) => state.setProvider);
  const chaptersQuery = useMangaChapters({ id, provider });
  const { data, isLoading, refetch } = chaptersQuery;
  const error = queryError(chaptersQuery);
  const chapters = useMemo(() => data ?? [], [data]);
  const progress = useMangaProgressStore((state) => state.progress[mangaProgressKey(id, provider)]);
  const { title: mangaTitle, image: mangaImage } = useShownTitle();
  const filters = useChapterShowFilters(id);
  const { unwatchedOnly: unreadOnly, order, active: filtersActive } = filters;

  const [tab, setTab] = useState<Tab>('episodes');
  const [query, setQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const listRef = useRef<FlashListRef<Row>>(null);
  const strip = usePinnedStrip(scroll, listRef);
  const { headerHeight } = strip;

  const read = useMemo(() => new Set(progress?.read), [progress?.read]);
  const target = useMemo(() => continueAt(chapters, progress), [chapters, progress]);

  const shown = useMemo(() => {
    const term = query.trim().toLowerCase();
    const list = chapters.filter(
      (chapter) =>
        !(unreadOnly && read.has(chapter.id)) &&
        (!term ||
          String(chapter.chapterNumber ?? '').startsWith(term) ||
          chapterTitle(chapter).toLowerCase().includes(term)),
    );
    // Providers give reading order (first chapter first)
    return order === 'newest' ? list.reverse() : list;
  }, [chapters, query, unreadOnly, read, order]);

  const rows = useMemo<Row[]>(() => {
    // Two panes show the strip above the list instead
    const list: Row[] = strip.twoPanes ? [] : [{ kind: 'strip' }];
    if (tab === 'about') return [...list, { kind: 'about' }];
    if (isLoading) return [...list, { kind: 'loading' }];
    if (!chapters.length) return [...list, { kind: 'failed' }];
    if (!shown.length) return [...list, { kind: 'no-match' }];
    return [...list, ...shown.map((chapter) => ({ kind: 'chapter' as const, chapter }))];
  }, [strip.twoPanes, tab, isLoading, chapters.length, shown]);

  const open = useCallback(
    (chapter: Pick<IMangaChapter, 'id'>) =>
      // The manga's title and cover go along, for Continue reading and History
      router.push(readerHref({ id, chapter: chapter.id, provider, title: mangaTitle, image: mangaImage })),
    [router, id, provider, mangaTitle, mangaImage],
  );

  const scrollToChapter = (chapter: IMangaChapter) => {
    const index = rows.findIndex((row) => row.kind === 'chapter' && row.chapter === chapter);
    if (index < 0) return;
    // FlashList's viewOffset scrolls further when positive: negative leaves room for the bar and the strip
    const scrollTo = () => listRef.current?.scrollToIndex({ index, animated: true, viewOffset: -strip.coveredTop });
    scrollTo()?.then(scrollTo);
  };
  const submitQuery = () => {
    const number = query.trim();
    const chapter = /^\d+(\.\d+)?$/.test(number) && chapters.find((item) => String(item.chapterNumber) === number);
    if (!chapter) return;
    setQuery('');
    requestAnimationFrame(() => scrollToChapter(chapter));
  };
  const changeTab = (next: Tab) => {
    strip.keepPinned();
    setTab(next);
  };

  const continueLabel = target
    ? `${target.started ? 'Continue' : 'Start reading'} ${chapterLabel(target.chapter)}`
    : 'Read';
  const pageLabel =
    target && target.page > 1 ? `Page ${target.page}${progress?.pageCount ? ` of ${progress.pageCount}` : ''}` : '';

  const source = (
    <MenuChip
      testID="chapter-provider-select"
      title="Source"
      look="link"
      options={providers.map(({ name, value }) => ({ label: name, value }))}
      value={provider}
      onChange={(value) => setProvider(MediaType.MANGA, value)}
    />
  );

  const stripRow = (
    <EpisodeStrip
      tab={tab}
      onTabChange={changeTab}
      episodes={[]}
      total={chapters.length}
      listLabel="Chapters"
      controls={
        tab === 'episodes'
          ? {
              query,
              onQueryChange: setQuery,
              onQuerySubmit: submitQuery,
              searchPlaceholder: 'Chapter number',
              searchable: chapters.length > SEARCH_MIN,
              filtersActive,
              onOpenFilters: () => setFiltersOpen(true),
              progressText: read.size ? `${read.size.toLocaleString()} chapters read` : '',
              source,
            }
          : undefined
      }
    />
  );

  const renderItem = ({ item: row }: { item: Row }) => {
    switch (row.kind) {
      case 'strip':
        return <View onLayout={strip.onStripLayout}>{stripRow}</View>;
      case 'chapter': {
        const current = !!target?.started && target.chapter === row.chapter;
        return (
          <ChapterRow
            chapter={row.chapter}
            read={read.has(row.chapter.id)}
            current={current}
            page={current ? target.page : undefined}
            pageCount={current ? progress?.pageCount : undefined}
            onOpen={open}
          />
        );
      }
      case 'loading':
        return (
          <HUYStack className="items-center gap-3 py-10">
            <ActivityIndicator color={theme.muted} />
            <Text className="text-sm text-muted">Fetching chapters…</Text>
          </HUYStack>
        );
      case 'failed':
        return (
          <View className="px-4 pt-3">
            <ProviderEmptyState
              providers={providers}
              provider={provider}
              error={error}
              onRetry={() => refetch()}
              onProviderChange={(value) => setProvider(MediaType.MANGA, value)}
              itemsLabel="chapters"
            />
          </View>
        );
      case 'no-match':
        return (
          <ListEmptyState
            icon="search-outline"
            title={query ? `No chapter matches “${query}”` : 'No chapters with these filters'}>
            {filtersActive && (
              <Button size="sm" variant="ghost" onPress={filters.reset}>
                <Button.Label className="text-accent">Clear filters</Button.Label>
              </Button>
            )}
          </ListEmptyState>
        );
      case 'about':
        return (
          <View onLayout={strip.pinNow}>
            <AboutTab />
          </View>
        );
    }
  };

  const play = (
    <Button
      testID="manga-continue"
      hasTVPreferredFocus={isTV && !!target}
      isDisabled={!target}
      className="h-[52px] justify-start gap-2.5 rounded-[14px] px-[18px]"
      onPress={() => target && open(target.chapter)}>
      <IoniconsIcon name="book-outline" size={18} color={theme.accentForeground} />
      <Button.Label className="text-base font-bold" numberOfLines={1}>
        {continueLabel}
      </Button.Label>
      {!!pageLabel && (
        <Text
          className="ml-auto text-[13px] font-semibold text-accent-foreground/80"
          style={{ fontVariant: ['tabular-nums'] }}>
          {pageLabel}
        </Text>
      )}
    </Button>
  );

  const header = (
    <View onLayout={strip.onHeaderLayout}>
      {/* iOS: the native header follows the list; two panes keep it see-through */}
      {!strip.twoPanes && <HeaderFollowsScroll />}
      <InfoHeader play={play} afterStory={<AnimeAdaptation />} />
    </View>
  );

  const list = (
    <AnimatedFlashList
      ref={listRef}
      testID="manga-page"
      data={rows}
      renderItem={renderItem}
      keyExtractor={(row) => (row.kind === 'chapter' ? row.chapter.id : row.kind)}
      getItemType={(row) => row.kind}
      ListHeaderComponent={strip.twoPanes ? undefined : header}
      ListFooterComponent={<View className="h-28" />}
      onScroll={strip.onScroll}
      onCommitLayoutEffect={() => strip.pinPending() && tab === 'episodes' && strip.pinNow()}
      maintainVisibleContentPosition={{ disabled: true }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      renderScrollComponent={GestureScrollView}
      removeClippedSubviews={isTV ? false : undefined}
      // TV: the focused chapter lands one row below the pinned bar and strip, so the one before it shows. Centring
      // can't allow for an inset this tall: react-native-tvos centres on the padding's half
      {...tvFocusScrollProps(headerHeight + strip.stripHeight + CHAPTER_CONTEXT)}
    />
  );

  // Over the chapters, from the screen's top: in the list's pane with two panes
  const overList = (
    <>
      {tab === 'episodes' && strip.pinned && !isTV && shown.length >= SCRUBBER_MIN && (
        <EpisodeScrubber
          scroll={strip.listScroll}
          pinnedAt={strip.pinnedAt}
          top={headerHeight + strip.stripHeight + 8}
          bottom={target ? 100 : 32}
          count={shown.length}
          labelOf={(index) => String(shown[index]?.chapterNumber ?? index + 1)}
          onScrub={(fraction) => {
            // The row the thumb names, from the list's own layout of it (after the strip's row, with one pane), under
            // the strip
            const first = strip.twoPanes ? 0 : 1;
            const layout = listRef.current?.getLayout(first + Math.round(fraction * (shown.length - 1)));
            if (layout) listRef.current?.scrollToOffset({ offset: strip.offsetOfRow(layout.y), animated: false });
          }}
          onTap={() => undefined}
        />
      )}
      {tab === 'episodes' && target?.started && strip.pinned && !isTV && (
        <View pointerEvents="box-none" className="absolute bottom-8 right-4">
          <Button
            testID="chapter-continue"
            className="h-[52px] gap-2 rounded-2xl pl-4 pr-5 shadow-lg"
            onPress={() => open(target.chapter)}>
            <IoniconsIcon name="book-outline" size={16} color={theme.accentForeground} />
            <Button.Label className="font-bold">Continue Ch {target.chapter.chapterNumber ?? ''}</Button.Label>
          </Button>
        </View>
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
            <View onLayout={strip.onStripLayout}>{stripRow}</View>
            {list}
            {overList}
          </View>
        </View>
      ) : (
        <>
          {list}
          {strip.showsPinnedCopy && (
            <Animated.View
              pointerEvents={strip.pinned ? 'box-none' : 'none'}
              style={[{ position: 'absolute', left: 0, right: 0, top: headerHeight }, strip.stripStyle]}>
              {stripRow}
            </Animated.View>
          )}
          {overList}
        </>
      )}
      <EpisodeFilterSheet
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        context={{ mediaType: MediaType.MANGA, provider, id }}
        defaultRows="compact"
        hasFiller={false}
        chapters
        filters={filters}
      />
    </>
  );
};

export const MangaPage = memo(MangaPageView);
MangaPage.displayName = 'MangaPage';
