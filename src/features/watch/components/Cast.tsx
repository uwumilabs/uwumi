import React, { useEffect, useEffectEvent } from 'react';
import CastContext, {
  useCastState,
  useRemoteMediaClient,
  type CastError,
  type MediaLoadRequest,
} from 'react-native-google-cast';
import { BaseIconButton } from 'react-native-video-toolkit';
import { useToast } from '@/components/ui/heroui';
import { MaterialIconsIcon } from '@/components/ui/Icons';
import type { SubtitleTrack } from '@/constants/types';
import { useThemeStore } from '@/stores/useThemeStore';
import { themeCastDialog } from '@/modules/cast-dialog/castDialog';
import { castProxyModule, castUrl } from '@/modules/cast-proxy/castProxy';
import { isTV } from '@/utils/tv';

type MediaTrack = NonNullable<NonNullable<MediaLoadRequest['mediaInfo']>['mediaTracks']>[number];

/**
 * The player's Cast button, opening Google's device dialog: phones only, on builds that have the cast proxy. Not the
 * library's native button, which crashes iOS (5.0.0-beta.0 hands its props to React's RCTViewComponentView).
 */
export const PlayerCastButton = () => {
  const castState = useCastState();
  if (isTV || !castProxyModule) return null;
  return (
    <BaseIconButton
      testID="watch-cast"
      accessibilityLabel={castState === 'connected' ? 'Casting. Choose a device' : 'Cast'}
      onTap={async () => {
        await themeCastDialog(useThemeStore.getState().themeName);
        if (!(await CastContext.showCastDialog())) console.warn("Couldn't open the Cast dialog");
      }}
      IconComponent={() => (
        <MaterialIconsIcon name={castState === 'connected' ? 'cast-connected' : 'cast'} size={24} color="white" />
      )}
    />
  );
};

interface CastPlaybackOptions {
  url: string;
  headers?: Record<string, string>;
  hls: boolean;
  subtitles: SubtitleTrack[];
  title?: string;
  subtitle?: string;
  poster?: string;
  startAt: () => number;
  onCasting: () => void;
}

/**
 * While a Cast session is connected, plays the episode on the receiver from where it is here, through the cast proxy.
 * Google's default receiver plays HLS, MP4 and WebVTT, so MKV sources and SRT subtitles don't cast.
 */
export const useCastPlayback = ({
  url,
  headers,
  hls,
  subtitles,
  title,
  subtitle,
  poster,
  startAt,
  onCasting,
}: CastPlaybackOptions) => {
  const client = useRemoteMediaClient();
  const { toast } = useToast();

  // The proxy's errors are plain ones; the receiver's carry Cast codes
  const castFailed = (error: unknown) => {
    console.warn('Casting failed:', error);
    const { code, nativeCode, message } = error as Partial<CastError>;
    const codes = code === undefined ? undefined : nativeCode === undefined ? code : `${code} ${nativeCode}`;
    toast.show({
      variant: 'danger',
      label: "Couldn't play it on the TV",
      description: message && codes ? `${message} (${codes})` : (message ?? codes),
    });
  };

  const load = useEffectEvent(async (remote: NonNullable<typeof client>) => {
    const castable = subtitles.filter((track) => track.format !== 'srt');
    // Worked out before the try: the React Compiler skips a component with a conditional inside one
    const contentType = hls ? 'application/x-mpegURL' : 'video/mp4';
    const images = poster ? [{ url: poster }] : undefined;
    try {
      const [contentUrl, ...trackUrls] = await Promise.all([
        castUrl(url, headers),
        ...castable.map((track) => castUrl(track.uri, track.headers)),
      ]);
      if (!contentUrl) return;
      const mediaTracks = castable.map(
        (track, index): MediaTrack => ({
          id: index + 1,
          type: 'text',
          subtype: 'subtitles',
          name: track.title,
          language: track.language,
          contentId: trackUrls[index],
          contentType: 'text/vtt',
        }),
      );
      await remote.loadMedia({
        mediaInfo: {
          contentUrl,
          contentType,
          metadata: { type: 'movie', title, subtitle, images },
          mediaTracks,
        },
        startTime: startAt(),
        autoplay: true,
      });
      onCasting();
    } catch (error) {
      castFailed(error);
    }
  });

  // A new session, or a new episode or server while connected
  useEffect(() => {
    if (client && url) load(client);
  }, [client, url]);
  // The proxy listens on the network for the receiver; once the session ends, nothing needs it
  useEffect(() => {
    if (!client) castProxyModule?.stop();
  }, [client]);
};
