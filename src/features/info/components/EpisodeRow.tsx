import React, { memo, useCallback, useRef } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { css, Extrapolation, interpolate, type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { create } from 'zustand';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Button } from '@/components/ui/Button';
import { IoniconsIcon } from '@/components/ui/Icons';
import { Image } from '@/components/ui/Image';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { isActive } from '@/features/downloads/model';
import { useDownloadStore } from '@/features/downloads/stores/useDownloadStore';
import { useMinutesLeft } from '@/features/info/hooks/useContinueTarget';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { haptics } from '@/lib/haptics';
import { useNowPlayingStore } from '@/stores/useEpisodesStore';
import { useWatchProgressStore } from '@/stores/useWatchProgressStore';
import { episodeImage, episodeNumber, type EpisodeContext, type EpisodeItem } from '@/utils/episodes';
import { episodeWatchHref } from '@/utils/routes';
import { isTV, TV_SNAP_CENTER } from '@/utils/tv';

const UP_NEXT_RADIUS = 14;
// An episode aired this recently and not watched is marked new
const NEW_FOR_MS = 7 * 24 * 60 * 60 * 1000;
const THUMB_WIDTH = 124;
const THUMB_HEIGHT = 70;

const releaseDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

export const episodeKey = (item: EpisodeItem) => item.id ?? item.uniqueId ?? String(episodeNumber(item));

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

/** What's left of the row: watched, the next to play, downloaded, downloading, or a download button */
const RowStatus = ({
  uniqueId,
  isCompleted,
  isUpNext,
  onDownload,
}: {
  uniqueId?: string;
  isCompleted: boolean;
  isUpNext: boolean;
  onDownload?: () => void;
}) => {
  const theme = useCurrentTheme();
  const status = useDownloadStore((state) => (uniqueId ? state.downloads[uniqueId]?.status : undefined));
  if (isUpNext) {
    return (
      <View className="size-10 items-center justify-center rounded-full bg-accent">
        <IoniconsIcon name="play" size={18} color={theme.accentForeground} />
      </View>
    );
  }
  if (status === 'completed') return <IoniconsIcon name="checkmark-circle-outline" size={22} color={theme.success} />;
  if (isActive(status)) return <ActivityIndicator size="small" color={theme.accent} />;
  if (isCompleted) return <IoniconsIcon name="checkmark" size={20} color={theme.subtle} />;
  if (!onDownload || isTV) return null;
  return (
    <Button
      testID="episode-download"
      isIconOnly
      variant="ghost"
      size="sm"
      accessibilityLabel="Download"
      onPress={onDownload}>
      <IoniconsIcon name="download-outline" size={20} color={theme.subtle} />
    </Button>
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
        <View className="h-[3px] flex-1 overflow-hidden rounded-full bg-border">
          <View className="h-full bg-accent" style={{ width: `${progress}%` }} />
        </View>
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

// Swiping a row left marks it watched (or unwatched again): the icon flips as the swipe passes its threshold
const SWIPE_THRESHOLD = 100;
const SwipeAction = memo(({ drag, isCompleted }: { drag: SharedValue<number>; isCompleted: boolean }) => {
  const background = useCurrentTheme().default;
  const style = useAnimatedStyle(() => {
    const progress = Math.min(Math.abs(drag.value) / SWIPE_THRESHOLD, 1);
    return { transform: [{ scale: 0.9 + progress * 0.1 }], opacity: progress > 0 ? 1 : 0 };
  });
  const before = useAnimatedStyle(() => ({
    opacity: interpolate(Math.min(Math.abs(drag.value) / SWIPE_THRESHOLD, 1), [0, 0.5], [1, 0], Extrapolation.CLAMP),
  }));
  const after = useAnimatedStyle(() => ({
    opacity: interpolate(Math.min(Math.abs(drag.value) / SWIPE_THRESHOLD, 1), [0.5, 1], [0, 1], Extrapolation.CLAMP),
  }));
  return (
    <Animated.View style={[styles.swipe, { backgroundColor: background }, style]}>
      <Animated.View style={[styles.swipeIcon, before]}>
        <IoniconsIcon name={isCompleted ? 'eye-off-outline' : 'eye-outline'} color="white" size={24} />
      </Animated.View>
      <Animated.View style={[styles.swipeIcon, after]}>
        <IoniconsIcon name={isCompleted ? 'eye-outline' : 'eye-off-outline'} color="white" size={24} />
      </Animated.View>
    </Animated.View>
  );
});
SwipeAction.displayName = 'SwipeAction';

export interface EpisodeRowProps {
  item: EpisodeItem;
  nav: EpisodeContext;
  /** With the episode's still on the left, rather than its number */
  thumbnails: boolean;
  /** A film's one episode, with no number to show */
  isMovie: boolean;
  /** Where "Continue" points: highlighted, with a play button */
  isUpNext: boolean;
  /** Minutes, for episodes that don't give their own */
  duration?: number;
  /** When the page opened, for what counts as new */
  now: number;
  onOpenActions: (item: EpisodeItem) => void;
  onDownload?: (item: EpisodeItem) => void;
}

/** An episode: its number, title and what's next for it (Aniyomi's list, the board's compact rows) */
export const EpisodeRow = memo(
  ({ item, nav, thumbnails, isMovie, isUpNext, duration, now, onOpenActions, onDownload }: EpisodeRowProps) => {
    const router = useRouter();
    const uniqueId = item.uniqueId as string | undefined;
    const isCompleted = useWatchProgressStore((state) => !!(uniqueId && state.progresses[uniqueId]?.isCompleted));
    const progress = useWatchProgressStore((state) =>
      uniqueId ? Math.round(state.progresses[uniqueId]?.progress ?? 0) : 0,
    );
    const minutesLeft = useMinutesLeft(uniqueId);
    const isPlaying = useNowPlayingStore((state) => !!uniqueId && state.currentUniqueId === uniqueId);
    const pulse = usePulseStore((state) => (state.key === episodeKey(item) ? state.at : 0));
    const swipeableRef = useRef<SwipeableMethods | null>(null);

    const number = episodeNumber(item);
    const aired = airedAt(item);
    const isNew = !isCompleted && !!aired && aired <= now && now - aired < NEW_FOR_MS;
    const highlighted = isUpNext || isPlaying;
    const ownDuration = (item as { runtime?: number }).runtime ?? duration;

    const open = useCallback(() => router.push(episodeWatchHref(item, nav)), [router, item, nav]);
    const openActions = useCallback(() => {
      haptics.medium();
      onOpenActions(item);
    }, [item, onOpenActions]);
    const toggleWatched = useCallback(() => {
      if (!uniqueId) return;
      useWatchProgressStore.getState().toggleWatched(uniqueId);
      haptics.success();
    }, [uniqueId]);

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
          onPress={open}
          onLongPress={openActions}
          focusScale={1}
          focusBorderRadius={UP_NEXT_RADIUS}
          className={highlighted ? 'bg-accent/10' : undefined}
          style={[
            styles.row,
            highlighted ? styles.highlighted : styles.plain,
            isCompleted && !highlighted && styles.watched,
          ]}>
          {thumbnails ? (
            <View
              className="overflow-hidden rounded-lg bg-surface"
              style={{ width: THUMB_WIDTH, height: THUMB_HEIGHT }}>
              <Image source={episodeImage(item)} style={{ width: '100%', height: '100%' }} />
              {progress > 0 && !isCompleted && (
                <View className="absolute inset-x-0 bottom-0 h-[3px] bg-white/25">
                  <View className="h-full bg-accent" style={{ width: `${progress}%` }} />
                </View>
              )}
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
              <Text className="text-[11px] font-semibold uppercase tracking-wider text-accent">Up next</Text>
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
          <View className="w-10 items-center">
            <RowStatus
              uniqueId={uniqueId}
              isCompleted={isCompleted}
              isUpNext={highlighted && !thumbnails}
              onDownload={onDownload && (() => onDownload(item))}
            />
          </View>
        </TVFocusWrapper>
        {pulse ? <PulseBorder key={pulse} /> : null}
      </View>
    );
    if (isTV) return row;

    return (
      <ReanimatedSwipeable
        ref={swipeableRef}
        friction={2}
        rightThreshold={40}
        onSwipeableOpen={() => {
          toggleWatched();
          swipeableRef.current?.close();
        }}
        onSwipeableWillOpen={haptics.light}
        onSwipeableWillClose={haptics.light}
        renderRightActions={(_progress, drag) => <SwipeAction drag={drag} isCompleted={isCompleted} />}>
        {row}
      </ReanimatedSwipeable>
    );
  },
);
EpisodeRow.displayName = 'EpisodeRow';

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72 },
  plain: { paddingVertical: 10, paddingHorizontal: 16 },
  // The next episode sits in a tinted card inset from the edges, its contents still lined up with the other rows
  highlighted: {
    minHeight: 84,
    marginVertical: 2,
    marginHorizontal: 8,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: UP_NEXT_RADIUS,
  },
  watched: { opacity: 0.5 },
  swipe: { width: 100, justifyContent: 'center', alignItems: 'center', borderRadius: UP_NEXT_RADIUS },
  swipeIcon: { ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'center' },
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
