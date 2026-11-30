import React, { createContext, useContext, useImperativeHandle } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import {
  GestureDetector,
  ScrollView as GestureScrollView,
  useExclusiveGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';

// Mihon's long strip: a double tap zooms to twice the size, a pinch up to three times
const DOUBLE_TAP_SCALE = 2;
const MAX_SCALE = 3;
const ZOOM = { duration: 220 };
// A finger that moves further is scrolling, not tapping
const TAP_SLOP = 10;

export interface StripZoomHandle {
  /** How far the strip is zoomed in, 1 when it isn't */
  scale: () => number;
}

interface StripZoomContextValue {
  gesture: ReturnType<typeof useSimultaneousGestures>;
  /** Zooms in on a point of the screen, or back out when zoomed */
  toggleAt: (x: number, y: number) => void;
}

const StripZoomContext = createContext<StripZoomContextValue | null>(null);

interface StripZoomProps {
  ref?: React.Ref<StripZoomHandle>;
  width: number;
  height: number;
  children: React.ReactNode;
}

/**
 * The long strip zoomed as a whole, as Mihon's is: a pinch, or a double tap on a page, scales the list around the
 * fingers, a drag pans it sideways while it still scrolls up and down, and the edges stay off the screen. The list
 * scrolls with `StripScrollView`, so it keeps scrolling under a pinch or a pan rather than one cancelling the other.
 */
export const StripZoom = ({ ref, width, height, children }: StripZoomProps) => {
  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const start = useSharedValue({ scale: 1, x: 0, y: 0 });
  const zoomed = useDerivedValue(() => scale.get() > 1);

  useImperativeHandle(ref, () => ({ scale: () => start.get().scale }));

  const clamp = (value: number, zoom: number, size: number) => {
    'worklet';
    const limit = (size * (zoom - 1)) / 2;
    return Math.min(limit, Math.max(-limit, value));
  };
  const zoomTo = (zoom: number, x: number, y: number) => {
    'worklet';
    scale.set(withTiming(zoom, ZOOM));
    translateX.set(withTiming(x, ZOOM));
    translateY.set(withTiming(y, ZOOM));
    start.set({ scale: zoom, x, y });
  };
  const toggleAt = (x: number, y: number) => {
    'worklet';
    if (start.get().scale > 1) return zoomTo(1, 0, 0);
    // The spot tapped stays under the finger
    zoomTo(
      DOUBLE_TAP_SCALE,
      clamp((width / 2 - x) * (DOUBLE_TAP_SCALE - 1), DOUBLE_TAP_SCALE, width),
      clamp((height / 2 - y) * (DOUBLE_TAP_SCALE - 1), DOUBLE_TAP_SCALE, height),
    );
  };

  const pinch = usePinchGesture({
    onUpdate: (event) => {
      'worklet';
      const from = start.get();
      const zoom = Math.min(MAX_SCALE, Math.max(1, from.scale * event.scale));
      // The point between the fingers stays where it is
      const focusX = event.focalX - width / 2;
      const focusY = event.focalY - height / 2;
      scale.set(zoom);
      translateX.set(clamp(focusX - ((focusX - from.x) / from.scale) * zoom, zoom, width));
      translateY.set(clamp(focusY - ((focusY - from.y) / from.scale) * zoom, zoom, height));
    },
    onDeactivate: () => {
      'worklet';
      if (scale.get() < 1.05) return zoomTo(1, 0, 0);
      start.set({ scale: scale.get(), x: translateX.get(), y: translateY.get() });
    },
  });
  // Sideways only: the list scrolls up and down itself
  const pan = usePanGesture({
    enabled: zoomed,
    maxPointers: 1,
    onUpdate: (event) => {
      'worklet';
      const from = start.get();
      translateX.set(clamp(from.x + event.translationX, from.scale, width));
    },
    onDeactivate: () => {
      'worklet';
      start.set({ ...start.get(), x: translateX.get() });
    },
  });
  const gesture = useSimultaneousGestures(pinch, pan);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }, { translateY: translateY.get() }, { scale: scale.get() }],
  }));

  return (
    <StripZoomContext value={{ gesture, toggleAt }}>
      <GestureDetector gesture={gesture}>
        <View style={{ flex: 1, overflow: 'hidden' }}>
          <Animated.View style={[{ flex: 1 }, style]}>{children}</Animated.View>
        </View>
      </GestureDetector>
    </StripZoomContext>
  );
};

/** The strip's scroll view (FlashList's `renderScrollComponent`): it scrolls along with the zoom's pinch and pan */
export const StripScrollView = (props: React.ComponentProps<typeof GestureScrollView>) => {
  const zoom = useContext(StripZoomContext);
  return <GestureScrollView {...props} simultaneousWith={zoom?.gesture} />;
};

interface StripPageProps {
  /** A single tap, where it landed on screen. It waits out a possible double tap, which zooms */
  onTap: (x: number, y: number) => void;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/** One of the strip's pages: a double tap zooms the strip on the spot, a single tap goes to the tap zones */
export const StripPage = ({ onTap, style, children }: StripPageProps) => {
  const toggleAt = useContext(StripZoomContext)?.toggleAt;
  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    maxDistance: TAP_SLOP,
    onDeactivate: (event) => {
      'worklet';
      if (!event.canceled && toggleAt) toggleAt(event.absoluteX, event.absoluteY);
    },
  });
  const singleTap = useTapGesture({
    maxDistance: TAP_SLOP,
    onDeactivate: (event) => {
      'worklet';
      if (!event.canceled) scheduleOnRN(onTap, event.absoluteX, event.absoluteY);
    },
  });
  const taps = useExclusiveGestures(doubleTap, singleTap);
  return (
    <GestureDetector gesture={taps}>
      <View style={style}>{children}</View>
    </GestureDetector>
  );
};
