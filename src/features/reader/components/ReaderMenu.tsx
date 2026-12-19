import React, { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SystemBars } from 'react-native-edge-to-edge';
import type { IMangaChapter } from 'react-native-consumet/core';
import { NativeSlider } from '@/components/native/slider/NativeSlider';
import { Button } from '@/components/ui/Button';
import { TabRow } from '@/components/ui/HorizontalTabs';
import { IoniconsIcon, MaterialIconsIcon } from '@/components/ui/Icons';
import { LinearGradient } from '@/components/ui/LinearGradient';
import { HUXStack, RippleButton } from '@/components/ui/ui-primitives';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { GLASS_HEADER } from '@/hooks/useNativeHeaderOptions';
import { READING_MODES, type ReadingMode } from '@/stores/useReaderSettingsStore';
import { adjacentChapters } from '@/utils/manga';
import { chapterLabel } from '@/features/reader/pages';
import { useReaderStore } from '@/features/reader/stores/useReaderStore';

export type ModeTab = 'paged' | 'vertical' | 'webtoon';

/** The menu's three modes: sideways pages (in the book's direction), pages top to bottom, and the long strip */
export const modeTab = (mode: ReadingMode): ModeTab =>
  mode === 'paged-vertical' ? 'vertical' : READING_MODES[mode].paged ? 'paged' : 'webtoon';

export const modeTabs = (pagedMode: ReadingMode) => [
  { key: 'paged', label: READING_MODES[pagedMode].rtl ? 'Right to left' : 'Left to right' },
  { key: 'vertical', label: 'Vertical' },
  { key: 'webtoon', label: 'Webtoon' },
];

interface ReaderMenuProps {
  /** The pages are on screen. Until then the header stays, for its back button, and the bar waits */
  ready: boolean;
  series?: string;
  chapters: IMangaChapter[];
  /** The chapter the reader opened, until a page of one shows */
  openedChapterId: string;
  readingMode: ReadingMode;
  /** The sideways mode and the strip the tabs go back to: the last of each used */
  pagedMode: ReadingMode;
  stripMode: ReadingMode;
  onModeChange: (mode: ReadingMode) => void;
  onOpenChapter: (chapter: IMangaChapter) => void;
  /** Jumps the list to a page of the chapter on screen */
  onJump: (chapterId: string, page: number) => void;
}

/**
 * The phone reader's menu, shown and hidden together with a tap: the native header on top and a bar floating at the
 * bottom. TV's is `ReaderMenuTV`. The header and the bar each read the store themselves, so a page turn renders only
 * what shows it.
 */
export const ReaderMenu = ({ ready, series, chapters, openedChapterId, ...bar }: ReaderMenuProps) => (
  <>
    <Header ready={ready} series={series} chapters={chapters} openedChapterId={openedChapterId} />
    {ready && <Bar chapters={chapters} openedChapterId={openedChapterId} {...bar} />}
  </>
);

// --- The header ---

const Title = ({ series, chapter }: { series?: string; chapter: string }) => (
  <View className={Platform.OS === 'ios' ? 'items-center' : undefined}>
    {!!series && (
      <Text className="text-xs text-foreground/80" numberOfLines={1}>
        {series}
      </Text>
    )}
    <Text className="text-base font-bold text-foreground" numberOfLines={1}>
      {chapter}
    </Text>
  </View>
);

/**
 * The native header over the pages, naming the series and the chapter on screen, with the reader settings: frosted
 * glass on iOS, as the info page's, and a shade on Android. It hides with the system bars, and takes no room from the
 * pages, so showing it moves nothing.
 */
const Header = ({
  ready,
  series,
  chapters,
  openedChapterId,
}: Pick<ReaderMenuProps, 'ready' | 'series' | 'chapters' | 'openedChapterId'>) => {
  const theme = useCurrentTheme();
  const menu = useReaderStore((state) => state.menu);
  const shownId = useReaderStore((state) => state.chapterId);
  const setSettingsOpen = useReaderStore((state) => state.setSettingsOpen);
  const shown = menu || !ready;
  const chapter = chapters.find(({ id }) => id === (shownId || openedChapterId));
  const label = chapter ? chapterLabel(chapter) : '';
  const shade = theme.screenBackground;

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: shown,
          // iOS hides the status bar per screen
          statusBarHidden: !shown,
          statusBarAnimation: 'fade',
          headerTitleAlign: Platform.OS === 'ios' ? 'center' : 'left',
          headerTitle: () => <Title series={series} chapter={label} />,
          ...(Platform.OS === 'ios'
            ? GLASS_HEADER
            : {
                headerBackground: () => (
                  <LinearGradient colors={[`${shade}d9`, `${shade}00`]} style={StyleSheet.absoluteFill} />
                ),
              }),
          headerRight: ready
            ? () => (
                <RippleButton
                  testID="reader-settings"
                  tvFocus="fill"
                  accessibilityLabel="Reader settings"
                  onPress={() => setSettingsOpen(true)}>
                  <IoniconsIcon name="options-outline" size={22} color={theme.foreground} />
                </RippleButton>
              )
            : undefined,
        }}
      />
      <StatusBar animated hidden={!shown} style={theme.isDark ? 'light' : 'dark'} />
      <SystemBars hidden={!shown} />
    </>
  );
};

// --- The bar ---

const ChapterButton = ({
  chapter,
  direction,
  side,
  onOpen,
}: {
  chapter?: IMangaChapter;
  direction: 'previous' | 'next';
  /** Its end of the bar, which its arrow points to */
  side: 'left' | 'right';
  onOpen: (chapter: IMangaChapter) => void;
}) => {
  const theme = useCurrentTheme();
  return (
    <Button
      testID={`reader-menu-${direction}`}
      isIconOnly
      variant="secondary"
      className="size-10 rounded-full bg-overlay"
      isDisabled={!chapter}
      accessibilityLabel={direction === 'previous' ? 'Previous chapter' : 'Next chapter'}
      onPress={() => chapter && onOpen(chapter)}>
      <MaterialIconsIcon
        name={side === 'left' ? 'keyboard-double-arrow-left' : 'keyboard-double-arrow-right'}
        size={20}
        color={theme.foreground}
      />
    </Button>
  );
};

const TABULAR = { fontVariant: ['tabular-nums' as const] };

/** The chapter on screen's pages: "Page 7" of 19, dragged to jump (the pages follow the thumb as it moves) */
const PageSlider = ({ onJump, rtl }: { onJump: ReaderMenuProps['onJump']; rtl?: boolean }) => {
  const theme = useCurrentTheme();
  const chapterId = useReaderStore((state) => state.chapterId);
  const page = useReaderStore((state) => state.page);
  const count = useReaderStore((state) => state.count);
  const showPage = useReaderStore((state) => state.showPage);
  const [dragged, setDragged] = useState<number | null>(null);
  const shown = dragged ?? Math.max(page, 1);
  // A one-page chapter has nowhere to go; the slider needs a range all the same
  const max = Math.max(count, 2);

  const jump = (value: number) => {
    const target = Math.min(max, Math.max(1, Math.round(value)));
    if (target === shown) return;
    setDragged(target);
    showPage(chapterId, target, count);
    onJump(chapterId, target);
  };

  return (
    <View className="flex-1 gap-1">
      <NativeSlider
        testID="reader-page-slider"
        value={shown}
        min={1}
        max={max}
        step={1}
        // Right to left: page 1 at the right end, as the pages run
        rtl={rtl}
        disabled={count < 2}
        width="100%"
        colors={{ thumb: theme.accent, active: theme.accent, inactive: `${theme.foreground}26` }}
        onValueChange={jump}
        onSlidingEnd={() => setDragged(null)}
      />
      <HUXStack className={rtl ? 'flex-row-reverse justify-between' : 'justify-between'}>
        <Text className="text-xs text-muted" style={TABULAR}>{`Page ${shown}`}</Text>
        <Text className="text-xs text-muted" style={TABULAR}>{`of ${count || '–'}`}</Text>
      </HUXStack>
    </View>
  );
};

/**
 * Floating over the pages: the previous and next chapter either side of the page slider, and the reading mode under
 * them. Mounted only while the menu shows, so a page turn doesn't render it hidden.
 */
const Bar = ({
  chapters,
  openedChapterId,
  readingMode,
  pagedMode,
  stripMode,
  onModeChange,
  onOpenChapter,
  onJump,
}: Omit<ReaderMenuProps, 'ready' | 'series'>) => {
  const insets = useSafeAreaInsets();
  const menu = useReaderStore((state) => state.menu);
  const shownId = useReaderStore((state) => state.chapterId);
  if (!menu) return null;
  const { previous, next } = adjacentChapters(chapters, shownId || openedChapterId);
  // Right to left mirrors the row: the next chapter on the left, where the pages run to
  const { rtl } = READING_MODES[readingMode];
  const modes: Record<ModeTab, ReadingMode> = { paged: pagedMode, vertical: 'paged-vertical', webtoon: stripMode };

  return (
    <Animated.View
      testID="reader-menu"
      entering={FadeInDown.duration(180)}
      exiting={FadeOutDown.duration(150)}
      className="absolute inset-x-3"
      style={{ bottom: Math.max(insets.bottom - 4, 12) }}>
      <View className="gap-3 rounded-[22px] bg-surface/95 px-3.5 pb-3 pt-3.5">
        <HUXStack className="items-center gap-2.5">
          <ChapterButton
            chapter={rtl ? next : previous}
            direction={rtl ? 'next' : 'previous'}
            side="left"
            onOpen={onOpenChapter}
          />
          <PageSlider onJump={onJump} rtl={rtl} />
          <ChapterButton
            chapter={rtl ? previous : next}
            direction={rtl ? 'previous' : 'next'}
            side="right"
            onOpen={onOpenChapter}
          />
        </HUXStack>
        <TabRow
          look="pill"
          trackClassName="bg-surface-tertiary"
          testID="reader-mode"
          tabs={modeTabs(pagedMode)}
          value={modeTab(readingMode)}
          onChange={(tab) => onModeChange(modes[tab as ModeTab])}
        />
      </View>
    </Animated.View>
  );
};
