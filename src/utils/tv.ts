import type React from 'react';
import { Platform, TVFocusGuideView, type ColorValue, type ViewStyle } from 'react-native';

export const isTV = Platform.isTV;

// react-native-tvos adds requestTVFocus to views; its types don't list it
export type FocusableView = { requestTVFocus?: () => void };

/** `TVFocusGuideView`, with the ref its types leave out (it passes one on to its view) */
export const FocusGuide = TVFocusGuideView as React.ComponentType<
  React.ComponentProps<typeof TVFocusGuideView> & { ref?: React.Ref<FocusableView> | ((view: unknown) => void) }
>;

/**
 * Moves the D-pad focus to a view. The app moves it this way, not with `hasTVPreferredFocus`: a view that mounts asking
 * for the focus leaves the ring on the view it took it from (the ring's `:focus` style never hears it left)
 */
export const requestTVFocus = (view: unknown) => (view as FocusableView | null)?.requestTVFocus?.();

/**
 * A ref: the view takes the focus once it's on screen, as a sheet or dialog opens. Nothing off TV. Two frames on: the
 * native view is mounted a frame after React's commit, and a request before that is lost
 */
export const focusOnMount = (view: unknown) => {
  if (isTV && view) requestAnimationFrame(() => requestAnimationFrame(() => requestTVFocus(view)));
};

// The D-pad focus ring: an outline a few points outside the view, in the foreground colour (white in dark themes), so
// it shows on any fill, an accent button's included. Toggled natively by Reanimated's `:focus` pseudo selector (no JS);
// needs a Reanimated-rendered view. An outline takes no layout space, so focusing never moves anything.
export const TV_RING_WIDTH = 3;
export const TV_RING_OFFSET = 3;
/** Room a scroll view leaves around its focusable rows for the ring and a focused button's growth: its edges clip */
export const TV_RING_ROOM = 12;
export const tvFocusRingStyle = ({
  color,
  scale = 1.05,
  borderRadius,
  duration = 180,
}: {
  color: ColorValue | undefined;
  scale?: number;
  /** The view's own corner radius; the ring follows it, the gap further out */
  borderRadius?: number;
  duration?: number;
}): ViewStyle =>
  ({
    ...(borderRadius != null && { borderRadius }),
    outlineWidth: TV_RING_WIDTH,
    outlineOffset: TV_RING_OFFSET,
    outlineColor: { default: 'transparent', ':focus': color },
    transform: { default: [{ scale: 1 }], ':focus': [{ scale }] },
    transitionProperty: ['outlineColor', 'transform'],
    transitionDuration: duration,
    transitionTimingFunction: 'ease-out',
  }) as unknown as ViewStyle;

// For icon buttons in the native header, which clips anything outside a button: a soft fill in place of the ring,
// as the toolbar's own back button shows. `color` is a #rrggbb theme colour
export const tvFocusFillStyle = (color: string): ViewStyle =>
  ({
    backgroundColor: { default: 'transparent', ':focus': `${color}24` },
    transitionProperty: ['backgroundColor'],
    transitionDuration: 180,
    transitionTimingFunction: 'ease-out',
  }) as unknown as ViewStyle;

// TV: moving focus scrolls natively and animated, lining the focused item's `scrollSnapAlign` marker up at
// `padding` from the edge (otherwise Android jumps, and only far enough to get the item on screen)
export const tvFocusScrollProps = (padding: number) =>
  isTV
    ? ({
        snapToAlignment: 'item',
        snapToItemPadding: padding,
        scrollAnimationDuration: 220,
        scrollAnimationEasing: 'ease-out',
      } as const)
    : undefined;

export const TV_SNAP_CENTER = isTV ? ('center' as const) : undefined;
export const TV_SNAP_START = isTV ? ('start' as const) : undefined;
