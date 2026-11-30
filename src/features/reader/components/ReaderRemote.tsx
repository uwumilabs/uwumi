import React, { useEffect, useEffectEvent, useImperativeHandle, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TVEventHandler, View } from 'react-native';
import { Stack } from 'expo-router';
import type { FlashListRef } from '@shopify/flash-list';
import type { IMangaChapter } from 'react-native-consumet';
import { Progress } from '@/components/native/progress/Progress';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Button } from '@/components/ui/Button';
import { TabRow } from '@/components/ui/HorizontalTabs';
import { IoniconsIcon } from '@/components/ui/Icons';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { useBackHandler } from '@/hooks/useBackHandler';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { READING_MODES, type ReadingMode } from '@/stores/useReaderSettingsStore';
import { adjacentChapters } from '@/utils/manga';
import { chapterLabel, type ReaderItem } from '@/features/reader/pages';
import { useReaderStore, useReaderStoreApi } from '@/features/reader/stores/useReaderStore';
import { type ModeTab, modeTab, modeTabs } from './ReaderMenuBar';

/** TV: the long strip's column, as wide as a typical page (width / height) that fits the screen's height */
export const TV_COLUMN_RATIO = 0.7;

// react-native-tvos adds requestTVFocus to views; its types don't list it
type FocusableView = { requestTVFocus?: () => void };

export interface ReaderRemoteHandle {
  /** A chapter card is all on screen: the remote moves onto its main button */
  onCardShown: (kind: 'start' | 'end') => void;
  /** Paged: the item now on screen, which a turn still on its way to it has reached */
  onIndexShown: (index: number) => void;
  /** The pages take the focus back (a new chapter opened) */
  focusPages: () => void;
}

interface ReaderRemoteProps {
  ref: React.Ref<ReaderRemoteHandle>;
  ready: boolean;
  series?: string;
  chapters: IMangaChapter[];
  openedChapterId: string;
  readingMode: ReadingMode;
  pagedMode: ReadingMode;
  stripMode: ReadingMode;
  listRef: React.RefObject<FlashListRef<ReaderItem> | null>;
  /** The item on screen in the paged modes */
  currentIndexRef: React.RefObject<number>;
  itemCount: number;
  height: number;
  onModeChange: (mode: ReadingMode) => void;
  onOpenChapter: (chapter: IMangaChapter) => void;
  onAllChapters: () => void;
  onJump: (chapterId: string, page: number) => void;
  onPageIndex: (chapterId: string, page: number) => number | undefined;
}

/**
 * The TV reader's remote. Left and Right turn pages in the book's direction, Up and Down scroll the long strip (or turn
 * vertical pages); OK opens the menu (series and chapter, a page track that Left and Right move along, the chapters,
 * the reading mode and the settings) and Back closes it before it leaves. Past the last page, the end card takes the
 * focus on Read. While reading, the focus rests on one view over the pages, which no direction leads out of.
 */
export const ReaderRemote = ({
  ref,
  ready,
  series,
  chapters,
  openedChapterId,
  readingMode,
  pagedMode,
  stripMode,
  listRef,
  currentIndexRef,
  itemCount,
  height,
  onModeChange,
  onOpenChapter,
  onAllChapters,
  onJump,
  onPageIndex,
}: ReaderRemoteProps) => {
  const theme = useCurrentTheme();
  const store = useReaderStoreApi();
  const menu = useReaderStore((state) => state.menu);
  const shownId = useReaderStore((state) => state.chapterId);
  const page = useReaderStore((state) => state.page);
  const count = useReaderStore((state) => state.count);
  // Mounted again to take the focus back: a view that can take it then asks for it as it mounts
  const [catcherKey, setCatcherKey] = useState(0);
  // Where a turn still scrolling is going, so presses faster than the scroll add up rather than start from the page
  // passing by
  const pendingTurn = useRef<number | null>(null);
  const trackFocused = useRef(false);
  const { paged, horizontal, rtl } = READING_MODES[readingMode];
  const { previous, next } = adjacentChapters(chapters, shownId || openedChapterId);
  const chapter = chapters.find(({ id }) => id === (shownId || openedChapterId));

  const focusPages = () => setCatcherKey((key) => key + 1);

  // The chapter a card opens: the next one after the last page, the previous one before the first
  const cardTarget = (kind: 'start' | 'end') => (kind === 'end' ? next : previous);
  // OK on the pages: the card's button the remote is on, or else the menu
  const select = () => {
    const { card, cardAction, setMenu } = store.getState();
    if (!card) return setMenu(true);
    const target = cardTarget(card);
    if (cardAction === 'read' && target) onOpenChapter(target);
    else onAllChapters();
  };

  useImperativeHandle(ref, () => ({
    onIndexShown: (index) => {
      if (pendingTurn.current === index) pendingTurn.current = null;
    },
    onCardShown: (kind) => {
      const state = store.getState();
      if (state.card === kind) return;
      state.showCard(kind, cardTarget(kind) ? 'read' : 'all');
    },
    focusPages,
  }));

  // A page further on (1) or back (-1), in the book's direction. Scrolled to its exact offset: FlashList's stepped
  // scrollToIndex piles up under quick presses
  const turn = (step: 1 | -1) => {
    const list = listRef.current;
    if (!list) return;
    let index: number | undefined;
    // A press while the last turn still scrolls jumps straight there: Android leaves a paged scroll view between
    // pages when its animated scrolls keep interrupting each other
    const shown = store.getState();
    const current = paged ? currentIndexRef.current : onPageIndex(shown.chapterId, Math.max(shown.page, 1));
    const from = pendingTurn.current ?? current;
    const animated = pendingTurn.current === null;
    if (from !== undefined) {
      index = Math.max(0, Math.min(itemCount - 1, from + (rtl ? -step : step)));
      pendingTurn.current = index === current ? null : index;
    }
    const layout = index === undefined ? undefined : list.getLayout(index);
    if (layout) list.scrollToOffset({ offset: horizontal ? layout.x : layout.y, animated });
    else
      list.scrollToOffset({ offset: Math.max(0, list.getAbsoluteLastScrollOffset() + step * height), animated: true });
  };
  const scroll = (step: 1 | -1) => {
    const list = listRef.current;
    if (!list) return;
    const offset = list.getAbsoluteLastScrollOffset() + step * height * 0.75;
    list.scrollToOffset({ offset: Math.max(0, offset), animated: true });
  };

  // The remote's keys, while the reader is on screen; the menu and the end card take theirs through the focus
  const onKey = useEffectEvent((eventType: string) => {
    const { menu: menuShown, settings } = store.getState();
    if (settings || !ready) return;
    const forward = rtl ? 'left' : 'right';
    const backward = rtl ? 'right' : 'left';
    if (menuShown) {
      // The page track: Right moves along it, whatever the book's direction
      if (!trackFocused.current || (eventType !== 'left' && eventType !== 'right')) return;
      const shown = store.getState();
      const target = Math.max(1, Math.min(shown.count, shown.page + (eventType === 'right' ? 1 : -1)));
      if (target === shown.page) return;
      shown.showPage(shown.chapterId, target, shown.count);
      onJump(shown.chapterId, target);
      return;
    }
    // On a chapter card, the way back to the pages turns to them, and Up and Down move between its buttons (past them,
    // the strip scrolls on)
    const { card, cardAction, setCardAction } = store.getState();
    if (card) {
      const toPages = card === 'end' ? backward : forward;
      if (eventType === toPages) return turn(card === 'end' ? -1 : 1);
      if (eventType !== 'up' && eventType !== 'down') return;
      const hasTarget = !!cardTarget(card);
      if (eventType === 'down' && cardAction === 'read') return setCardAction('all');
      if (eventType === 'up' && cardAction === 'all' && hasTarget) return setCardAction('read');
      if (!paged) return scroll(eventType === 'down' ? 1 : -1);
      if (!horizontal && eventType === (card === 'end' ? 'up' : 'down')) turn(card === 'end' ? -1 : 1);
      return;
    }
    if (eventType === forward) turn(1);
    else if (eventType === backward) turn(-1);
    else if (eventType === 'down' || eventType === 'up') {
      const step = eventType === 'down' ? 1 : -1;
      if (!paged) scroll(step);
      else if (!horizontal) turn(step);
    }
  });
  useEffect(() => {
    const subscription = TVEventHandler.addListener(({ eventType }) => onKey(eventType));
    return () => subscription?.remove();
  }, []);

  useBackHandler(menu, () => {
    store.getState().setMenu(false);
    focusPages();
    return true;
  });

  return (
    <>
      {/* TV has no touch, so no header: the menu names the chapter */}
      <Stack.Screen options={{ headerShown: false }} />
      {ready && (
        // No ring: the pages themselves are what's focused. OK opens the menu
        <Pressable
          key={catcherKey}
          testID="reader-remote"
          ref={(view) => {
            if (view && !menu) (view as FocusableView).requestTVFocus?.();
          }}
          focusable={!menu}
          accessibilityLabel="Pages. Press OK for the menu"
          onPress={select}
          style={StyleSheet.absoluteFill}
        />
      )}
      {menu && ready && (
        <View testID="reader-menu" className="absolute inset-x-12 bottom-8 gap-5 rounded-[24px] bg-surface/95 p-6">
          <HUXStack className="items-center gap-4">
            <HUYStack className="flex-1 gap-0.5">
              {!!series && <Text className="text-base text-muted">{series}</Text>}
              <Text className="text-2xl font-bold text-foreground">{chapterLabel(chapter)}</Text>
            </HUYStack>
            <Button
              testID="reader-settings"
              variant="secondary"
              className="h-12 gap-2 rounded-xl bg-overlay px-4"
              onPress={() => store.getState().setSettingsOpen(true)}>
              <IoniconsIcon name="options-outline" size={18} color={theme.foreground} />
              <Button.Label className="text-foreground">Reader settings</Button.Label>
            </Button>
          </HUXStack>
          <TVFocusWrapper
            testID="reader-page-slider"
            ref={(view) => {
              if (view) (view as FocusableView).requestTVFocus?.();
            }}
            focusScale={1}
            focusBorderRadius={12}
            accessibilityLabel={`Page ${page} of ${count}. Left and Right move along`}
            onFocus={() => {
              trackFocused.current = true;
            }}
            onBlur={() => {
              trackFocused.current = false;
            }}
            className="gap-2 rounded-xl px-2 py-3">
            <Progress value={count ? (page / count) * 100 : 0} />
            <HUXStack className="justify-between">
              <Text className="text-base text-muted" style={{ fontVariant: ['tabular-nums'] }}>{`Page ${page}`}</Text>
              <Text className="text-base text-muted" style={{ fontVariant: ['tabular-nums'] }}>{`of ${count}`}</Text>
            </HUXStack>
          </TVFocusWrapper>
          <HUXStack className="items-center gap-3">
            <Button
              testID="reader-menu-previous"
              variant="secondary"
              className="h-12 gap-2 rounded-xl bg-overlay px-4"
              isDisabled={!previous}
              onPress={() => previous && onOpenChapter(previous)}>
              <IoniconsIcon name="play-skip-back" size={18} color={theme.foreground} />
              <Button.Label className="text-foreground">Previous chapter</Button.Label>
            </Button>
            <Button
              testID="reader-menu-next"
              variant="secondary"
              className="h-12 gap-2 rounded-xl bg-overlay px-4"
              isDisabled={!next}
              onPress={() => next && onOpenChapter(next)}>
              <Button.Label className="text-foreground">Next chapter</Button.Label>
              <IoniconsIcon name="play-skip-forward" size={18} color={theme.foreground} />
            </Button>
            <View className="flex-1">
              <TabRow
                look="pill"
                trackClassName="bg-surface-tertiary"
                testID="reader-mode"
                tabs={modeTabs(pagedMode)}
                value={modeTab(readingMode)}
                onChange={(tab) =>
                  onModeChange(
                    ({ paged: pagedMode, vertical: 'paged-vertical', webtoon: stripMode } as const)[tab as ModeTab],
                  )
                }
              />
            </View>
          </HUXStack>
        </View>
      )}
    </>
  );
};
