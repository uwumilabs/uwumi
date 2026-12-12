import { Linking, Platform, Share } from 'react-native';
import { seasonEpisodeLabel } from '@/utils/episodes';
import { openBrowserAsync } from 'expo-web-browser';
import * as IntentLauncher from 'expo-intent-launcher';
import { File as FsFile } from 'expo-file-system';
import { Image as ExpoImage } from 'expo-image';
import { infoShareLink } from '@/utils/routes';
import { currentTheme } from '@/hooks/useCurrentTheme';
import { CACHE_DIR, ensureDirectory, fileUri } from './files';

// In the app's own task: Android's default opens a second uwumi card in recents. Its bars take the app's colours
export const openBrowser = (url: string) => {
  const theme = currentTheme();
  return openBrowserAsync(url, {
    createTask: false,
    toolbarColor: theme.barBackground,
    secondaryToolbarColor: theme.barBackground,
    controlsColor: theme.accent,
  });
};

const FLAG_GRANT_READ_URI_PERMISSION = 1;

/**
 * Hands a downloaded video to another app. Android: an "Open with" for video players, through expo-file-system's
 * FileProvider, as other apps can't read the app's storage directly. iOS: the share sheet (Open in VLC, Save to Files).
 */
export const openVideoInOtherApp = async (fileUri: string, title?: string) => {
  if (Platform.OS === 'android') {
    await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
      data: new FsFile(fileUri).contentUri,
      type: 'video/*',
      flags: FLAG_GRANT_READ_URI_PERMISSION,
      ...(title && { extra: { title } }),
    });
    return;
  }
  await Share.share({ url: fileUri, title });
};

/**
 * Hands a stream to another video player. Android: "Open with", with the extras MX Player and VLC read (title, start
 * position, subtitle files). iOS: opens the link. Resolves with where playback stopped, in seconds, when the player
 * reports it (VLC and MX Player do), else null.
 */
export const openStreamInOtherApp = async ({
  url,
  title,
  subtitles = [],
  startAt = 0,
}: {
  url: string;
  title: string;
  subtitles?: { uri: string; title: string }[];
  startAt?: number;
}) => {
  if (Platform.OS !== 'android') {
    await Linking.openURL(url);
    return null;
  }
  const extras: Record<string, unknown> = {
    title,
    position: Math.floor(startAt * 1000),
    return_result: true,
    filename: title,
  };
  if (subtitles.length) {
    const uris = subtitles.map((subtitle) => subtitle.uri);
    Object.assign(extras, {
      subs: uris,
      'subs.enable': uris,
      'subs.name': subtitles.map((subtitle) => subtitle.title),
      'subs.filename': uris,
      subtitle: uris[0],
      subtitles_location: uris[0],
    });
  }
  const result = await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: url,
    type: 'video/*',
    flags: FLAG_GRANT_READ_URI_PERMISSION,
    extra: extras,
  });
  // In ms, under either name
  const played = result.extra as
    | { extra_position?: number; position?: number; extra_duration?: number; duration?: number }
    | undefined;
  const position = played?.extra_position ?? played?.position;
  const duration = played?.extra_duration ?? played?.duration;
  return position && duration ? { position: position / 1000, duration: duration / 1000 } : null;
};

/**
 * Shares an image. iOS shares the file itself, from the image cache, named after `title`. Android can only share text
 * without a native share module, so it shares the image's link, which chat apps show as a preview.
 */
export const shareImage = async (uri: string, title?: string) => {
  const cached = Platform.OS === 'ios' ? await ExpoImage.getCachePathAsync(uri) : null;
  if (cached) {
    const extension = /\.(jpe?g|png|webp|gif)(?:\?|$)/i.exec(uri)?.[1] ?? 'jpg';
    const base = (title ?? '').replace(/[\\/:*?"<>|]/g, '').trim() || 'image';
    const file = new FsFile(ensureDirectory(`${CACHE_DIR}/share`), `${base}.${extension}`);
    if (file.exists) file.delete();
    new FsFile(cached.startsWith('file:') ? cached : fileUri(cached)).copy(file);
    await Share.share({ url: file.uri });
    return;
  }
  await Share.share({ message: title ? `${title}\n${uri}` : uri });
};

/** Shares a link to a title's info page, or to one of its episodes */
export const shareMedia = (target: Parameters<typeof infoShareLink>[0]) => {
  const { title, episode, season } = target;
  const label = episode ? `${title ?? ''} · ${seasonEpisodeLabel(season, episode)}` : title;
  return Share.share({ message: `Watch ${label} on uwumi\n${infoShareLink(target)}` });
};
