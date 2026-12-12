import React, { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions } from 'react-native';
import { Button } from '@/components/ui/Button';
import { BaseButton, VideoPlayer, useProgress, useSettings, useVideoSelector } from 'react-native-video-toolkit';
import { usePlayerSettingsStore } from '@/stores/usePlayerSettingsStore';
import { type SkipTime } from '@/api/watchQueries';
import { isTV } from '@/utils/tv';

// An outro that runs this close to the end leads straight into the next episode
const OUTRO_TAIL_SECONDS = 5;

const SKIP_LABELS: Record<SkipTime['type'], string> = {
  intro: 'Skip intro',
  outro: 'Skip outro',
  recap: 'Skip recap',
};

export interface UpNext {
  label: string;
  title?: string;
}

/** The intro, recap or outro playing now, or the outro that ends the episode (then the skip plays the next one) */
const useSkipAction = (skipTimes: SkipTime[], upNext: UpNext | undefined, onNext: () => void) => {
  const { currentTime, duration, seek } = useProgress();
  // The player rewinds to 0:00 when a source ends, which would offer "Skip intro" under the Up next card
  const ended = useVideoSelector((state) => state.ended);
  // Ends a second early so the button doesn't flash as playback leaves the range
  const active = skipTimes.find(({ start, end }) => currentTime >= start && currentTime < end - 1);
  if (ended || !active) return null;
  if (active.type === 'outro' && upNext && duration > 0 && active.end >= duration - OUTRO_TAIL_SECONDS) {
    return { label: `Next · ${upNext.label}`, onPress: onNext };
  }
  return { label: SKIP_LABELS[active.type], onPress: () => seek(active.end) };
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

/**
 * For the controls' bottom row, with `skipForward`: the jump where AniSkip knows no intro or outro. A plain button,
 * so it doesn't take the TV focus at the start of every episode.
 */
export const SkipSlot = ({ skipTimes, skipForward = false }: { skipTimes: SkipTime[]; skipForward?: boolean }) => {
  const jump = useForwardJump(skipTimes, skipForward);
  if (!jump) return null;
  return (
    <BaseButton testID="watch-jump" onTap={jump.onPress}>
      <Button variant="secondary">{jump.label}</Button>
    </BaseButton>
  );
};

/**
 * Over the video, above the seek bar, with or without the controls: the skip while an intro, recap or outro plays.
 * On TV it takes the focus as it appears, so one Select skips.
 */
export const PlayerOverlay = ({ skipTimes, upNext, onNext }: SkipProps) => {
  const action = useSkipAction(skipTimes, upNext, onNext);
  // Kept while the button fades out, so it doesn't shrink to an empty label
  const [lastLabel, setLastLabel] = useState(action?.label);
  if (action && action.label !== lastLabel) setLastLabel(action.label);
  return (
    <VideoPlayer.Overlay pointerEvents="box-none" style={styles.floating}>
      <VideoPlayer.SkipButton
        testID="watch-skip"
        label={action?.label ?? lastLabel ?? ''}
        visible={!!action}
        onPress={() => action?.onPress()}
        style={styles.skip}
        textStyle={styles.skipLabel}
        tvFocusedStyle={styles.skipFocused}
      />
    </VideoPlayer.Overlay>
  );
};

// Above the controls' bottom bar, where the board puts it, so it never covers the seek bar
const styles = StyleSheet.create({
  floating: { alignItems: 'flex-end', justifyContent: 'flex-end', padding: 16, paddingBottom: isTV ? 168 : 104 },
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
  const quality = videoTrack ? videoTrack.label || `${videoTrack.height}p` : 'Auto';
  // The track's own name, without the source the menu adds ("English · AniKoto")
  const subtitles = textTrack
    ? `${textTrack.label?.split(' · ')[0]?.trim() || textTrack.language || 'On'} subtitles`
    : undefined;
  return (
    <Text testID="watch-info" numberOfLines={1} style={[controlStyles.info, { maxWidth: width * 0.32 }]}>
      {[source, quality, subtitles].filter(Boolean).join(' · ')}
    </Text>
  );
};

const controlStyles = StyleSheet.create({
  info: { marginLeft: 12, flexShrink: 1, color: 'rgba(255, 255, 255, 0.75)', fontSize: 13 },
});
