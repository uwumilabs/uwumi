import { useContext, useRef, useState, type RefObject } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import type { FlashListRef } from '@shopify/flash-list';
import {
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useShownWindowDimensions } from '@/hooks/useShownWindowDimensions';
import { showsTwoPanes } from '@/utils/layout';
import { trackPageScroll, usePageScroll, type PageScroll } from './pageScroll';

/**
 * An info page's strip (tabs, search, chips), which pins under the bar once the header has scrolled under it.
 * FlashList's sticky headers shift the row by their offset even before it pins, so the page lays a copy of the strip
 * over the list and shows it from the moment the list's own scrolls under the bar (on the UI thread, in step).
 *
 * A wide window shows two panes instead: the header scrolls on its own beside the list (`twoPanes`), and the strip sits
 * above the list, pinned for good. The bar then follows the header's pane, and the fast-scroll thumb the list.
 */
export const usePinnedStrip = <T>(scroll: PageScroll, listRef: RefObject<FlashListRef<T> | null>) => {
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const twoPanes = showsTwoPanes(useShownWindowDimensions().width);
  // Where the page's header ends and the strip begins
  const headerBottom = useSharedValue(0);
  const pinnedAt = useDerivedValue(() => (twoPanes ? 0 : headerBottom.get() - headerHeight));
  const [stripHeight, setStripHeight] = useState(0);
  const [pinned, setPinned] = useState(false);
  // The pinned copy mounts the first time the page pins, not with the page: on open it would render the strip twice
  const [everPinned, setEverPinned] = useState(false);
  if (pinned && !everPinned) setEverPinned(true);
  // With two panes the list scrolls on its own
  const listScroll = usePageScroll();
  const shownScroll = twoPanes ? listScroll : scroll;

  const isPinned = () => {
    'worklet';
    return headerBottom.get() > 0 && scroll.y.get() >= headerBottom.get() - headerHeight;
  };
  useAnimatedReaction(isPinned, (now, before) => {
    if (now !== before) scheduleOnRN(setPinned, now);
  });
  const stripStyle = useAnimatedStyle(() => ({ opacity: isPinned() ? 1 : 0 }));
  const onScroll = useAnimatedScrollHandler((event) => trackPageScroll(scroll, event));
  const onListScroll = useAnimatedScrollHandler((event) => trackPageScroll(listScroll, event));

  // With the strip pinned, a new tab starts at its top rather than wherever the old one was scrolled to. Scrolled
  // once the new rows are laid out: until a row is measured the list is estimated short, and an offset past that is
  // clamped
  const pinAfterLayoutRef = useRef<number | null>(null);
  const keepPinned = () => {
    const at = pinnedAt.get();
    pinAfterLayoutRef.current = shownScroll.y.get() > at ? at : null;
  };
  const pinNow = () => {
    const offset = pinAfterLayoutRef.current;
    if (offset === null) return;
    pinAfterLayoutRef.current = null;
    // A frame later, once the list has taken the new rows' height as its content size
    requestAnimationFrame(() => listRef.current?.scrollToOffset({ offset, animated: false }));
  };

  return {
    headerHeight,
    twoPanes,
    pinned: twoPanes || pinned,
    /** The list's offset at which the strip pins: 0 with two panes, where it always is */
    pinnedAt,
    stripHeight,
    /** How much of the list's top the bar and the pinned strip cover: none with two panes, where it starts below them */
    coveredTop: twoPanes ? 0 : headerHeight + stripHeight,
    /** The list offset that shows a row (at `y`, below the list's header) just under the pinned strip */
    offsetOfRow: (y: number) => Math.max(0, pinnedAt.get() + y - (twoPanes ? 0 : stripHeight)),
    /** Whether to render the pinned copy over the list: never with two panes, where the strip sits above it */
    showsPinnedCopy: everPinned && !twoPanes,
    /** The scroll the fast-scroll thumb follows */
    listScroll: shownScroll,
    /** On the list */
    onScroll: twoPanes ? onListScroll : onScroll,
    /** On the header's pane, with two panes */
    onHeaderPaneScroll: onScroll,
    /** On the view around the list's header */
    onHeaderLayout: (event: LayoutChangeEvent) => headerBottom.set(event.nativeEvent.layout.height),
    /** On the pinned copy of the strip */
    stripStyle,
    /** On the strip in the list, which is the same height as the pinned copy */
    onStripLayout: (event: LayoutChangeEvent) => setStripHeight(event.nativeEvent.layout.height),
    /** Before switching tabs: remember to keep the strip pinned */
    keepPinned,
    /** Once the new tab's rows are laid out */
    pinNow,
    /** Whether a tab switch is waiting to re-pin */
    pinPending: () => pinAfterLayoutRef.current !== null,
  };
};
