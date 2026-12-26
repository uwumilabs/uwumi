import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import { notOnProvider } from '@/utils/episodes';
import { describeError } from '@/utils/errors';
import { focusOnMount } from '@/utils/tv';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutRectangle,
  type ScrollViewInstance,
} from 'react-native';
import { cn } from '@/components/ui/heroui';
import { Image } from '@/components/ui/Image';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { Button } from '@/components/ui/Button';
import { VideoPlayer } from 'react-native-video-toolkit';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { IoniconsIcon, MaterialIconsIcon } from '@/components/ui/Icons';
import type { ServerFailure } from '@/features/watch/hooks/useServerRotation';

export type ServerPhase = 'finding' | 'exhausted' | 'unavailable' | 'missing';

export interface ServerChip {
  name: string;
  /** The readable name (serverDisplayName) */
  label: string;
  state: 'failed' | 'current' | 'pending';
  reason?: ServerFailure;
}

const FAILURE_LABELS: Record<ServerFailure, string> = {
  'no-video': 'no video',
  unavailable: 'error',
  playback: 'didn’t play',
  unsupported: 'can’t play on this device',
  timeout: 'no answer',
};

// Past this, the card says some sites are slow, so a long wait reads as working rather than stuck
const SLOW_SECONDS = 15;

/** Whole seconds since `key` last changed, counting while `active` (the overlay stays mounted during playback) */
const useElapsedSeconds = (key: string, active = true) => {
  const [elapsed, setElapsed] = useState({ key, seconds: 0 });
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(
      () => setElapsed((last) => ({ key, seconds: last.key === key ? last.seconds + 1 : 1 })),
      1000,
    );
    return () => clearInterval(timer);
  }, [key, active]);
  return elapsed.key === key ? elapsed.seconds : 0;
};

/** What a server did this time, as the settings menu's server rows say it under its name */
export const serverState = (failure: ServerFailure | undefined, current: boolean) =>
  failure ? FAILURE_LABELS[failure] : current ? 'playing' : 'not tried';

const NOTICE_MS = 2500;

/** One server in the status card: its name and where it stands; tap to try it */
const ServerRow = ({
  chip,
  seconds,
  onPress,
  onLayout,
}: {
  chip: ServerChip;
  seconds: number;
  onPress: () => void;
  onLayout: (frame: LayoutRectangle) => void;
}) => {
  const current = chip.state === 'current';
  const state = chip.reason ? FAILURE_LABELS[chip.reason] : current ? `getting sources · ${seconds} s` : 'next';
  return (
    <TVFocusWrapper
      testID="server-chip"
      accessibilityRole="button"
      accessibilityLabel={`${chip.label}, ${state}`}
      disabled={current}
      onPress={onPress}
      focusScale={1}
      focusBorderRadius={12}
      onLayout={(event) => onLayout(event.nativeEvent.layout)}
      className="flex-row items-center justify-between rounded-xl px-3 py-2.5">
      <Text className={cn('text-sm', current ? 'font-semibold text-foreground' : 'text-foreground')}>{chip.label}</Text>
      <Text className={cn('text-[13px]', chip.reason ? 'text-danger' : current ? 'text-accent' : 'text-subtle')}>
        {state}
      </Text>
    </TVFocusWrapper>
  );
};

/**
 * In place of the player while no server is playing: finding one, every server failed, servers or the episode list
 * couldn't be fetched (`error`), or the episode isn't on this provider. A card over the dimmed poster, as the player
 * looks when a server fails: what's happening, each server and its state (tap one to try it), and the fixes.
 */
export const ServerStatusScreen = ({
  phase,
  title,
  episodeName,
  poster,
  providerName,
  chips,
  error,
  onBack,
  onPick,
  onRetry,
  onDetails,
  changeProvider,
}: {
  phase: ServerPhase;
  title?: string;
  /** "S1 · EP 2", or a film's title: what won't play */
  episodeName?: string;
  poster?: string;
  providerName: string;
  chips: ServerChip[];
  /** Why servers or the episode list are missing, for `unavailable` */
  error?: unknown;
  onBack: () => void;
  onPick: (name: string) => void;
  onRetry?: () => void;
  /** Opens the error log (Settings › Developer), where each server's own error is */
  onDetails?: () => void;
  /** Asked to take the TV focus when there's no Try again to take it */
  changeProvider: (tvFocus: boolean) => ReactNode;
}) => {
  const { accent } = useCurrentTheme();
  const current = chips.findIndex((chip) => chip.state === 'current');
  const lastFailed = [...chips].reverse().find((chip) => chip.reason);
  const seconds = useElapsedSeconds(`${phase}|${chips[current]?.name ?? ''}`);
  // The server being tried, or the last one tried once they've all failed, stays in view as the rotation moves down a
  // list longer than the card
  const followed = (chips[current] ?? lastFailed)?.name;
  const listRef = useRef<ScrollViewInstance>(null);
  const listHeight = useRef(0);
  const rows = useRef(new Map<string, LayoutRectangle>());
  const reveal = (name: string | undefined) => {
    const row = name ? rows.current.get(name) : undefined;
    if (row) listRef.current?.scrollTo({ y: Math.max(0, row.y + row.height / 2 - listHeight.current / 2) });
  };
  useEffect(() => reveal(followed), [followed]);
  const failure =
    phase === 'unavailable' ? describeError(error, { source: providerName, what: 'this episode' }) : undefined;
  const heading = {
    finding:
      current < 0
        ? 'Getting servers…'
        : lastFailed
          ? `${lastFailed.label} didn’t start, trying ${chips[current]!.label}`
          : `Getting sources from ${chips[current]!.label}`,
    exhausted: `${episodeName ?? 'This episode'} won’t play on ${providerName}`,
    unavailable: failure?.title ?? '',
    missing: notOnProvider(providerName).title,
  }[phase];
  const detail = {
    finding:
      current >= 0
        ? `Server ${current + 1} of ${chips.length} · ${seconds >= SLOW_SECONDS ? 'some sites take up to a minute' : 'usually takes a few seconds'}`
        : undefined,
    exhausted: `All ${chips.length} servers were tried. Try them again, or another extension.`,
    unavailable: failure?.message,
    missing: notOnProvider(providerName).detail,
  }[phase];
  const showServers = chips.length > 0 && (phase === 'finding' || phase === 'exhausted');
  const canRetry = !!onRetry && phase !== 'missing' && phase !== 'finding' && failure?.kind !== 'offline';

  return (
    <View testID="server-status" className="flex-1 bg-black">
      {poster ? (
        <Image source={{ uri: poster }} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={6} />
      ) : null}
      <View className="absolute inset-0 bg-black/70" />
      <HUXStack className="items-center gap-2 p-4">
        <Pressable testID="server-status-back" onPress={onBack} hitSlop={12} accessibilityLabel="Back">
          <MaterialIconsIcon name="arrow-back" size={26} color="white" />
        </Pressable>
        {title ? (
          <Text className="flex-1 text-lg font-semibold text-white" numberOfLines={1}>
            {title}
          </Text>
        ) : null}
      </HUXStack>
      <View className="flex-1 items-center justify-center px-4 pb-4">
        <HUYStack
          role={phase === 'finding' ? 'status' : 'alert'}
          className="max-h-full w-full max-w-md gap-3.5 rounded-[18px] bg-surface p-5">
          <HUXStack className="items-center gap-3">
            {phase === 'finding' && <ActivityIndicator size="small" color={accent} />}
            <HUYStack className="flex-1 gap-0.5">
              <Text className="text-base font-bold text-foreground">{heading}</Text>
              {detail ? <Text className="text-[13px] text-muted">{detail}</Text> : null}
            </HUYStack>
          </HUXStack>
          {showServers && (
            // A long list scrolls in the card, so the heading and the buttons stay on screen. Padded for the TV focus
            // ring, which the scroll view clips at its edges
            <ScrollView
              ref={listRef}
              onLayout={(event) => {
                listHeight.current = event.nativeEvent.layout.height;
              }}
              className="-mx-1.5"
              style={{ flexGrow: 0, flexShrink: 1 }}
              contentContainerClassName="gap-0.5 p-1.5">
              {chips.map((chip) => (
                <ServerRow
                  key={chip.name}
                  chip={chip}
                  seconds={seconds}
                  onPress={() => onPick(chip.name)}
                  onLayout={(frame) => {
                    rows.current.set(chip.name, frame);
                    if (chip.name === followed) reveal(chip.name);
                  }}
                />
              ))}
            </ScrollView>
          )}
          <HUXStack className="flex-wrap items-center gap-2.5">
            {canRetry && (
              <Button testID="server-status-retry" size="sm" variant="primary" ref={focusOnMount} onPress={onRetry}>
                <Button.Label>Try again</Button.Label>
              </Button>
            )}
            {changeProvider(!canRetry)}
            {onDetails && (phase === 'exhausted' || phase === 'unavailable') && (
              <Button testID="server-status-details" size="sm" variant="ghost" onPress={onDetails}>
                <Button.Label>Details</Button.Label>
              </Button>
            )}
          </HUXStack>
        </HUYStack>
      </View>
    </View>
  );
};

/** Over the player: which server is loading, and briefly which one took over after a switch. */
export const ServerLoadingOverlay = ({
  loading,
  label,
  notice,
}: {
  loading: boolean;
  label: string;
  notice?: string;
}) => {
  const [expiredNotice, setExpiredNotice] = useState<string | undefined>();
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setExpiredNotice(notice), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);
  const showNotice = !loading && !!notice && expiredNotice !== notice;
  const seconds = useElapsedSeconds(label, loading);
  // Unmounted rather than faded out: Android picture-in-picture hides and restores the app's views, and an
  // opacity-hidden overlay comes back visible afterwards
  if (!loading && !showNotice) return null;

  return (
    <VideoPlayer.Overlay pointerEvents="none" style={styles.corner}>
      <HUXStack testID="server-loading" className="items-center gap-2 rounded-full bg-black/70 px-3 py-1.5">
        {loading ? (
          <ActivityIndicator size="small" color="white" />
        ) : (
          <IoniconsIcon name="checkmark-circle" size={16} color="white" />
        )}
        <Text className="text-sm text-white" style={{ fontVariant: ['tabular-nums'] }}>
          {loading ? (seconds > 0 ? `${label} · ${seconds} s` : label) : notice}
        </Text>
      </HUXStack>
    </VideoPlayer.Overlay>
  );
};

const styles = StyleSheet.create({
  corner: { alignItems: 'flex-start', justifyContent: 'flex-start', paddingTop: 72, paddingHorizontal: 16 },
});
