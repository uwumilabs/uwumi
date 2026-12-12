import React, { useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Menu, useControlsVisibility, useVideoSelector } from 'react-native-video-toolkit';
import { Button } from '@/components/ui/Button';
import { TabRow } from '@/components/ui/HorizontalTabs';
import { IoniconsIcon } from '@/components/ui/Icons';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { SubtitlePreview } from '@/components/media/SubtitlePreview';
import { useBackHandler } from '@/hooks/useBackHandler';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import {
  resetSubtitleStyle,
  useIsDefaultSubtitleStyle,
  usePlayerSettingsStore,
  useSubtitleSetting,
  useSubtitleStyle,
} from '@/stores/usePlayerSettingsStore';
import { SETTINGS_SCREENS } from '@/utils/routes';
import {
  isSameSubtitleStyle,
  SUBTITLE_PRESETS,
  SUBTITLE_STYLE_ROWS,
  subtitleChoice,
  subtitleStyleSummary,
  type SubtitleStyleRow,
} from '@/utils/subtitleStyle';
import { isTV } from '@/utils/tv';
import { MenuRow, menuListStyle } from './MenuRow';

type ChoiceRow = SubtitleStyleRow;

const STYLE_VIEW = 'subtitle-style';
const choiceView = (row: ChoiceRow) => `${STYLE_VIEW}-${row.key}`;

/** The settings menu's row: on phones it closes the menu and opens the panel beside the video */
export const SubtitleStyleItem = ({ onOpen }: { onOpen: () => void }) => {
  const style = useSubtitleStyle();
  return (
    <MenuRow
      testID="video-settings-subtitle-style"
      {...(isTV ? { navigateTo: STYLE_VIEW } : { onPress: onOpen })}
      title={SETTINGS_SCREENS.subtitles.title}
      value={subtitleStyleSummary(style)}
      icon="text-outline"
    />
  );
};

const ChoiceItem = ({ row }: { row: ChoiceRow }) => {
  const [value] = useSubtitleSetting(row.key);
  return (
    <MenuRow
      testID="video-settings-subtitle-style-setting"
      navigateTo={choiceView(row)}
      title={row.title}
      value={subtitleChoice(row.key, value).label}
    />
  );
};

const ChoiceView = ({ row }: { row: ChoiceRow }) => {
  const [value, setValue] = useSubtitleSetting(row.key);
  const selected = subtitleChoice(row.key, value).value;
  return (
    <Menu.SubContent viewId={choiceView(row)}>
      <ScrollView style={menuListStyle}>
        {row.options.map((option) => (
          <Menu.RadioItem
            key={option.value}
            testID="video-settings-subtitle-style-option"
            selected={option.value === selected}
            onSelect={() => setValue(option.value)}>
            {option.label}
          </Menu.RadioItem>
        ))}
      </ScrollView>
    </Menu.SubContent>
  );
};

/** TV: the style's rows inside the settings menu; picks restyle the subtitles behind it */
export const SubtitleStyleViews = () => {
  const isDefault = useIsDefaultSubtitleStyle();

  return (
    <>
      <Menu.SubContent viewId={STYLE_VIEW}>
        <ScrollView style={menuListStyle}>
          {SUBTITLE_STYLE_ROWS.map((row) => (
            <ChoiceItem key={row.key} row={row} />
          ))}
          {!isDefault && (
            <Menu.Item testID="video-settings-subtitle-style-reset" autoClose={false} onPress={resetSubtitleStyle}>
              Reset to default
            </Menu.Item>
          )}
        </ScrollView>
      </Menu.SubContent>
      {SUBTITLE_STYLE_ROWS.map((row) => (
        <ChoiceView key={row.key} row={row} />
      ))}
    </>
  );
};

// iPhone draws its own box behind captions whatever the style asks for, so Background would do nothing there
const IOS = Platform.OS === 'ios';
const PANEL_ROWS = IOS ? SUBTITLE_STYLE_ROWS.filter((row) => row.key !== 'subtitleBackground') : SUBTITLE_STYLE_ROWS;
const PRESETS = IOS ? SUBTITLE_PRESETS.filter((preset) => !preset.usesBackground) : SUBTITLE_PRESETS;

const PANEL_WIDTH = 380;

type PreviewMode = 'sample' | 'scene';
const PREVIEW_TABS: { key: PreviewMode; label: string }[] = [
  { key: 'sample', label: 'Light and dark' },
  { key: 'scene', label: 'This scene' },
];

/**
 * The subtitle style panel's state. It opens paused, on the sample line over a light and a dark backdrop, so a change
 * always has a line to show on; This scene plays the video behind it instead. Closing plays on if it was playing.
 */
export const useSubtitleStylePanel = () => {
  const player = useVideoSelector((state) => state.player);
  const isPlaying = useVideoSelector((state) => state.isPlaying);
  const { hideControls } = useControlsVisibility();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<PreviewMode>('sample');
  const resumeRef = useRef(false);

  const show = () => {
    resumeRef.current = isPlaying;
    player?.pause();
    hideControls();
    setMode('sample');
    setOpen(true);
  };
  const preview = (next: PreviewMode) => {
    setMode(next);
    if (next === 'scene') player?.play();
    else player?.pause();
    hideControls();
  };
  const close = () => {
    if (mode === 'sample' && resumeRef.current) player?.play();
    setOpen(false);
  };
  return { open, mode, show, preview, close };
};

export type SubtitleStylePanelState = ReturnType<typeof useSubtitleStylePanel>;

const StyleRow = ({ row }: { row: ChoiceRow }) => {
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
  const bare =
    !IOS &&
    subtitleChoice('subtitleBackground', style.subtitleBackground).value === 'none' &&
    subtitleChoice('subtitleEdge', style.subtitleEdge).value === 'none';
  if (!bare) return null;
  return (
    <HUYStack testID="subtitle-style-panel-hint" className="gap-1 rounded-xl bg-surface p-3">
      <Text className="text-[13px] font-bold text-accent">Hard to read on some scenes</Text>
      <Text className="text-[13px] leading-[18px] text-muted">
        With no background and no edge, lines can vanish on a bright or busy picture. An outline or a dark box keeps
        them readable.
      </Text>
    </HUYStack>
  );
};

const Presets = () => {
  const style = useSubtitleStyle();
  return (
    <HUXStack className="flex-wrap gap-2">
      {PRESETS.map((preset) => (
        <Button
          key={preset.key}
          testID="subtitle-style-panel-preset"
          size="sm"
          variant={isSameSubtitleStyle(style, preset.style) ? 'primary' : 'outline'}
          onPress={() => usePlayerSettingsStore.getState().update(preset.style)}>
          <Button.Label>{preset.label}</Button.Label>
        </Button>
      ))}
    </HUXStack>
  );
};

/**
 * Subtitle style beside the video rather than a menu over it: the sample (or the scene) stays in view on the left, and
 * each tap restyles it, as the player's own renderer draws it. A tap on the video side closes it. Render it after
 * `VideoPlayer`, not inside: the player's tap gesture would take the panel's taps too and bring its controls up over it
 */
export const SubtitleStylePanel = ({ panel }: { panel: SubtitleStylePanelState }) => {
  const theme = useCurrentTheme();
  const isDefault = useIsDefaultSubtitleStyle();
  // Beside the video in landscape; under it in portrait (the player with rotation off, a tablet that can't turn)
  const { width, height } = useWindowDimensions();
  const beside = width >= height;
  useBackHandler(panel.open, () => {
    panel.close();
    return true;
  });
  if (!panel.open) return null;

  return (
    <View testID="subtitle-style-panel" style={[StyleSheet.absoluteFill, styles.root, beside && styles.layer]}>
      <Pressable
        testID="subtitle-style-panel-outside"
        accessibilityLabel="Close subtitle style"
        onPress={panel.close}
        style={[beside ? styles.outside : styles.above, panel.mode === 'sample' && styles.dimmed]}>
        {panel.mode === 'sample' && (
          <View style={styles.preview}>
            <SubtitlePreview />
          </View>
        )}
      </Pressable>
      <View style={[beside ? styles.panel : styles.below, { backgroundColor: theme.sheetBackground }]}>
        <ScrollView contentContainerClassName="gap-4 p-4">
          <HUXStack className="items-center gap-1">
            <Text className="flex-1 text-base font-bold text-foreground">{SETTINGS_SCREENS.subtitles.title}</Text>
            {!isDefault && (
              <Button testID="subtitle-style-panel-reset" size="sm" variant="ghost" onPress={resetSubtitleStyle}>
                <Button.Label>Reset</Button.Label>
              </Button>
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
          <Presets />
          {PANEL_ROWS.map((row) => (
            <StyleRow key={row.key} row={row} />
          ))}
          <ReadabilityHint />
          {IOS && (
            <Text className="text-[13px] leading-[18px] text-muted">
              iPhone draws its own box behind subtitles. Change it in Settings › Accessibility › Subtitles and
              Captioning.
            </Text>
          )}
          <Text className="text-xs text-subtle">For every video, as in Settings › Player › Subtitle style.</Text>
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  // The player's views are flattened into the screen's, and its centre controls sit at zIndex 9999
  root: { zIndex: 10000 },
  layer: { flexDirection: 'row' },
  outside: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  // The top part of the screen, which holds the player's bar and its whole video, so This scene leaves the lines in view
  above: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  preview: { width: '100%', maxWidth: 560 },
  panel: { width: PANEL_WIDTH, height: '100%' },
  below: { height: '58%' },
  // The sample over a dimmed video, so the episode's own frame and line don't crowd it
  dimmed: { backgroundColor: 'rgba(0, 0, 0, 0.85)' },
});
