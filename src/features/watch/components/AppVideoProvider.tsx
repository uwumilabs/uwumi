import React, { useEffect, useMemo } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { VideoProvider, defaultTheme, usePlaybackRate, type SheetProps } from 'react-native-video-toolkit';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { PLAYBACK_RATES, usePlayerSettingsStore, useSubtitleStyle } from '@/stores/usePlayerSettingsStore';
import { BottomSheet } from '@/components/native/sheet/BottomSheet';
import { Slider } from '@/features/watch/components/slider/Slider';
import { isTV } from '@/utils/tv';
import { isLargeScreen } from '@/utils/layout';
import { subtitlesTheme } from '@/utils/subtitleStyle';

export const VIDEO_PORTAL_HOST = 'video-player';

const VideoSheet = ({ open, onOpenChange, children, style }: SheetProps) => (
  <BottomSheet open={open} onOpenChange={onOpenChange}>
    <View style={[{ width: '100%' }, style]}>{children}</View>
  </BottomSheet>
);

// TV keeps the toolkit's side panel: the native sheet takes Back as "close", so Back in a submenu would close the whole
// menu instead of going up one level, and its header scrolls away on a half-height sheet
const videoComponents = isTV ? { Slider } : { Sheet: VideoSheet, Slider };

// The player keeps its speed for the session; it starts at the default speed, and moves to a new default
const DefaultSpeed = () => {
  const defaultSpeed = usePlayerSettingsStore((state) => state.defaultSpeed);
  const { setPlaybackRate } = usePlaybackRate();
  useEffect(() => setPlaybackRate(defaultSpeed), [defaultSpeed, setPlaybackRate]);
  return null;
};

/**
 * Whether the player turns the screen to landscape. Not on TV, nor on a large screen, which turns the way it's held,
 * so fullscreen fills it as it is: with rotation on, the toolkit sizes fullscreen for landscape (the window's shorter
 * side), which on a portrait tablet left the video in the top part of the screen
 */
export const usePlayerRotates = () => {
  const rotateToLandscape = usePlayerSettingsStore((state) => state.rotateToLandscape);
  const { width, height } = useWindowDimensions();
  return !isTV && rotateToLandscape && !isLargeScreen(width, height);
};

export const AppVideoProvider = ({ children }: { children: React.ReactNode }) => {
  const theme = useCurrentTheme();
  const rotates = usePlayerRotates();
  const controlsHideMs = usePlayerSettingsStore((state) => state.controlsHideMs);
  const pipButton = usePlayerSettingsStore((state) => state.pipButton);
  const doubleTapSeek = usePlayerSettingsStore((state) => state.doubleTapSeek);
  const subtitleStyle = useSubtitleStyle();
  const config = useMemo(
    () => ({
      enableFullscreen: false,
      enablePictureInPicture: pipButton,
      enableScreenRotation: rotates,
      backExitsFullscreen: false,
      autoHideDelay: controlsHideMs,
      enableDoubleTapGestures: doubleTapSeek,
      playbackRates: PLAYBACK_RATES,
    }),
    [pipButton, rotates, controlsHideMs, doubleTapSeek],
  );
  const videoTheme = useMemo(
    () => ({
      colors: {
        ...defaultTheme.colors,
        sliderTrackActive: theme.accent,
        sliderTrackInactive: theme.default,
        sliderThumb: theme.accent,
        spinner: theme.accent,
        // On phones the menu sits in the app's sheet, which has its own background (iOS's glass); TV uses the
        // toolkit's panel
        menuBackground: isTV ? theme.sheetBackground : 'transparent',
        menuBorder: theme.border,
        buttonPrimaryBackground: theme.accent,
        buttonPrimaryText: theme.accentForeground,
        buttonSecondaryBorder: theme.border,
      },
      subtitles: subtitlesTheme(subtitleStyle),
    }),
    [theme, subtitleStyle],
  );
  return (
    <VideoProvider theme={videoTheme} config={config} components={videoComponents} portalHost={VIDEO_PORTAL_HOST}>
      <DefaultSpeed />
      {children}
    </VideoProvider>
  );
};
