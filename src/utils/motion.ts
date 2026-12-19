import {
  css,
  cubicBezier,
  Easing,
  FadeIn,
  FadeInDown,
  FadeInRight,
  FadeInUp,
  FadeOut,
  FadeOutDown,
  FadeOutRight,
  FadeOutUp,
  ReduceMotion,
  SharedTransition,
  SharedTransitionType,
  withTiming,
  type LayoutAnimationFunction,
  type ProgressSharedTransitionAnimation,
} from 'react-native-reanimated';

// Material 3's timings and emphasized curves: things come in decelerating and leave accelerating, a little faster
export const ENTER_MS = 220;
export const EXIT_MS = 150;
/** For fades that only change opacity */
export const QUICK_MS = 120;
export const ENTER_EASING = Easing.bezier(0.05, 0.7, 0.1, 1);
export const EXIT_EASING = Easing.bezier(0.3, 0, 0.8, 0.15);
/** For things on screen moving to another place */
const MOVE_EASING = Easing.bezier(0.2, 0, 0, 1);
const CSS_ENTER_EASING = cubicBezier(0.05, 0.7, 0.1, 1);

// How far things travel as they come and go: enough to read as motion, little enough to stay quiet
const SHIFT = 10;

/*
 * Layout animations, for single views only: an overlay, a bar, a banner. Never on a FlashList cell or on views that
 * mount in bulk, where Fabric crashes (`addViewAt IndexOutOfBounds`). They skip themselves under Reduce Motion.
 */

/** Floating controls at the bottom: up into place, and back down */
export const riseIn = FadeInDown.duration(ENTER_MS)
  .easing(ENTER_EASING)
  .withInitialValues({ transform: [{ translateY: SHIFT }] });
export const sinkOut = FadeOutDown.duration(EXIT_MS)
  .easing(EXIT_EASING)
  .withTargetValues({ transform: [{ translateY: SHIFT }] });

/** Banners under a bar: down into place, and back up */
export const dropIn = FadeInUp.duration(ENTER_MS)
  .easing(ENTER_EASING)
  .withInitialValues({ transform: [{ translateY: -SHIFT }] });
export const liftOut = FadeOutUp.duration(EXIT_MS)
  .easing(EXIT_EASING)
  .withTargetValues({ transform: [{ translateY: -SHIFT }] });

/** Panels at the right edge */
export const slideInRight = FadeInRight.duration(ENTER_MS)
  .easing(ENTER_EASING)
  .withInitialValues({ transform: [{ translateX: SHIFT * 2 }] });
export const slideOutRight = FadeOutRight.duration(EXIT_MS)
  .easing(EXIT_EASING)
  .withTargetValues({ transform: [{ translateX: SHIFT * 2 }] });

export const fadeIn = FadeIn.duration(QUICK_MS);
export const fadeOut = FadeOut.duration(QUICK_MS);

/**
 * For views after ones that come and go: they move up or towards the start into the room a removed one leaves. One
 * coming in pushes them along at once, as content arriving does, and only it fades in: they'd otherwise slide over it.
 */
export const closeGap: LayoutAnimationFunction = (values) => {
  'worklet';
  const closing = values.targetOriginX < values.currentOriginX || values.targetOriginY < values.currentOriginY;
  const config = { duration: closing ? 300 : 0, easing: MOVE_EASING, reduceMotion: ReduceMotion.System };
  return {
    initialValues: { originX: values.currentOriginX, originY: values.currentOriginY },
    animations: {
      originX: withTiming(values.targetOriginX, config),
      originY: withTiming(values.targetOriginY, config),
    },
  };
};

/*
 * A card's poster and title flying to the info screen it opens, and back. Give both views each one: the way there uses
 * the card's, the way back the info screen's. Material's container-transform length, on its emphasized curve.
 */
const FLIGHT_MS = 400;
export const posterFlight = SharedTransition.duration(FLIGHT_MS).easing(MOVE_EASING).reduceMotion(ReduceMotion.System);

// A text keeps its font size until it lands, so the title grows by a scale instead: it keeps its own width and lines,
// moves from its top-left corner to the other's, and fades into the other title over the last part of the way
const growTitle =
  (scale: number): ProgressSharedTransitionAnimation =>
  (values, progress) => {
    'worklet';
    const size = 1 + (scale - 1) * progress;
    return {
      originX: values.currentOriginX + (values.targetOriginX - values.currentOriginX) * progress,
      originY: values.currentOriginY + (values.targetOriginY - values.currentOriginY) * progress,
      transformOrigin: [0, 0, 0],
      transform: [{ matrix: [size, 0, 0, 0, 0, size, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }],
      contentOpacity: Math.min(1, (1 - progress) / 0.05),
    };
  };

const titleFlight = (fontSize: number, toFontSize: number) =>
  SharedTransition.duration(FLIGHT_MS)
    .easing(MOVE_EASING)
    .fadeContent({ fadeIn: { duration: QUICK_MS } })
    .progressAnimation(growTitle(toFontSize / fontSize))
    .defaultTransitionType(SharedTransitionType.PROGRESS_ANIMATION)
    .reduceMotion(ReduceMotion.System);

/** The font sizes of a phone card's title and the info page's, which the title flight grows between */
export const CARD_TITLE_SIZE = 13;
export const INFO_TITLE_SIZE = 26;
/** For a view around a card's title */
export const titleToInfo = titleFlight(CARD_TITLE_SIZE, INFO_TITLE_SIZE);
/** For a view around the info page's title */
export const titleToCard = titleFlight(INFO_TITLE_SIZE, CARD_TITLE_SIZE);

/*
 * CSS animations that run once as a view mounts, on the UI thread: safe anywhere, list cells included. Leave them off
 * under Reduce Motion (`useReducedMotion()`), as these don't check it themselves. Each starts from its first frame's
 * values and keeps its last: Reanimated starts an animation just after the view mounts, which otherwise drew the view
 * whole for a frame before it faded in.
 */
export const motionStyles = css.create({
  /** Content arriving: a result, a list in place of its skeleton, a state swapped for another */
  fadeIn: {
    opacity: 0,
    animationName: css.keyframes({ from: { opacity: 0 }, to: { opacity: 1 } }),
    animationDuration: ENTER_MS,
    animationTimingFunction: CSS_ENTER_EASING,
    animationFillMode: 'forwards',
  },
  /** A small control appearing where something was: a selection mark */
  popIn: {
    opacity: 0,
    transform: [{ scale: 0.6 }],
    animationName: css.keyframes({
      from: { opacity: 0, transform: [{ scale: 0.6 }] },
      to: { opacity: 1, transform: [{ scale: 1 }] },
    }),
    animationDuration: ENTER_MS,
    animationTimingFunction: CSS_ENTER_EASING,
    animationFillMode: 'forwards',
  },
});

// A list mounts rows as it scrolls; only a row mounted this soon after the change it shows animates it
const FRESH_MS = 300;

/** Whether a change made at `at` (ms) is recent enough for a view mounting now to animate it */
export const isFresh = (at: number) => Date.now() - at < FRESH_MS;
