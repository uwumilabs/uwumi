import React, { memo, useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
// Swipe to mark watched is off for now: each row's ReanimatedSwipeable and action cost about 2.5 ms (dev) to mount, the
// biggest part of a row (perf pass, 2026-12-13). To bring it back, uncomment the lines marked SWIPE.
// SWIPE: import React, { memo, useCallback, useRef } from 'react';
// SWIPE: import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
// SWIPE: import { Extrapolation, interpolate, type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import Animated, { css, useReducedMotion } from 'react-native-reanimated';
import { create } from 'zustand';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { IoniconsIcon } from '@/components/ui/Icons';
import { Image } from '@/components/ui/Image';
import { Progress } from '@/components/native/progress/Progress';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { isActive } from '@/features/downloads/model';
import { useDownloadStore } from '@/features/downloads/stores/useDownloadStore';
import { useMinutesLeft } from '@/features/info/hooks/useContinueTarget';
import { episodeKey } from '@/features/info/hooks/useSelectionActions';
import {
  selectionJustChanged,
  useEpisodeSelectionStore,
  useIsSelecting,
} from '@/features/info/stores/useEpisodeSelectionStore';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { haptics } from '@/lib/haptics';
import { useNowPlayingStore } from '@/stores/useEpisodesStore';
import { useWatchProgressStore } from '@/stores/useWatchProgressStore';
import { episodeImage, episodeNumber, type EpisodeContext, type EpisodeItem } from '@/utils/episodes';
import { episodeWatchHref } from '@/utils/routes';
import { motionStyles, QUICK_MS } from '@/utils/motion';
import { isTV, TV_SNAP_CENTER } from '@/utils/tv';

const UP_NEXT_RADIUS = 14;
// An episode aired this recently and not watched is marked new
const NEW_FOR_MS = 7 * 24 * 60 * 60 * 1000;
const THUMB_WIDTH = 124;
const THUMB_HEIGHT = 70;

const releaseDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

// The row a jump landed on, by key; `at` remounts the border so the same row can blink again
export const usePulseStore = create<{ key: string | null; at: number }>(() => ({ key: null, at: 0 }));
export const PULSE_MS = 600;
export const PULSE_TIMES = 3;

const PulseBorder = () => {
  const accent = useCurrentTheme().accent;
  return <Animated.View pointerEvents="none" style={[pulseStyles.border, { borderColor: accent }]} />;
};

const airedAt = (item: EpisodeItem) => {
  const time = item.releaseDate ? new Date(item.releaseDate).getTime() : NaN;
  return Number.isNaN(time) ? undefined : time;
};

/** What's left of the row: watched, downloaded, downloading, or a download button */
const RowStatus = ({
  uniqueId,
  isCompleted,
  onDownload,
}: {
  uniqueId?: string;
  isCompleted: boolean;
  onDownload?: () => void;
}) => {
  const theme = useCurrentTheme();
  const status = useDownloadStore((state) => (uniqueId ? state.downloads[uniqueId]?.status : undefined));
  if (status === 'completed') return <IoniconsIcon name="checkmark-circle-outline" size={22} color={theme.success} />;
  if (isActive(status)) return <ActivityIndicator size="small" color={theme.accent} />;
  if (isCompleted) return <IoniconsIcon name="checkmark" size={20} color={theme.subtle} />;
  if (!onDownload || isTV) return null;
  // A plain pressable rather than heroui's Button: every row has one, and the list mounts them in batches as it scrolls
  return (
    <Pressable
      testID="episode-download"
      accessibilityRole="button"
      accessibilityLabel="Download"
      hitSlop={8}
      onPress={onDownload}
      className="size-9 items-center justify-center rounded-full active:bg-foreground/10">
      <IoniconsIcon name="download-outline" size={20} color={theme.subtle} />
    </Pressable>
  );
};

/** The line under the title: a progress bar and the time left, or when it aired and how long it is */
const RowDetails = ({
  item,
  progress,
  minutesLeft,
  duration,
  isNew,
}: {
  item: EpisodeItem;
  progress: number;
  minutesLeft: number | null;
  duration?: number;
  isNew: boolean;
}) => {
  if (minutesLeft) {
    return (
      <HUXStack className="items-center gap-2">
        <Progress className="flex-1" value={progress} />
        <Text className="text-xs text-muted">{minutesLeft} min left</Text>
      </HUXStack>
    );
  }
  const aired = airedAt(item);
  const details = [aired ? releaseDate.format(aired) : undefined, duration ? `${duration} min` : undefined]
    .filter(Boolean)
    .join(' · ');
  if (!details && !isNew) return null;
  return (
    <HUXStack className="items-center gap-1.5">
      {isNew && (
        <View className="rounded-md bg-success/15 px-1.5 py-px">
          <Text className="text-[11px] font-bold text-success">NEW</Text>
        </View>
      )}
      <Text className="text-xs text-subtle" numberOfLines={1}>
        {details}
      </Text>
    </HUXStack>
  );
};

// SWIPE: // Swiping a row left marks it watched (or unwatched again): the icon flips as the swipe passes its threshold
// SWIPE: const SWIPE_THRESHOLD = 100;
// SWIPE: const SwipeAction = memo(({ drag, isCompleted }: { drag: SharedValue<number>; isCompleted: boolean }) => {
// SWIPE:   const background = useCurrentTheme().default;
// SWIPE:   const style = useAnimatedStyle(() => {
// SWIPE:     const progress = Math.min(Math.abs(drag.value) / SWIPE_THRESHOLD, 1);
// SWIPE:     return { transform: [{ scale: 0.9 + progress * 0.1 }], opacity: progress > 0 ? 1 : 0 };
// SWIPE:   });
// SWIPE:   const before = useAnimatedStyle(() => ({
// SWIPE:     opacity: interpolate(Math.min(Math.abs(drag.value) / SWIPE_THRESHOLD, 1), [0, 0.5], [1, 0], Extrapolation.CLAMP),
// SWIPE:   }));
// SWIPE:   const after = useAnimatedStyle(() => ({
// SWIPE:     opacity: interpolate(Math.min(Math.abs(drag.value) / SWIPE_THRESHOLD, 1), [0.5, 1], [0, 1], Extrapolation.CLAMP),
// SWIPE:   }));
// SWIPE:   return (
// SWIPE:     <Animated.View style={[styles.swipe, { backgroundColor: background }, style]}>
// SWIPE:       <Animated.View style={[styles.swipeIcon, before]}>
// SWIPE:         <IoniconsIcon name={isCompleted ? 'eye-off-outline' : 'eye-outline'} color="white" size={24} />
// SWIPE:       </Animated.View>
// SWIPE:       <Animated.View style={[styles.swipeIcon, after]}>
// SWIPE:         <IoniconsIcon name={isCompleted ? 'eye-outline' : 'eye-off-outline'} color="white" size={24} />
// SWIPE:       </Animated.View>
// SWIPE:     </Animated.View>
// SWIPE:   );
// SWIPE: });
// SWIPE: SwipeAction.displayName = 'SwipeAction';

export interface EpisodeRowProps {
  item: EpisodeItem;
  nav: EpisodeContext;
  /** With the episode's still on the left, rather than its number */
  thumbnails: boolean;
  /** A film's one episode, with no number to show */
  isMovie: boolean;
  /** Where "Continue" points: highlighted */
  isUpNext: boolean;
  /** Minutes, for episodes that don't give their own */
  duration?: number;
  /** When the page opened, for what counts as new */
  now: number;
  /** Starts a selection with this episode, or selects up to it while selecting */
  onLongPress: (item: EpisodeItem) => void;
  onDownload?: (item: EpisodeItem) => void;
}

// The selection circle, in place of the number or over the thumbnail's corner, so nothing in the row moves as a
// selection starts. It pops in with the selection, not on rows the list mounts later as it scrolls.
const SelectMark = ({ selected, overImage }: { selected: boolean; overImage?: boolean }) => {
  const theme = useCurrentTheme();
  const [pop] = useState(selectionJustChanged);
  const reducedMotion = useReducedMotion();
  const mark = selected ? (
    <View className="size-6 items-center justify-center rounded-full bg-accent">
      <IoniconsIcon name="checkmark" size={15} color={theme.accentForeground} />
    </View>
  ) : (
    <View className={`size-6 rounded-full border-2 ${overImage ? 'border-white bg-black/30' : 'border-subtle'}`} />
  );
  return pop && !reducedMotion ? <Animated.View style={motionStyles.popIn}>{mark}</Animated.View> : mark;
};

// The row's end, which comes back as a selection ends: faded in on the rows on screen then
const StatusSlot = ({ children }: { children: React.ReactNode }) => {
  const [fade] = useState(selectionJustChanged);
  const reducedMotion = useReducedMotion();
  return fade && !reducedMotion ? (
    <Animated.View className="w-10 items-center" style={motionStyles.fadeIn}>
      {children}
    </Animated.View>
  ) : (
    <View className="w-10 items-center">{children}</View>
  );
};

/** An episode: its number, title and what's next for it (the board's compact rows) */
export const EpisodeRow = memo(
  ({ item, nav, thumbnails, isMovie, isUpNext, duration, now, onLongPress, onDownload }: EpisodeRowProps) => {
    const router = useRouter();
    const theme = useCurrentTheme();
    const uniqueId = item.uniqueId as string | undefined;
    const isCompleted = useWatchProgressStore((state) => !!(uniqueId && state.progresses[uniqueId]?.isCompleted));
    const progress = useWatchProgressStore((state) =>
      uniqueId ? Math.round(state.progresses[uniqueId]?.progress ?? 0) : 0,
    );
    const minutesLeft = useMinutesLeft(uniqueId);
    const isPlaying = useNowPlayingStore((state) => !!uniqueId && state.currentUniqueId === uniqueId);
    const pulse = usePulseStore((state) => (state.key === episodeKey(item) ? state.at : 0));
    // SWIPE: const swipeableRef = useRef<SwipeableMethods | null>(null);
    const key = episodeKey(item);
    const selecting = useIsSelecting();
    const selected = useEpisodeSelectionStore((state) => !!state.selected?.[key]);

    const number = episodeNumber(item);
    const aired = airedAt(item);
    const isNew = !isCompleted && !!aired && aired <= now && now - aired < NEW_FOR_MS;
    // The next episode's card keeps its size while selecting, so a selection moves no row; only its tint and accent go
    const card = isUpNext || isPlaying;
    const highlighted = !selecting && card;
    const tint = highlighted ? `${theme.accent}1a` : selected ? `${theme.accent}1f` : `${theme.accent}00`;
    const ownDuration = (item as { runtime?: number }).runtime ?? duration;

    const press = useCallback(() => {
      if (useEpisodeSelectionStore.getState().selected) {
        haptics.selection();
        useEpisodeSelectionStore.getState().toggle(key);
      } else router.push(episodeWatchHref(item, nav));
    }, [router, item, nav, key]);
    const longPress = useCallback(() => {
      haptics.medium();
      onLongPress(item);
    }, [item, onLongPress]);
    // SWIPE: const toggleWatched = useCallback(() => {
    // SWIPE: if (!uniqueId) return;
    // SWIPE: useWatchProgressStore.getState().toggleWatched(uniqueId);
    // SWIPE: haptics.success();
    // SWIPE: }, [uniqueId]);

    const title = (
      <Text
        className={`text-[15px] leading-[19px] text-foreground ${highlighted ? 'font-semibold' : 'font-medium'}`}
        numberOfLines={2}>
        {thumbnails && !isMovie ? <Text className="text-muted">{`${number ?? ''} · `}</Text> : null}
        {item.title || (isMovie ? 'Movie' : `Episode ${number ?? ''}`)}
      </Text>
    );

    const row = (
      <View scrollSnapAlign={TV_SNAP_CENTER}>
        <TVFocusWrapper
          testID="episode-row"
          onPress={press}
          onLongPress={longPress}
          focusScale={1}
          focusBorderRadius={UP_NEXT_RADIUS}
          accessibilityState={selecting ? { selected } : undefined}
          style={[styles.row, card ? styles.card : selected ? styles.selected : styles.plain]}>
          {(card || selecting) && (
            <Animated.View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, styles.tint, { backgroundColor: tint }]}
            />
          )}
          {/* Watched rows dim, apart from the mark */}
          <HUXStack className="min-w-0 flex-1 items-center gap-3" style={isCompleted && !highlighted && styles.watched}>
            {thumbnails ? (
              <View
                className="overflow-hidden rounded-lg bg-surface"
                style={{ width: THUMB_WIDTH, height: THUMB_HEIGHT }}>
                <Image source={episodeImage(item)} style={{ width: '100%', height: '100%' }} />
                {progress > 0 && !isCompleted && (
                  <Progress className="absolute inset-x-0 bottom-0" value={progress} overImage />
                )}
                {selecting && (
                  <View className="absolute left-1.5 top-1.5">
                    <SelectMark selected={selected} overImage />
                  </View>
                )}
              </View>
            ) : selecting ? (
              <View className="w-[52px]">
                <SelectMark selected={selected} />
              </View>
            ) : (
              !isMovie && (
                <Text
                  className={`w-[52px] text-[15px] ${highlighted ? 'font-bold text-accent' : 'font-semibold text-foreground'}`}
                  style={{ fontVariant: ['tabular-nums'] }}>
                  {number ?? ''}
                </Text>
              )
            )}
            <HUYStack className={`min-w-0 flex-1 ${minutesLeft ? 'gap-1.5' : 'gap-[3px]'}`}>
              {thumbnails && isUpNext && (
                <Animated.Text
                  className="text-[11px] font-semibold uppercase tracking-wider text-accent"
                  style={{ opacity: selecting ? 0 : 1, transitionProperty: 'opacity', transitionDuration: QUICK_MS }}>
                  Up next
                </Animated.Text>
              )}
              {title}
              <RowDetails
                item={item}
                progress={progress}
                minutesLeft={thumbnails ? null : minutesLeft}
                duration={ownDuration}
                isNew={isNew}
              />
              {thumbnails && minutesLeft ? <Text className="text-xs text-muted">{minutesLeft} min left</Text> : null}
            </HUYStack>
          </HUXStack>
          {/* Its room stays while selecting, so the titles don't rewrap */}
          {selecting ? (
            <View className="w-10" />
          ) : (
            <StatusSlot>
              <RowStatus
                uniqueId={uniqueId}
                isCompleted={isCompleted}
                onDownload={onDownload && (() => onDownload(item))}
              />
            </StatusSlot>
          )}
        </TVFocusWrapper>
        {pulse ? <PulseBorder key={pulse} /> : null}
      </View>
    );
    return row;
    // SWIPE: if (isTV || selecting) return row;
    // SWIPE: return (
    // SWIPE: <ReanimatedSwipeable
    // SWIPE: ref={swipeableRef}
    // SWIPE: friction={2}
    // SWIPE: rightThreshold={40}
    // SWIPE: onSwipeableOpen={() => {
    // SWIPE: toggleWatched();
    // SWIPE: swipeableRef.current?.close();
    // SWIPE: }}
    // SWIPE: onSwipeableWillOpen={haptics.light}
    // SWIPE: onSwipeableWillClose={haptics.light}
    // SWIPE: renderRightActions={(_progress, drag) => <SwipeAction drag={drag} isCompleted={isCompleted} />}>
    // SWIPE: {row}
    // SWIPE: </ReanimatedSwipeable>
    // SWIPE: );
  },
);
EpisodeRow.displayName = 'EpisodeRow';

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72 },
  plain: { paddingVertical: 10, paddingHorizontal: 16 },
  // The next episode sits in a tinted card inset from the edges, its contents still lined up with the other rows
  card: {
    minHeight: 84,
    marginVertical: 2,
    marginHorizontal: 8,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: UP_NEXT_RADIUS,
  },
  // A selected row is inset the same way at a plain row's height, so selecting it moves nothing
  selected: { paddingVertical: 10, marginHorizontal: 8, paddingHorizontal: 8, borderRadius: UP_NEXT_RADIUS },
  tint: { borderRadius: UP_NEXT_RADIUS, transitionProperty: 'backgroundColor', transitionDuration: QUICK_MS },
  watched: { opacity: 0.5 },
  // SWIPE: swipe: { width: 100, justifyContent: 'center', alignItems: 'center', borderRadius: UP_NEXT_RADIUS },
  // SWIPE: swipeIcon: { ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'center' },
});

const pulseStyles = css.create({
  border: {
    position: 'absolute',
    left: 8,
    right: 8,
    top: 2,
    bottom: 2,
    borderWidth: 2,
    borderRadius: UP_NEXT_RADIUS,
    opacity: 0,
    animationName: css.keyframes({ from: { opacity: 0 }, '50%': { opacity: 1 }, to: { opacity: 0 } }),
    animationDuration: PULSE_MS,
    animationIterationCount: PULSE_TIMES,
    animationTimingFunction: 'ease-in-out',
  },
});
