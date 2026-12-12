import { isTV } from '@/utils/tv';

/**
 * The corner radius for a view inset by `padding` inside one rounded by `outer`, so both corners curve around the same
 * centre. Copying the container's radius makes the inner corner look too round. Never below 2, so a large inset
 * doesn't square the corner off.
 */
export const innerRadius = (outer: number, padding: number) => Math.max(outer - padding, 2);

/**
 * Material's window size classes, by the window's width rather than the device: a phone, or a tablet in split screen,
 * is compact (under 600); an unfolded foldable or an upright tablet medium; a tablet held sideways expanded (840 up).
 */
export const MEDIUM_WIDTH = 600;
export const EXPANDED_WIDTH = 840;

/**
 * Whether a screen with a list and its detail shows both side by side, as Material's list-detail layout does. TV has
 * layouts of its own.
 */
export const showsTwoPanes = (width: number) => !isTV && width >= EXPANDED_WIDTH;

/**
 * Whether the window's shorter side is a large screen's (a tablet, an unfolded foldable). The app turns the way one is
 * held, as Android 16 makes it anyway, and phones stay upright (the root layout's lock).
 */
export const isLargeScreen = (width: number, height: number) => Math.min(width, height) >= MEDIUM_WIDTH;

/** A two-pane screen's narrower pane: about a phone's width, so what it holds lays out as it does on a phone */
export const SIDE_PANE_WIDTH = 400;
