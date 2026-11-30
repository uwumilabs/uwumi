import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Slider } from '@/components/ui/heroui';
import { HUXStack } from '@/components/ui/ui-primitives';
import { useReaderStore } from '@/features/reader/stores/useReaderStore';

interface PageSliderProps {
  /** Jumps the list to a page of the chapter on screen */
  onJump: (chapterId: string, page: number) => void;
}

const TABULAR = { fontVariant: ['tabular-nums' as const] };

/** The chapter on screen's pages: "Page 7" of 19, dragged to jump (the pages follow the thumb as it moves) */
export const PageSlider = ({ onJump }: PageSliderProps) => {
  const chapterId = useReaderStore((state) => state.chapterId);
  const page = useReaderStore((state) => state.page);
  const count = useReaderStore((state) => state.count);
  const showPage = useReaderStore((state) => state.showPage);
  const [dragged, setDragged] = useState<number | null>(null);
  const shown = dragged ?? Math.max(page, 1);

  const jump = (value: number | number[]) => {
    const target = Array.isArray(value) ? value[0] : value;
    if (target === shown) return;
    setDragged(target);
    showPage(chapterId, target, count);
    onJump(chapterId, target);
  };

  return (
    <View className="flex-1 gap-1.5">
      <Slider
        testID="reader-page-slider"
        aria-label="Page"
        value={shown}
        minValue={1}
        // A one-page chapter has nowhere to go; the slider needs a range all the same
        maxValue={Math.max(count, 2)}
        step={1}
        isDisabled={count < 2}
        onChange={jump}
        onChangeEnd={() => setDragged(null)}>
        <Slider.Track
          className="h-5 bg-transparent"
          background={<Slider.TrackBackground className="inset-x-0 top-2 bottom-2 rounded-sm bg-foreground/15" />}>
          <Slider.Fill className="top-2 bottom-2 rounded-sm bg-accent" />
          <Slider.Thumb
            classNames={{
              thumbContainer: 'size-[18px] rounded-full bg-accent p-0',
              thumbKnob: 'bg-accent shadow-none',
            }}
          />
        </Slider.Track>
      </Slider>
      <HUXStack className="justify-between">
        <Text className="text-xs text-muted" style={TABULAR}>{`Page ${shown}`}</Text>
        <Text className="text-xs text-muted" style={TABULAR}>{`of ${count || '–'}`}</Text>
      </HUXStack>
    </View>
  );
};
