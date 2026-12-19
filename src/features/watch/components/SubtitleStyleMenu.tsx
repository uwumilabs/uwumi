import React, { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TVFocusGuideView,
  useWindowDimensions,
  View,
} from 'react-native';
import { useControlsVisibility, usePlayback } from 'react-native-video-toolkit';
import { Button } from '@/components/ui/Button';
import { TabRow } from '@/components/ui/HorizontalTabs';
import { IoniconsIcon } from '@/components/ui/Icons';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { SubtitlePreview } from '@/components/media/SubtitlePreview';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { stepOption, TVStepperRow } from '@/components/tv/TVStepperRow';
import { useBackHandler } from '@/hooks/useBackHandler';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import {
  resetSubtitleStyle,
  useIsDefaultSubtitleStyle,
  useSubtitleSetting,
  useSubtitleStyle,
} from '@/stores/usePlayerSettingsStore';
import { SETTINGS_SCREENS } from '@/utils/routes';
import {
  SUBTITLE_STYLE_ROWS,
  subtitleChoice,
  subtitleStyleSummary,
  type SubtitleStyleRow,
} from '@/utils/subtitleStyle';
import { focusOnMount, isTV, requestTVFocus } from '@/utils/tv';
import { MenuRow } from './MenuRow';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { fadeIn, fadeOut, motionStyles, riseIn, slideInRight } from '@/utils/motion';

/** The settings menu's row: it closes the menu and opens the panel beside the video */
export const SubtitleStyleItem = ({ onOpen }: { onOpen: () => void }) => {
  const style = useSubtitleStyle();
  return (
    <MenuRow
      testID="video-settings-subtitle-style"
      onPress={onOpen}
      title={SETTINGS_SCREENS.subtitles.title}
      value={subtitleStyleSummary(style)}
      icon="text-outline"
    />
  );
};

/** TV: one setting as a row the remote steps through, in the panel and on the settings screen */
export const SubtitleStyleStepper = ({
  row,
  first,
  testIDPrefix = 'subtitle-style-row',
}: {
  row: SubtitleStyleRow;
  first?: boolean;
  testIDPrefix?: string;
}) => {
  const [value, setValue] = useSubtitleSetting(row.key);
  const current = subtitleChoice(row.key, value);
  const values = row.options.map((option) => option.value);
  return (
    <TVStepperRow
      testID={`${testIDPrefix}-${row.id}`}
      title={row.title}
      value={current.label}
      first={first}
      onStep={(by) => setValue(stepOption(values, current.value, by))}
    />
  );
};

// iPhone draws its own box behind captions whatever the style asks for, so Background would do nothing there
const IOS = Platform.OS === 'ios';
const PANEL_ROWS = IOS ? SUBTITLE_STYLE_ROWS.filter((row) => row.key !== 'subtitleBackground') : SUBTITLE_STYLE_ROWS;

const PANEL_WIDTH = isTV ? 440 : 380;

type PreviewMode = 'sample' | 'scene';
const PREVIEW_TABS: { key: PreviewMode; label: string }[] = [
  { key: 'sample', label: 'Light and dark' },
  { key: 'scene', label: 'This scene' },
];
const PREVIEW_MODES = PREVIEW_TABS.map((tab) => tab.key);

/**
 * The subtitle style panel's state. It opens paused, on the sample line over a light and a dark backdrop, so a change
 * always has a line to show on; This scene shows the paused video behind it instead. Closing plays on if it was
 * playing.
 */
export const useSubtitleStylePanel = () => {
  // Through the toolkit's state, which drives the player: a pause made on the player itself can be undone by it
  const { isPlaying, setPlaying } = usePlayback();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<PreviewMode>('sample');
  const resumeRef = useRef(false);

  const show = () => {
    resumeRef.current = isPlaying;
    setPlaying(false);
    setMode('sample');
    setOpen(true);
  };
  const preview = (next: PreviewMode) => setMode(next);
  const close = () => {
    if (resumeRef.current) setPlaying(true);
    setOpen(false);
  };
  return { open, mode, show, preview, close };
};

export type SubtitleStylePanelState = ReturnType<typeof useSubtitleStylePanel>;

const StyleRow = ({ row }: { row: SubtitleStyleRow }) => {
  const [value, setValue] = useSubtitleSetting(row.key);
  return (
    <HUYStack className="gap-1.5">
      <Text className="text-[13px] text-muted">{row.title}</Text>
      <TabRow
        look="pill"
        testID={`subtitle-style-panel-${row.id}`}
        tabs={row.options.map((option) => ({ key: option.value, label: option.short ?? option.label }))}
        value={subtitleChoice(row.key, value).value}
        onChange={setValue}
      />
    </HUYStack>
  );
};

// With no box and no edge, nothing separates the letters from the picture (iOS always draws its own box)
const ReadabilityHint = () => {
  const style = useSubtitleStyle();
  const reducedMotion = useReducedMotion();
  const bare =
    !IOS &&
    subtitleChoice('subtitleBackground', style.subtitleBackground).value === 'none' &&
    subtitleChoice('subtitleEdge', style.subtitleEdge).value === 'none';
  if (!bare) return null;
  return (
    <Animated.View
      testID="subtitle-style-panel-hint"
      className="gap-1 rounded-xl bg-surface p-3"
      style={reducedMotion ? undefined : motionStyles.fadeIn}>
      <Text className="text-[13px] font-bold text-accent">Hard to read on some scenes</Text>
      <Text className="text-[13px] leading-[18px] text-muted">
        With no background and no edge, lines can vanish on a bright or busy picture. An outline or a dark box keeps
        them readable.
      </Text>
    </Animated.View>
  );
};

/** Phones: a pill row per setting, with Reset and a close button */
const PhoneControls = ({ panel }: { panel: SubtitleStylePanelState }) => {
  const theme = useCurrentTheme();
  const isDefault = useIsDefaultSubtitleStyle();
  const reducedMotion = useReducedMotion();
  return (
    <ScrollView contentContainerClassName="gap-4 p-4">
      <HUXStack className="items-center gap-1">
        <Text className="flex-1 text-base font-bold text-foreground">{SETTINGS_SCREENS.subtitles.title}</Text>
        {!isDefault && (
          <Animated.View style={reducedMotion ? undefined : motionStyles.fadeIn}>
            <Button testID="subtitle-style-panel-reset" size="sm" variant="ghost" onPress={resetSubtitleStyle}>
              <Button.Label>Reset</Button.Label>
            </Button>
          </Animated.View>
        )}
        <Button
          testID="subtitle-style-panel-close"
          isIconOnly
          size="sm"
          variant="ghost"
          accessibilityLabel="Close"
          onPress={panel.close}>
          <IoniconsIcon name="close" size={20} color={theme.foreground} />
        </Button>
      </HUXStack>
      <TabRow
        look="pill"
        testID="subtitle-style-panel-preview"
        tabs={PREVIEW_TABS}
        value={panel.mode}
        onChange={(mode) => panel.preview(mode as PreviewMode)}
      />
      {PANEL_ROWS.map((row) => (
        <StyleRow key={row.key} row={row} />
      ))}
      <ReadabilityHint />
      {IOS && (
        <Text className="text-[13px] leading-[18px] text-muted">
          iPhone draws its own box behind subtitles. Change it in Settings › Accessibility › Subtitles and Captioning.
        </Text>
      )}
      <Text className="text-xs text-subtle">For every video, as in Settings › Player › Subtitle style.</Text>
    </ScrollView>
  );
};

/**
 * TV: rows the remote steps through with Left and Right, as on the settings screen. The guide keeps the focus in the
 * panel (Left and Right step a value; nothing behind it can take the focus), and Back closes it. Reset stays enabled:
 * a TV button that turns disabled under the focus drops it outside the panel.
 */
// The settings menu hands the focus back to the player as it closes, after the panel has mounted: ask again then
const PANEL_FOCUS_RETRY_MS = 400;
const focusPanel = (view: unknown) => {
  focusOnMount(view);
  if (view) setTimeout(() => requestTVFocus(view), PANEL_FOCUS_RETRY_MS);
};

const TVControls = ({ panel }: { panel: SubtitleStylePanelState }) => (
  <TVFocusGuideView trapFocusLeft trapFocusRight trapFocusUp trapFocusDown style={styles.fill}>
    <ScrollView contentContainerClassName="gap-1 px-4 pb-6 pt-8">
      <Text className="px-5 pb-3 text-2xl font-bold text-foreground">{SETTINGS_SCREENS.subtitles.title}</Text>
      <TVStepperRow
        ref={focusPanel}
        testID="subtitle-style-panel-preview"
        title="Preview"
        value={PREVIEW_TABS.find((tab) => tab.key === panel.mode)?.label ?? ''}
        onStep={(by) => panel.preview(stepOption(PREVIEW_MODES, panel.mode, by))}
      />
      {PANEL_ROWS.map((row) => (
        <SubtitleStyleStepper key={row.key} row={row} testIDPrefix="subtitle-style-panel" />
      ))}
      <ReadabilityHint />
      <TVFocusWrapper
        testID="subtitle-style-panel-reset"
        focusScale={1}
        focusBorderRadius={14}
        onPress={resetSubtitleStyle}
        className="h-14 justify-center rounded-[14px] px-5">
        <Text className="text-lg text-accent">Reset to default</Text>
      </TVFocusWrapper>
    </ScrollView>
  </TVFocusGuideView>
);

/**
 * Subtitle style beside the video rather than a menu over it: the sample (or the scene) stays in view on the left, and
 * each change restyles it, as the player's own renderer draws it. On phones a tap on the video side closes it. Render it
 * after `VideoPlayer`, not inside: the player's tap gesture would take the panel's taps too and bring its controls up
 * over it
 */
export const SubtitleStylePanel = ({ panel }: { panel: SubtitleStylePanelState }) => {
  const theme = useCurrentTheme();
  // Beside the video in landscape; under it in portrait (the player with rotation off, a tablet that can't turn)
  const { width, height } = useWindowDimensions();
  const beside = width >= height;
  useBackHandler(panel.open, () => {
    panel.close();
    return true;
  });
  // It covers the controls, so they stay hidden while it's open: read here, not in the watch screen, which would
  // re-render whole each time they show. Not on TV, where the toolkit hands the focus to its own surface as they hide,
  // taking it from the panel
  const { controlsVisible, hideControls } = useControlsVisibility();
  const coversControls = panel.open && !isTV && controlsVisible;
  useEffect(() => {
    if (coversControls) hideControls();
  }, [coversControls, hideControls]);
  if (!panel.open) return null;

  const sample = panel.mode === 'sample' && (
    <View style={styles.preview}>
      <SubtitlePreview />
    </View>
  );
  const videoSide = [beside ? styles.outside : styles.above, panel.mode === 'sample' && styles.dimmed];

  return (
    <Animated.View
      testID="subtitle-style-panel"
      entering={fadeIn}
      exiting={fadeOut}
      style={[StyleSheet.absoluteFill, styles.root, beside && styles.layer]}>
      {/* On TV the video side isn't a button: the focus stays in the panel */}
      {isTV ? (
        <View style={videoSide}>{sample}</View>
      ) : (
        <Pressable
          testID="subtitle-style-panel-outside"
          accessibilityLabel="Close subtitle style"
          onPress={panel.close}
          style={videoSide}>
          {sample}
        </Pressable>
      )}
      <Animated.View
        entering={beside ? slideInRight : riseIn}
        style={[beside ? styles.panel : styles.below, { backgroundColor: theme.sheetBackground }]}>
        {isTV ? <TVControls panel={panel} /> : <PhoneControls panel={panel} />}
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  // The player's views are flattened into the screen's, and its centre controls sit at zIndex 9999
  root: { zIndex: 10000 },
  layer: { flexDirection: 'row' },
  fill: { flex: 1 },
  outside: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  // The top part of the screen, which holds the player's bar and its whole video, so This scene leaves the lines in view
  above: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  preview: { width: '100%', maxWidth: 560 },
  panel: { width: PANEL_WIDTH, height: '100%' },
  below: { height: '58%' },
  // The sample over a dimmed video, so the episode's own frame and line don't crowd it
  dimmed: { backgroundColor: 'rgba(0, 0, 0, 0.85)' },
});
