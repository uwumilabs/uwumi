import React, { useRef, useState } from 'react';
import { useKeepAwake } from 'expo-keep-awake';
import { infoHref, readerHref, useReaderParams } from '@/utils/routes';
import { ActivityIndicator, Text, View, useWindowDimensions } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useNavigation, useRouter } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { FlashList, type FlashListRef, type ViewToken } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import type { IMangaChapter } from 'react-native-consumet/core';
import { HUYStack } from '@/components/ui/ui-primitives';
import { ChapterNav } from '@/features/reader/components/ChapterNav';
import { PagePill } from '@/features/reader/components/PagePill';
import { ReaderError } from '@/features/reader/components/ReaderError';
import { ReaderMenu } from '@/features/reader/components/ReaderMenu';
import { ReaderPage } from '@/features/reader/components/ReaderPage';
import { ReaderSettingsSheet } from '@/features/reader/components/ReaderSettingsSheet';
import { StripPage, StripScrollView, StripZoom, type StripZoomHandle } from '@/features/reader/components/StripZoom';
import { TapZonesOverlay, tapActionAt } from '@/features/reader/components/TapZones';
import { TransitionPage } from '@/features/reader/components/TransitionPage';
import { ReaderMenuTV, TV_COLUMN_RATIO, type ReaderMenuTVHandle } from '@/features/reader/components/ReaderMenuTV';
import { TransitionPageTV } from '@/features/reader/components/TransitionPageTV';
import { ReaderStoreContext, createReaderStore } from '@/features/reader/stores/useReaderStore';
import { type ReaderItem, prefetchAhead, prefetchChapter, readerItemKey, readerItems } from '@/features/reader/pages';
import { ZoomablePage, type ZoomablePageHandle } from '@/components/ui/ZoomablePage';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { isTV } from '@/utils/tv';
import { useProviderName, useProviderStore } from '@/stores/useProviderStore';
import { MediaType } from '@/constants/types';
import { mangaProgressKey, resumePage, useMangaProgressStore } from '@/stores/useMangaProgressStore';
import {
  READING_MODES,
  type ReaderBackground,
  type ReadingMode,
  useReaderSettingsStore,
} from '@/stores/useReaderSettingsStore';
import { type ChapterSource, useChapterPages, useChaptersPages, useMangaChapters } from '@/api/mangaQueries';
import { adjacentChapters, chapterTitle } from '@/utils/manga';
import { motionStyles } from '@/utils/motion';

const BACKGROUNDS: Record<Exclude<ReaderBackground, 'theme'>, string> = {
  black: '#000000',
  gray: '#202125',
  white: '#ffffff',
};

// Long strip with gaps: a space between pages
const PAGE_GAP = 16;
const NO_CHAPTERS: IMangaChapter[] = [];

// A page covering at least half the screen counts as on screen, so the topmost one is the page being read. A chapter
// card is shorter than that: it counts once most of it shows. On TV, once all of it does: its button takes the focus
// then, and focusing a view the scroll hasn't finished bringing in stops the scroll where the view first shows
const PAGE_VIEWABILITY = { viewAreaCoveragePercentThreshold: 50 };
const END_VIEWABILITY = { itemVisiblePercentThreshold: isTV ? 100 : 60 };

/** Keeps the screen on while mounted; a component, so it's mounted only while the setting is on */
const KeepAwake = () => {
  useKeepAwake();
  return null;
};

/**
 * A chapter's pages, in the reading mode from the reader settings. `id` is the AniList manga; `chapter` and
 * `provider` say which chapter on which provider, so the chapter list (for previous and next) comes from the same
 * cached query as the info screen's. A tap in the middle shows the menu: the native header and a bar with the page
 * slider, the chapters either side and the reading mode. The long strip runs on from one chapter into the next; the
 * paged modes end on a card that opens it. TV turns pages with the remote (ReaderMenuTV).
 */
const Read = () => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const theme = useCurrentTheme();
  const reducedMotion = useReducedMotion();
  const { id, chapter: chapterParam, provider, title: mangaTitle, image: mangaImage } = useReaderParams();
  const progressKey = mangaProgressKey(id, provider);
  // The chapter the list starts from and where in it: the one opened, where it was left (read once, as the page
  // saves would move it), then the chapter and page on screen when the mode changes
  const [opening, setOpening] = useState(() => ({
    chapterId: chapterParam,
    page: resumePage(useMangaProgressStore.getState().progress[progressKey], chapterParam),
  }));
  const [store] = useState(() => createReaderStore(chapterParam));
  // The chapters the long strip has run on into, after the opened one
  const [flow, setFlow] = useState<string[]>([]);
  const chapters = useMangaChapters({ id, provider });
  const chapterList = chapters.data ?? NO_CHAPTERS;
  const pages = useChapterPages({ chapterId: opening.chapterId, provider });
  const readingMode = useReaderSettingsStore((state) => state.readingMode);
  const { paged, horizontal, rtl, gaps } = READING_MODES[readingMode];
  const flowPages = useChaptersPages(provider, paged ? [] : flow);
  const providerName = useProviderName(MediaType.MANGA, provider);
  const background = useReaderSettingsStore((state) => state.background);
  const keepScreenOn = useReaderSettingsStore((state) => state.keepScreenOn);
  const showPageNumber = useReaderSettingsStore((state) => state.showPageNumber);
  const sidePadding = useReaderSettingsStore((state) => state.sidePadding);
  const tapZones = useReaderSettingsStore((state) => state.tapZones);
  const invertTapZones = useReaderSettingsStore((state) => state.invertTapZones);
  const updateSettings = useReaderSettingsStore((state) => state.update);
  // The sideways mode and the strip the bar's tabs go back to
  const [lastModes, setLastModes] = useState(() => ({
    paged: readingMode === 'paged-rtl' ? ('paged-rtl' as const) : ('paged-ltr' as const),
    strip: readingMode === 'long-strip-gaps' ? ('long-strip-gaps' as const) : ('long-strip' as const),
  }));
  // TV: a strip page as wide as a typical page that fits the screen's height, rather than the TV's whole width
  const stripWidth = isTV ? Math.min(width, Math.round(height * TV_COLUMN_RATIO)) : width;
  const padding = paged ? 0 : isTV ? Math.round((width - stripWidth) / 2) : Math.round((width * sidePadding) / 100);
  const pageWidth = isTV ? stripWidth : width - padding * 2;
  const listRef = useRef<FlashListRef<ReaderItem>>(null);
  const remote = useRef<ReaderMenuTVHandle>(null);
  // The item on screen in the paged modes, for the tap zones and the remote to turn from
  const currentIndex = useRef(0);
  const prefetched = useRef(new Map<string, 'disk' | 'memory'>());
  const prefetchedChapters = useRef(new Set<string>());
  // The chapter last marked read, so each is marked once as its first page shows
  const marked = useRef('');
  const hintChecked = useRef(false);
  // The paged modes size each page to the list exactly, so its snapping lands on whole pages
  const [viewport, setViewport] = useState<{ width: number; height: number } | null>(null);
  // A zoomed page pans under a drag, so the list stops paging until it's zoomed back out
  const [zoomed, setZoomed] = useState(false);
  // The paged modes' pages by image, for the tap zones to pan a zoomed one; the strip zooms as a whole
  const zoomPages = useRef(new Map<string, ZoomablePageHandle>());
  const stripZoom = useRef<StripZoomHandle>(null);
  const headerHeight = useHeaderHeight();
  const [topInset, setTopInset] = useState(headerHeight);
  if (headerHeight > topInset) setTopInset(headerHeight);

  const chapterById = (chapterId: string) => chapterList.find((chapter) => chapter.id === chapterId);
  const { current, previous, next } = adjacentChapters(chapterList, opening.chapterId);

  const sections = [{ chapterId: opening.chapterId, pages: pages.data ?? [] }];
  if (!paged) {
    flow.forEach((chapterId, index) => {
      const data = flowPages[index];
      if (data) sections.push({ chapterId, pages: data });
    });
  }
  const items = readerItems(sections, rtl);
  // Where each chapter's first page sits in the list
  const firstPageIndex = new Map<string, number>();
  items.forEach((item, index) => {
    if (item.kind === 'page' && item.number === 1) firstPageIndex.set(item.chapterId, index);
  });
  const pageIndex = (chapterId: string, page: number) => {
    const first = firstPageIndex.get(chapterId);
    return first === undefined ? undefined : first + (rtl ? 1 - page : page - 1);
  };
  const pageCount = pages.data?.length ?? 0;
  const openingPage = Math.min(Math.max(opening.page, 1), pageCount);
  // Paged modes open on a page rather than the chapter's start; the strip opens at its top unless resuming
  const startIndex = pageCount && (paged || opening.page > 1) ? pageIndex(opening.chapterId, openingPage) : undefined;

  const openChapter = (chapter: IMangaChapter) => {
    // Already in the strip: scroll to it
    const first = firstPageIndex.get(chapter.id);
    if (first !== undefined && chapter.id !== opening.chapterId) {
      listRef.current?.scrollToIndex({ index: first, animated: true });
      return;
    }
    setOpening({
      chapterId: chapter.id,
      page: resumePage(useMangaProgressStore.getState().progress[progressKey], chapter.id),
    });
    setFlow([]);
    setZoomed(false);
    store.getState().showPage(chapter.id, 0, 0);
    if (isTV) remote.current?.focusPages();
  };

  // The source was changed for one that has this chapter: the reader opens it there, and the info page follows
  const switchSource = (source: ChapterSource) => {
    useProviderStore.getState().setProvider(MediaType.MANGA, source.provider);
    router.replace(
      readerHref({
        id,
        chapter: source.chapter.id,
        provider: source.provider,
        continued: '1',
        title: mangaTitle,
        image: mangaImage,
      }),
    );
  };

  // Back to this manga's info page if it opened the reader, else to it in the reader's place
  const allChapters = () => {
    const state = navigation.getState();
    const below = state?.routes[state.index - 1];
    if (below?.name === 'info/[mediaType]' && (below.params as { id?: string } | undefined)?.id === id) {
      router.back();
    } else {
      router.replace(infoHref({ mediaType: MediaType.MANGA, id, title: mangaTitle, image: mangaImage }));
    }
  };

  // A new mode starts where the reader is: the chapter and page on screen, unzoomed
  const changeMode = (mode: ReadingMode) => {
    if (mode === readingMode) return;
    const shown = store.getState();
    setOpening({ chapterId: shown.chapterId || opening.chapterId, page: Math.max(shown.page, 1) });
    setFlow([]);
    setZoomed(false);
    if (READING_MODES[mode].paged && READING_MODES[mode].horizontal) {
      setLastModes((modes) => ({ ...modes, paged: mode as 'paged-ltr' | 'paged-rtl' }));
    } else if (!READING_MODES[mode].paged) {
      setLastModes((modes) => ({ ...modes, strip: mode as 'long-strip' | 'long-strip-gaps' }));
    }
    updateSettings({ readingMode: mode });
  };

  // The slider's jumps: straight to the page, so a drag can follow the thumb (a scroll per step, not FlashList's
  // stepped scrollToIndex, which piles up under a drag)
  const jumpTo = (chapterId: string, page: number) => {
    const index = pageIndex(chapterId, page);
    const list = listRef.current;
    if (index === undefined || !list) return;
    if (zoomed) zoomPages.current.forEach((handle) => handle.zoomOut());
    const layout = list.getLayout(index);
    if (layout) list.scrollToOffset({ offset: horizontal ? layout.x : layout.y, animated: false });
    else list.scrollToIndex({ index, animated: false });
  };

  const prefetchNext = (chapterId: string) => {
    const following = adjacentChapters(chapterList, chapterId).next;
    if (!following || prefetchedChapters.current.has(following.id)) return;
    prefetchedChapters.current.add(following.id);
    prefetchChapter(queryClient, provider, following.id);
  };

  // The tap zones, once ever (and after they change), as the first chapter's first page shows
  const hintOnce = () => {
    if (hintChecked.current || isTV) return;
    hintChecked.current = true;
    const settings = useReaderSettingsStore.getState();
    if (!settings.showTapZonesOverlay || settings.tapZonesHintShown || settings.tapZones === 'disabled') return;
    store.getState().showHint();
    settings.update({ tapZonesHintShown: true });
  };

  const onPageShown = (item: Extract<ReaderItem, { kind: 'page' }>) => {
    const { chapterId, number, count } = item;
    store.getState().showPage(chapterId, number, count);
    const progress = useMangaProgressStore.getState();
    // A chapter counts as read once a page of it shows; its name waits for the chapter list
    const chapter = chapterById(chapterId);
    if (marked.current !== chapterId && (chapter || !chapters.isPending)) {
      marked.current = chapterId;
      progress.markRead(
        progressKey,
        { id: chapterId, title: chapterTitle(chapter) },
        { title: mangaTitle, image: mangaImage },
      );
      hintOnce();
    }
    progress.setPage(progressKey, chapterId, number, count);
    const sectionPages = sections.find((section) => section.chapterId === chapterId)?.pages ?? [];
    prefetchAhead(sectionPages, number - 1, prefetched.current);
    // Halfway through, the next chapter loads, so its end card says it's ready and it opens at once
    if (number >= count / 2) prefetchNext(chapterId);
  };

  const onPagesViewable = ({ viewableItems }: { viewableItems: ViewToken<ReaderItem>[] }) => {
    const visible = viewableItems.filter(({ index }) => index != null);
    if (!visible.length) return;
    if (paged) currentIndex.current = visible[0].index as number;
    if (isTV) remote.current?.onIndexShown(visible[0].index as number);
    const shownPages = visible.flatMap(({ item }) => (item.kind === 'page' ? [item] : []));
    if (!shownPages.length) return;
    const top = shownPages[0];
    // In the long strip the last page can be shorter than the screen and never be the topmost
    const last = paged
      ? undefined
      : shownPages.find((page) => page.chapterId === top.chapterId && page.number === page.count);
    onPageShown(last ?? top);
  };

  // An end card on screen: the chapter was read to its end, and the strip runs on into the next one
  const onEndsViewable = ({ viewableItems }: { viewableItems: ViewToken<ReaderItem>[] }) => {
    for (const { item } of viewableItems) {
      if (item.kind === 'page') continue;
      if (isTV && (paged || item.kind === 'end')) remote.current?.onCardShown(item.kind);
      else if (paged) store.getState().showCard(item.kind);
      if (item.kind !== 'end') continue;
      const chapterPages = sections.find((section) => section.chapterId === item.chapterId)?.pages.length ?? 0;
      if (chapterPages)
        useMangaProgressStore.getState().setPage(progressKey, item.chapterId, chapterPages, chapterPages);
      if (paged) continue;
      prefetchNext(item.chapterId);
      const following = adjacentChapters(chapterList, item.chapterId).next;
      const lastSection = flow.length ? flow[flow.length - 1] : opening.chapterId;
      if (following && lastSection === item.chapterId) setFlow((ids) => [...ids, following.id]);
    }
  };

  // By where the tap lands: the menu, or the next or previous (a page when paged, three quarters of a screen in
  // the long strip). With the menu or the tap zones showing, any tap just takes them away
  const tapAt = (x: number, y: number) => {
    const { menu, hint, toggleMenu, hideHint } = store.getState();
    if (menu) return toggleMenu();
    const action = tapActionAt(x / width, y / height, tapZones, invertTapZones, rtl);
    if (hint && action !== 'menu') return hideHint();
    if (action === 'menu') return toggleMenu();
    const list = listRef.current;
    if (!list) return;
    const forward = action === 'next' ? 1 : -1;
    if (!paged) {
      // Zoomed in, three quarters of what's on screen
      const step = (height * 0.75 * forward) / (stripZoom.current?.scale() ?? 1);
      const offset = list.getAbsoluteLastScrollOffset() + step;
      return list.scrollToOffset({ offset: Math.max(0, offset), animated: true });
    }
    // A zoomed page pans on toward the next one first, and turns once it's at that edge, zoomed back out
    const shown = items[currentIndex.current];
    const zoomedPage = shown?.kind === 'page' ? zoomPages.current.get(shown.page.img) : undefined;
    if (zoomedPage) {
      const toward = !horizontal ? (forward > 0 ? 'down' : 'up') : forward > 0 !== rtl ? 'right' : 'left';
      if (zoomedPage.panToward(toward)) return;
      zoomedPage.zoomOut();
    }
    const index = currentIndex.current + (rtl ? -forward : forward);
    if (index >= 0 && index < items.length) list.scrollToIndex({ index, animated: true });
  };

  const pageBox = { width: viewport?.width ?? width, height: viewport?.height ?? height };
  const renderItem = ({ item }: { item: ReaderItem }) => {
    if (item.kind !== 'page') {
      const chapter = chapterById(item.chapterId);
      const around = adjacentChapters(chapterList, item.chapterId);
      const target = item.kind === 'start' ? around.previous : around.next;
      // The strip opens at its start, so on TV it takes no focus there: the menu has the chapters
      if (!paged && item.kind === 'start') {
        return isTV ? (
          <View style={{ height: PAGE_GAP }} />
        ) : (
          <View style={{ paddingTop: topInset }}>
            <ChapterNav previous={around.previous} next={around.next} onOpen={openChapter} />
          </View>
        );
      }
      const card = {
        kind: item.kind,
        chapter,
        target,
        provider,
        providerName,
        onOpen: openChapter,
        onAllChapters: allChapters,
        flows: !paged,
        width: paged ? pageBox.width : width,
        height: paged ? pageBox.height : undefined,
      };
      if (isTV) {
        const sectionPages = sections.find((section) => section.chapterId === item.chapterId)?.pages ?? [];
        return (
          <TransitionPageTV
            {...card}
            edgePage={item.kind === 'end' ? sectionPages.at(-1) : sectionPages[0]}
            pageCount={sectionPages.length}
          />
        );
      }
      return <TransitionPage {...card} />;
    }
    if (paged) {
      const page = <ReaderPage page={item.page} {...pageBox} />;
      // Zooms with a double tap or a pinch; the tap zones come through its single tap. Keyed by page, so a
      // recycled cell starts unzoomed
      return isTV ? (
        page
      ) : (
        <ZoomablePage
          key={item.page.img}
          ref={(handle) => {
            if (!handle) return;
            zoomPages.current.set(item.page.img, handle);
            return () => {
              zoomPages.current.delete(item.page.img);
            };
          }}
          {...pageBox}
          onTap={tapAt}
          onZoomChange={setZoomed}>
          {page}
        </ZoomablePage>
      );
    }
    const content = <ReaderPage page={item.page} width={pageWidth} />;
    // Padded per page, so the chapter cards keep the full width. TV pages turn with the remote, not taps
    return isTV ? (
      <View style={{ paddingHorizontal: padding }}>{content}</View>
    ) : (
      <StripPage onTap={tapAt} style={{ paddingHorizontal: padding }}>
        {content}
      </StripPage>
    );
  };

  const ready = !!pages.data?.length;
  let body: React.ReactNode;
  if (pages.isLoading) {
    body = (
      <HUYStack
        testID="reader-loading"
        className="flex-1 items-center justify-center gap-3"
        style={{ paddingTop: topInset }}>
        <ActivityIndicator size="large" color={theme.muted} />
        <Text className="text-sm text-muted">{`Loading pages from ${providerName}…`}</Text>
      </HUYStack>
    );
  } else if (!ready) {
    body = (
      <Animated.View
        className="flex-1"
        style={[{ paddingTop: topInset }, reducedMotion ? undefined : motionStyles.fadeIn]}>
        <ReaderError
          id={id}
          provider={provider}
          providerName={providerName}
          chapter={current}
          error={pages.error}
          onRetry={() => pages.refetch()}
          onUseSource={switchSource}
        />
        <ChapterNav previous={previous} next={next} onOpen={openChapter} />
      </Animated.View>
    );
  } else {
    const listKey = `${opening.chapterId}-${readingMode}`;
    const list = (
      <FlashList
        testID="reader-pages"
        ref={listRef}
        // A new chapter, or mode, starts at its page
        key={listKey}
        data={items}
        keyExtractor={readerItemKey}
        // Paged, every item is one screen; as one type, the chapter's start (unmeasured when opening further in)
        // is estimated at the pages' measured size rather than a guess, which put every page after it off the
        // paging snap
        getItemType={paged ? undefined : (item) => item.kind}
        renderItem={renderItem}
        horizontal={horizontal}
        pagingEnabled={paged}
        scrollEnabled={!(paged && zoomed) && !isTV}
        renderScrollComponent={paged || isTV ? undefined : StripScrollView}
        initialScrollIndex={startIndex}
        ItemSeparatorComponent={gaps ? () => <View style={{ height: PAGE_GAP }} /> : undefined}
        contentContainerStyle={paged ? undefined : { paddingBottom: insets.bottom + 16 }}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        viewabilityConfigCallbackPairs={[
          { viewabilityConfig: PAGE_VIEWABILITY, onViewableItemsChanged: onPagesViewable },
          { viewabilityConfig: END_VIEWABILITY, onViewableItemsChanged: onEndsViewable },
        ]}
      />
    );
    body = (
      <View
        className="flex-1"
        onLayout={({ nativeEvent: { layout } }) =>
          setViewport((size) =>
            size?.width === layout.width && size.height === layout.height
              ? size
              : { width: layout.width, height: layout.height },
          )
        }>
        {(!paged || viewport) &&
          (paged || isTV ? (
            list
          ) : (
            // Zoomed with the list: a new chapter or mode starts unzoomed
            <StripZoom key={listKey} ref={stripZoom} width={width} height={viewport?.height ?? height}>
              {list}
            </StripZoom>
          ))}
        {showPageNumber && <PagePill />}
        {!isTV && <TapZonesOverlay rtl={rtl} />}
      </View>
    );
  }

  return (
    // The list keeps the header's room itself, so hiding the menu (and the system bars) moves nothing
    <ReaderStoreContext value={store}>
      <View
        testID="reader-screen"
        className="flex-1"
        style={{ backgroundColor: background === 'theme' ? theme.screenBackground : BACKGROUNDS[background] }}>
        {keepScreenOn && <KeepAwake />}
        {body}
        {isTV ? (
          <ReaderMenuTV
            ref={remote}
            ready={ready}
            series={mangaTitle}
            chapters={chapterList}
            openedChapterId={opening.chapterId}
            readingMode={readingMode}
            pagedMode={lastModes.paged}
            stripMode={lastModes.strip}
            listRef={listRef}
            currentIndexRef={currentIndex}
            itemCount={items.length}
            height={height}
            onModeChange={changeMode}
            onOpenChapter={openChapter}
            onAllChapters={allChapters}
            onJump={jumpTo}
            onPageIndex={(chapterId, page) => pageIndex(chapterId, page)}
          />
        ) : (
          <ReaderMenu
            ready={ready}
            series={mangaTitle}
            chapters={chapterList}
            openedChapterId={opening.chapterId}
            readingMode={readingMode}
            pagedMode={lastModes.paged}
            stripMode={lastModes.strip}
            onModeChange={changeMode}
            onOpenChapter={openChapter}
            onJump={jumpTo}
          />
        )}
        <ReaderSettingsSheet readingMode={readingMode} onModeChange={changeMode} />
      </View>
    </ReaderStoreContext>
  );
};

export default Read;
