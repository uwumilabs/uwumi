import React, { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Button } from '@/components/ui/Button';
import { HUXStack } from '@/components/ui/ui-primitives';
import {
  BaseButton,
  VideoPlayer,
  trackLabel,
  useProgress,
  useSettings,
  useVideoSelector,
  videoTrackLabel,
} from 'react-native-video-toolkit';
import { usePlayerSettingsStore } from '@/stores/usePlayerSettingsStore';
import { type SkipTime } from '@/api/watchQueries';
import { isTV } from '@/utils/tv';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { motionStyles } from '@/utils/motion';

// An outro that runs this close to the end leads straight into the next episode
const OUTRO_TAIL_SECONDS = 5;
// Where no outro time is known: how long before the end to offer the next episode
const CREDITS_SECONDS = 45;

const SKIP_LABELS: Record<SkipTime['type'], string> = {
  intro: 'Skip intro',
  outro: 'Skip outro',
  recap: 'Skip recap',
};

export interface UpNext {
  label: string;
  title?: string;
}

/**
 * The intro, recap or outro playing now, or the outro that ends the episode (then the skip plays the next one). With no
 * outro time (a TMDB show, an episode AniSkip doesn't know), the episode's last stretch offers the next one instead, as
 * the credits usually run then.
 */
const useSkipAction = (skipTimes: SkipTime[], upNext: UpNext | undefined, onNext: () => void) => {
  const { currentTime, duration, seek } = useProgress();
  // The player rewinds to 0:00 when a source ends, which would offer "Skip intro" under the Up next card
  const ended = useVideoSelector((state) => state.ended);
  if (ended) return null;
  const next = { label: `Next · ${upNext?.label ?? ''}`, onPress: onNext };
  // Ends a second early so the button doesn't flash as playback leaves the range
  const active = skipTimes.find(({ start, end }) => currentTime >= start && currentTime < end - 1);
  if (active) {
    return active.type === 'outro' && upNext && duration > 0 && active.end >= duration - OUTRO_TAIL_SECONDS
      ? next
      : { label: SKIP_LABELS[active.type], onPress: () => seek(active.end) };
  }
  const knowsOutro = skipTimes.some(({ type }) => type === 'outro');
  const inCredits = duration > CREDITS_SECONDS * 4 && currentTime >= duration - CREDITS_SECONDS;
  return upNext && !knowsOutro && inCredits ? next : null;
};

/**
 * A plain jump (+85s by default) where AniSkip has nothing for this part: no intro in the first half, no outro in the
 * second (JJK S2 has E6 with only its outro, E12 with only its intro).
 */
const useForwardJump = (skipTimes: SkipTime[], enabled: boolean) => {
  const { currentTime, duration, seek } = useProgress();
  // About an anime opening's length by default, for episodes AniSkip has no times for
  const skipSeconds = usePlayerSettingsStore((state) => state.skipIntroSeconds);
  const ended = useVideoSelector((state) => state.ended);
  if (!enabled || ended || skipTimes.some(({ start, end }) => currentTime >= start && currentTime < end - 1)) {
    return null;
  }
  const part = duration > 0 && currentTime >= duration / 2 ? 'outro' : 'intro';
  return skipTimes.some(({ type }) => type === part)
    ? null
    : { label: `+${skipSeconds}s`, onPress: () => seek(currentTime + skipSeconds) };
};

interface SkipProps {
  skipTimes: SkipTime[];
  upNext?: UpNext;
  onNext: () => void;
}

/** The skip, and its label kept while the button fades out, so it doesn't shrink to an empty label */
const useShownSkip = ({ skipTimes, upNext, onNext }: SkipProps) => {
  const action = useSkipAction(skipTimes, upNext, onNext);
  const [lastLabel, setLastLabel] = useState(action?.label);
  if (action && action.label !== lastLabel) setLastLabel(action.label);
  return { action, label: action?.label ?? lastLabel ?? '' };
};

const SkipActionButton = ({ skip, visible }: { skip: ReturnType<typeof useShownSkip>; visible: boolean }) => (
  <VideoPlayer.SkipButton
    testID="watch-skip"
    label={skip.label}
    visible={visible}
    onPress={() => skip.action?.onPress()}
    style={styles.skip}
    textStyle={styles.skipLabel}
    tvFocusedStyle={styles.skipFocused}
  />
);

/**
 * The controls' row above the seek bar: the skip while an intro, recap or outro plays, else the jump where AniSkip
 * knows no intro or outro (`skipForward`). The jump is a plain button, so it doesn't take the TV focus at the start of
 * every episode. The skip stays mounted, collapsed, while there's none, so on TV it hands the focus on as it hides.
 */
export const SkipSlot = ({ skipForward = false, ...props }: SkipProps & { skipForward?: boolean }) => {
  const skip = useShownSkip(props);
  const jump = useForwardJump(props.skipTimes, skipForward);
  const controlsVisible = useVideoSelector((state) => state.controlsVisible);
  const reducedMotion = useReducedMotion();
  return (
    <HUXStack className="justify-end">
      {jump && !skip.action && (
        <Animated.View style={reducedMotion ? undefined : motionStyles.fadeIn}>
          <BaseButton testID="watch-jump" onTap={jump.onPress}>
            <Button variant="secondary">{jump.label}</Button>
          </BaseButton>
        </Animated.View>
      )}
      <View style={skip.action ? undefined : styles.collapsed}>
        <SkipActionButton skip={skip} visible={!!skip.action && controlsVisible} />
      </View>
    </HUXStack>
  );
};

/**
 * Over the video while the controls are hidden: the same skip, low in the corner where the seek bar would be. On TV
 * it takes the focus as it appears, so one Select skips.
 */
export const PlayerOverlay = (props: SkipProps) => {
  const skip = useShownSkip(props);
  const controlsVisible = useVideoSelector((state) => state.controlsVisible);
  return (
    <VideoPlayer.Overlay pointerEvents="box-none" style={styles.floating}>
      <SkipActionButton skip={skip} visible={!!skip.action && !controlsVisible} />
    </VideoPlayer.Overlay>
  );
};

const styles = StyleSheet.create({
  // Lined up with the skip in the controls, inside their 20 pt of fullscreen padding
  floating: { alignItems: 'flex-end', justifyContent: 'flex-end', paddingRight: 20, paddingBottom: isTV ? 48 : 24 },
  // A hidden button keeps its size, which would hold the seek bar up
  collapsed: { height: 0, overflow: 'hidden' },
  // White and solid, so it reads over any frame
  skip: {
    height: isTV ? 72 : 38,
    paddingHorizontal: isTV ? 34 : 16,
    borderRadius: isTV ? 16 : 10,
    borderWidth: 0,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
  },
  skipLabel: { color: '#000000', fontSize: isTV ? 26 : 14, fontWeight: '700' },
  // The app's TV focus: a white ring a little off the button, which keeps its own fill
  skipFocused: { transform: [{ scale: 1.06 }], outlineWidth: 4, outlineColor: '#ffffff', outlineOffset: 4 },
});

/** A text button in the controls' bottom row ("Episodes") */
export const ControlButton = ({ testID, label, onPress }: { testID: string; label: string; onPress: () => void }) => (
  <BaseButton testID={testID} onTap={onPress} accessibilityLabel={label}>
    <Button size="sm" variant="ghost" className="bg-white/15">
      <Button.Label className="text-white">{label}</Button.Label>
    </Button>
  </BaseButton>
);

/**
 * Beside the time: where the video comes from, its quality and its subtitles, in one plain line
 * ("HD-1 · 1080P · English subtitles", "Downloaded · works offline · Auto")
 */
export const PlaybackInfo = ({ source }: { source?: string }) => {
  const { videoTrack, textTrack } = useSettings();
  // The toolkit's row around it doesn't shrink, so the line caps its own width
  const { width } = useWindowDimensions();
  const quality = videoTrack ? videoTrackLabel(videoTrack) : 'Auto';
  // Named as the menu names it (a download's "Unknown 1" is its language), without the source the menu adds
  // ("English · AniKoto")
  const subtitles = textTrack ? `${trackLabel(textTrack).split(' · ')[0].trim()} subtitles` : undefined;
  return (
    <Text testID="watch-info" numberOfLines={1} style={[controlStyles.info, { maxWidth: width * 0.32 }]}>
      {[source, quality, subtitles].filter(Boolean).join(' · ')}
    </Text>
  );
};

const controlStyles = StyleSheet.create({
  info: { marginLeft: 12, flexShrink: 1, color: 'rgba(255, 255, 255, 0.75)', fontSize: 13 },
});
