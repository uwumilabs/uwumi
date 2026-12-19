import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { haptics } from '@/lib/haptics';
import type { PageScroll } from '@/features/info/hooks/pageScroll';
import { fadeIn, fadeOut } from '@/utils/motion';

const THUMB_HEIGHT = 48;
// The touch area at the screen's right edge, wider than the thumb
const HIT_WIDTH = 32;

interface EpisodeScrubberProps {
  scroll: PageScroll;
  /** Where the page is scrolled when the episodes start under the pinned strip */
  pinnedAt: SharedValue<number>;
  /** From the screen's top: the pinned strip's bottom edge */
  top: number;
  bottom: number;
  /** How many episodes the list shows, and the number to show for one */
  count: number;
  labelOf: (index: number) => string;
  /**
   * Dragging moves the list: `fraction` is how far along the episodes the thumb is (0–1), which the page turns into a
   * scroll offset. A plain offset, not FlashList's `scrollToIndex`, whose steps across renders would pile up
   * and leave the list blank until the finger lifts.
   */
  onScrub: (fraction: number) => void;
  /** A tap on the thumb: the "Go to episode" sheet */
  onTap: () => void;
}

/**
 * Fast scrolling for a long episode list: a thumb at the right edge that follows the page and, dragged, moves through
 * the episodes with a bubble saying which one, as the Photos app's does
 */
export const EpisodeScrubber = ({
  scroll,
  pinnedAt,
  top,
  bottom,
  count,
  labelOf,
  onScrub,
  onTap,
}: EpisodeScrubberProps) => {
  const trackHeight = useSharedValue(0);
  const dragging = useSharedValue(false);
  const dragFraction = useSharedValue(0);
  const lastIndex = useSharedValue(-1);
  const [label, setLabel] = useState('');
  // On the JS thread: the label and the list's scroll for an episode the drag reached
  const scrubbed = (index: number, at: number) => {
    setLabel(labelOf(index));
    onScrub(at);
  };

  // Where the thumb sits, 0–1: under the finger while dragging, else following the page
  const fraction = useDerivedValue(() => {
    if (dragging.get()) return dragFraction.get();
    const span = scroll.max.get() - pinnedAt.get();
    return span > 0 ? Math.min(1, Math.max(0, (scroll.y.get() - pinnedAt.get()) / span)) : 0;
  });

  const scrubTo = (y: number) => {
    'worklet';
    const height = trackHeight.get() - THUMB_HEIGHT;
    if (height <= 0) return;
    const value = Math.min(1, Math.max(0, (y - THUMB_HEIGHT / 2) / height));
    dragFraction.set(value);
    const index = Math.round(value * (count - 1));
    if (index === lastIndex.get()) return;
    lastIndex.set(index);
    scheduleOnRN(scrubbed, index, value);
  };

  const pan = usePanGesture({
    activeOffsetY: [-4, 4],
    onActivate: (event) => {
      'worklet';
      dragging.set(true);
      lastIndex.set(-1);
      scheduleOnRN(haptics.selection);
      scrubTo(event.y);
    },
    onUpdate: (event) => {
      'worklet';
      scrubTo(event.y);
    },
    onDeactivate: () => {
      'worklet';
      dragging.set(false);
    },
  });
  const tap = useTapGesture({
    onDeactivate: (event) => {
      'worklet';
      if (!event.canceled) scheduleOnRN(onTap);
    },
  });
  const gesture = useCompetingGestures(pan, tap);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: fraction.get() * Math.max(0, trackHeight.get() - THUMB_HEIGHT) }],
    width: dragging.get() ? 6 : 4,
  }));
  const bubbleStyle = useAnimatedStyle(() => ({
    opacity: dragging.get() ? 1 : 0,
    transform: [{ translateY: fraction.get() * Math.max(0, trackHeight.get() - THUMB_HEIGHT) + 4 }],
  }));

  return (
    <Animated.View
      entering={fadeIn}
      exiting={fadeOut}
      pointerEvents="box-none"
      style={{ position: 'absolute', right: 0, top, bottom }}
      onLayout={(event) => trackHeight.set(event.nativeEvent.layout.height)}>
      <GestureDetector gesture={gesture}>
        <View
          testID="episode-scrubber"
          accessibilityRole="adjustable"
          accessibilityLabel="Episodes, go to"
          style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: HIT_WIDTH }}>
          <Animated.View
            className="absolute right-0.5 rounded-full bg-accent"
            style={[{ top: 0, height: THUMB_HEIGHT }, thumbStyle]}
          />
        </View>
      </GestureDetector>
      <Animated.View
        pointerEvents="none"
        className="absolute right-4 h-10 flex-row items-center gap-1.5 rounded-xl bg-overlay px-3.5 shadow-lg"
        style={[{ top: 0 }, bubbleStyle]}>
        <Text className="text-[13px] text-muted">Ep</Text>
        <Text className="text-[17px] font-bold text-foreground" style={{ fontVariant: ['tabular-nums'] }}>
          {label}
        </Text>
      </Animated.View>
    </Animated.View>
  );
};
