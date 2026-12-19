import { useMemo } from 'react';
import {
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type ScrollEvent,
  type SharedValue,
} from 'react-native-reanimated';
import { showsTwoPanes } from '@/utils/layout';
import { useShownWindowDimensions } from '@/hooks/useShownWindowDimensions';

/** The info page's scroll, which its header follows: where the page is, and how far it can go */
export interface PageScroll {
  y: SharedValue<number>;
  max: SharedValue<number>;
}

export const usePageScroll = (): PageScroll => {
  const y = useSharedValue(0);
  const max = useSharedValue(0);
  return useMemo(() => ({ y, max }), [y, max]);
};

/** Call from the page's scroll handler */
export const trackPageScroll = (scroll: PageScroll, event: ScrollEvent) => {
  'worklet';
  scroll.y.set(event.contentOffset.y);
  scroll.max.set(event.contentSize.height - event.layoutMeasurement.height);
};

// Android's bar fills once the page has scrolled this far under it. On iOS UIKit turns the bar to glass at the first
// scroll, and this times only the title (and the glass on a binary without HeaderScrollModule)
const FILL_AT = 4;
// The title follows the fill a moment later
const TITLE_DELAY = 100;
const FADE = { duration: 300, easing: Easing.out(Easing.cubic) };

/** The info bar's fill and title, 0 to 1, as the page scrolls under it. Two panes keep the bar see-through */
export const useBarReveal = (scroll: PageScroll) => {
  const twoPanes = showsTwoPanes(useShownWindowDimensions().width);
  const fill = useSharedValue(0);
  const title = useSharedValue(0);
  useAnimatedReaction(
    () => !twoPanes && scroll.y.get() > FILL_AT,
    (past, wasPast) => {
      if (past === wasPast) return;
      fill.set(withTiming(past ? 1 : 0, FADE));
      const titleFade = withTiming(past ? 1 : 0, FADE);
      title.set(past ? withDelay(TITLE_DELAY, titleFade) : titleFade);
    },
  );
  return { fill, title };
};

/** The bar's title rises into place as it fades in */
export const useBarTitleStyle = (title: SharedValue<number>) =>
  useAnimatedStyle(() => ({
    opacity: title.get(),
    transform: [{ translateY: (1 - title.get()) * 8 }],
  }));
