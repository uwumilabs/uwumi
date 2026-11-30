import React from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IMangaChapter } from 'react-native-consumet';
import { Button } from '@/components/ui/Button';
import { TabRow } from '@/components/ui/HorizontalTabs';
import { MaterialIconsIcon } from '@/components/ui/Icons';
import { HUXStack } from '@/components/ui/ui-primitives';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { READING_MODES, type ReadingMode } from '@/stores/useReaderSettingsStore';
import { adjacentChapters } from '@/utils/manga';
import { useReaderStore } from '@/features/reader/stores/useReaderStore';
import { PageSlider } from './PageSlider';

export type ModeTab = 'paged' | 'vertical' | 'webtoon';

/** The bar's three modes: sideways pages (in the book's direction), pages top to bottom, and the long strip */
export const modeTab = (mode: ReadingMode): ModeTab =>
  mode === 'paged-vertical' ? 'vertical' : READING_MODES[mode].paged ? 'paged' : 'webtoon';

export const modeTabs = (pagedMode: ReadingMode) => [
  { key: 'paged', label: READING_MODES[pagedMode].rtl ? 'Right to left' : 'Left to right' },
  { key: 'vertical', label: 'Vertical' },
  { key: 'webtoon', label: 'Webtoon' },
];

interface ReaderMenuBarProps {
  chapters: IMangaChapter[];
  openedChapterId: string;
  readingMode: ReadingMode;
  /** The sideways mode and the strip the tabs go back to: the last of each used */
  pagedMode: ReadingMode;
  stripMode: ReadingMode;
  onModeChange: (mode: ReadingMode) => void;
  onOpenChapter: (chapter: IMangaChapter) => void;
  onJump: (chapterId: string, page: number) => void;
}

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

/**
 * The menu's bottom half, floating over the pages: the previous and next chapter either side of the page slider, and
 * the reading mode under them. Mounted only while the menu shows, so a page turn doesn't render it hidden.
 */
export const ReaderMenuBar = ({
  chapters,
  openedChapterId,
  readingMode,
  pagedMode,
  stripMode,
  onModeChange,
  onOpenChapter,
  onJump,
}: ReaderMenuBarProps) => {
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
