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
} from 'react-native-reanimated';

// Material 3's timings and emphasized curves: things come in decelerating and leave accelerating, a little faster
export const ENTER_MS = 220;
export const EXIT_MS = 150;
/** For fades that only change opacity */
export const QUICK_MS = 120;
export const ENTER_EASING = Easing.bezier(0.05, 0.7, 0.1, 1);
export const EXIT_EASING = Easing.bezier(0.3, 0, 0.8, 0.15);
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
