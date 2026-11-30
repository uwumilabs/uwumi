import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { NativeSlider } from '@/components/native/slider/NativeSlider';
import { HUXStack } from '@/components/ui/ui-primitives';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useReaderStore } from '@/features/reader/stores/useReaderStore';

interface PageSliderProps {
  /** Jumps the list to a page of the chapter on screen */
  onJump: (chapterId: string, page: number) => void;
  /** Right to left: page 1 at the right end, as the pages run */
  rtl?: boolean;
}

const TABULAR = { fontVariant: ['tabular-nums' as const] };

/** The chapter on screen's pages: "Page 7" of 19, dragged to jump (the pages follow the thumb as it moves) */
export const PageSlider = ({ onJump, rtl }: PageSliderProps) => {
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
