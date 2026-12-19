import React, { useEffect, useEffectEvent, useMemo, useRef, useState, useCallback } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MediaType, SubtitleTrack } from '@/constants/types';
import { IAnimeInfo, serverDisplayName } from 'react-native-consumet/core';
import { queryError, WAITING_FOR_CONNECTION } from '@/utils/errors';
import { useIsOnline } from '@/lib/network';
import { ThemedView } from '@/components/ui/ui-primitives';
import { MaterialIconsIcon } from '@/components/ui/Icons';
import {
  ControlButton,
  PlaybackInfo,
  PlayerOverlay,
  SkipSlot,
  type UpNext,
} from '@/features/watch/components/PlayerOverlay';
import { PlayerCastButton, useCastPlayback } from '@/features/watch/components/Cast';
import { EpisodesPanel } from '@/features/watch/components/EpisodesPanel';
import { usePlayerRotates } from '@/features/watch/components/AppVideoProvider';
import { TVGoToEpisode } from '@/features/watch/components/TVGoToEpisode';
import {
  AddSubtitlesItem,
  AddSubtitlesViews,
  type SubtitleLanguage,
  type SubtitleSearchResult,
} from '@/features/watch/components/AddSubtitles';
import { isSubtitleFile, SUBTITLE_FILE_TYPES } from '@/utils/subtitles';
import {
  ServerStatusScreen,
  ServerLoadingOverlay,
  type ServerChip,
  type ServerPhase,
} from '@/features/watch/components/ServerStatus';
import { ServerMenuItem, ServerMenuView } from '@/features/watch/components/ServerMenu';
import { MenuRow } from '@/features/watch/components/MenuRow';
import { openStreamInOtherApp, openVideoInOtherApp } from '@/lib/share';
import {
  SubtitleStyleItem,
  SubtitleStylePanel,
  useSubtitleStylePanel,
} from '@/features/watch/components/SubtitleStyleMenu';
import { pickedSubtitleTrack } from '@/features/watch/subtitleFile';
import ProviderSelection from '@/features/watch/components/ProviderSelection';
import { useQueryClient } from '@tanstack/react-query';
import { useFocusEffect, useIsFocused, useNavigation, useRouter, type NativeStackNavigationProp } from 'expo-router';
import RNOrientationDirector, { Orientation } from 'react-native-orientation-director';
import { useNowPlayingStore } from '@/stores/useEpisodesStore';
import {
  episodeLabel,
  episodeNumber as numberOf,
  getAdjacentEpisodes,
  seasonEpisodeLabel,
  type EpisodeContext,
  type EpisodeItem,
} from '@/utils/episodes';
import { episodeWatchHref, infoHref, SETTINGS_SCREENS, useWatchParams, watchHref } from '@/utils/routes';
import { infoTitle, isMovieType } from '@/utils/media';
import { useEpisodeList } from '@/hooks/useEpisodeList';
import {
  useSkipTimes,
  episodeTarget,
  useExternalSubtitles,
  externalSubtitlesQuery,
  canSearchExternalSubtitles,
} from '@/api/watchQueries';
import { isWatchedPercent, resumeAt, useWatchProgressStore } from '@/stores/useWatchProgressStore';
import { prefetchFirstAttempt, useServerPlayback, type ServerFailure } from '@/features/watch/hooks/useServerRotation';
import { recordIssue } from '@/stores/useErrorLogStore';
import { useBackHandler } from '@/hooks/useBackHandler';
import { useMediaInfo } from '@/api/infoQueries';
import { useContinueWatchingStore } from '@/stores/useContinueWatchingStore';
import { useExternalSubtitleStore } from '@/stores/useExternalSubtitleStore';
import { usePlayerSettingsStore } from '@/stores/usePlayerSettingsStore';
import { useDownloadedFileUri, useDownloadedThumbnailsUri } from '@/features/downloads/stores/useDownloadStore';
import { useSeekPreviewStore } from '@/features/watch/stores/useSeekPreviewStore';
import { useToast } from '@/components/ui/heroui';
import * as DocumentPicker from 'expo-document-picker';
import { useActiveProvider, useProviderName, useProviderSelectionStore } from '@/stores/useProviderStore';
import { isTV } from '@/utils/tv';
import { PerfProfiler, PerfRun } from '@/perf/perfHarness';
import {
  VideoPlayer,
  DefaultLayout,
  useVideoSelector,
  useFullscreen,
  useSettings,
  CustomVideoTrack,
  BaseIconButton,
  SkipNext,
  SkipPrevious,
  type SubtitleFile,
  type SubtitleTrack as PlayerSubtitleTrack,
} from 'react-native-video-toolkit';
import { useTitleLanguage } from '@/hooks/useTitleLanguage';

// The player's errors for a video the device can't decode (Media3's decoder and container codes, its format check)
// or open (AVFoundation's -11828 and -11829, as for an MKV on iOS): another try of the same file can't help
const UNSUPPORTED_VIDEO =
  /ERROR_CODE_DECOD|ERROR_CODE_PARSING_CONTAINER_UNSUPPORTED|NO_EXCEEDS_CAPABILITIES|NO_UNSUPPORTED_TYPE|AVFoundationErrorDomain -1182[89]/;

const failureOf = (message: string): ServerFailure => (UNSUPPORTED_VIDEO.test(message) ? 'unsupported' : 'playback');

const Watch = () => {
  const router = useRouter();
  const params = useWatchParams();
  const {
    mediaType,
    provider,
    id,
    mediaId,
    episodeId,
    uniqueId: routeUniqueId,
    title,
    poster,
    type,
    episodeNumber: routeEpisodeNumber,
    seasonNumber,
  } = params;
  const savePlayback = useWatchProgressStore((state) => state.savePlayback);
  const currentProvider = useActiveProvider(mediaType);
  const { data: mediaInfo } = useMediaInfo();
  const recordContinueWatching = useContinueWatchingStore((state) => state.record);
  const { toast } = useToast();
  const fullscreen = useVideoSelector((state) => state.fullscreen);
  const player = useVideoSelector((state) => state.player);
  const isPlaying = useVideoSelector((state) => state.isPlaying);
  const autoPip = usePlayerSettingsStore((state) => state.autoPip);
  const focused = useIsFocused();
  const { enterFullscreen, exitFullscreen } = useFullscreen();
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, object | undefined>>>();
  const [episodesOpen, setEpisodesOpen] = useState(false);
  const stylePanel = useSubtitleStylePanel();
  const openEpisodes = useCallback(() => setEpisodesOpen(true), []);
  const closeEpisodes = useCallback(() => setEpisodesOpen(false), []);

  // The same (cached) episode list the screen's EpisodeList shows
  const {
    episodes,
    context,
    movieSeasons,
    setSeason,
    isLoading: episodesLoading,
    error: listError,
    refetch: refetchList,
  } = useEpisodeList();
  // The list only holds the season on screen, but a TV episode's neighbours can be in the seasons either side
  const allEpisodes = useMemo<EpisodeItem[]>(
    () => (movieSeasons ? movieSeasons.flatMap((season) => season.episodes ?? []) : episodes),
    [movieSeasons, episodes],
  );
  const switchedProvider = !!provider && currentProvider !== provider;
  // A route can carry an older key than the loaded list (Continue watching saved before an upgrade); the list has
  // the current key and number
  const listedEpisode = switchedProvider
    ? allEpisodes.find((episode) => episode.uniqueId === routeUniqueId)
    : allEpisodes.find((episode) => episode.id === episodeId);
  const activeEpisodeId = switchedProvider ? listedEpisode?.id : episodeId;
  const activeMediaId = switchedProvider ? context.mediaId : mediaId;
  // A switched provider's list has to load before its episode id is known
  const waitingForList = switchedProvider && episodesLoading;
  // The route's id is empty when the provider didn't find the title
  const missingOnProvider = !activeEpisodeId && !waitingForList;
  const uniqueId = listedEpisode?.uniqueId ?? routeUniqueId;
  // A downloaded episode plays its file, with no servers, so it works offline. If the file won't play, it streams
  const downloadedUri = useDownloadedFileUri(uniqueId);
  const [downloadFailed, setDownloadFailed] = useState(false);
  const localUri = downloadFailed ? undefined : downloadedUri;
  const episodeNumber = listedEpisode?.number !== undefined ? String(listedEpisode.number) : routeEpisodeNumber;
  const adjacentEpisodes = useMemo(() => getAdjacentEpisodes(allEpisodes, uniqueId), [allEpisodes, uniqueId]);
  const playingSeason =
    movieSeasons?.findIndex((season) => season.episodes?.some((episode) => episode.uniqueId === uniqueId)) ?? -1;

  const { prevEpisode, nextEpisode, hasPrev, hasNext } = adjacentEpisodes;

  const [loadedLength, setLoadedLength] = useState(0);
  const malId = (mediaInfo as IAnimeInfo | undefined)?.malId;
  const aniSkip = usePlayerSettingsStore((state) => state.aniSkip);
  const { data: aniSkipTimes = [], isFetched: skipTimesFetched } = useSkipTimes({
    malId,
    // AniSkip numbers episodes as AniDB does, which a provider's numbering can differ from
    episodeNumber:
      listedEpisode && 'aniDbNumber' in listedEpisode && listedEpisode.aniDbNumber !== undefined
        ? String(listedEpisode.aniDbNumber)
        : episodeNumber,
    episodeLength: loadedLength,
    enabled: mediaType === MediaType.ANIME && aniSkip,
  });
  // AniSkip is off, has answered, or can't be asked without a MAL id; SkipSlot jumps where it has no intro or outro
  const skipForward = mediaType === MediaType.ANIME && (!aniSkip || skipTimesFetched || (!!mediaInfo && !malId));
  const upNext = useMemo<UpNext | undefined>(
    () => (nextEpisode ? { label: episodeLabel(numberOf(nextEpisode)), title: nextEpisode.title } : undefined),
    [nextEpisode],
  );

  const episodeContext = useMemo<EpisodeContext>(
    () => ({ ...context, mediaId: activeMediaId }),
    [context, activeMediaId],
  );

  // The route's title is the episode's when it came from Continue watching, so the show's name comes from its info
  const titleLanguage = useTitleLanguage();
  const shownTitle = infoTitle(mediaInfo, titleLanguage) || title;

  const goBack = useCallback(() => (router.canGoBack() ? router.back() : router.replace('/')), [router]);

  const openEpisode = useCallback(
    (episode: EpisodeItem | null) => {
      // An episode the provider doesn't have still opens, to show that it's not on the provider
      if (!episode?.uniqueId) {
        toast.show({ variant: 'danger', label: 'Unable to navigate', description: 'Episode data is invalid' });
        return;
      }
      router.replace(episodeWatchHref(episode, episodeContext));
    },
    [episodeContext, router, toast],
  );

  const handlePrevEpisode = useCallback(() => {
    if (hasPrev) openEpisode(prevEpisode);
  }, [hasPrev, prevEpisode, openEpisode]);
  const handleNextEpisode = useCallback(() => {
    if (hasNext) openEpisode(nextEpisode);
  }, [hasNext, nextEpisode, openEpisode]);

  // The watch screen is fullscreen until it leaves. Changing episode replaces the route, so only leaving the screen
  // exits fullscreen; otherwise every episode would rotate to portrait and back.
  const leavingRef = useRef(false);
  const keepFullscreen = useEffectEvent((isFullscreen: boolean) => {
    if (!isFullscreen && !leavingRef.current) enterFullscreen();
  });
  useEffect(() => keepFullscreen(fullscreen), [fullscreen]);
  const leaveFullscreen = useEffectEvent(() => exitFullscreen());
  // expo-router 58 has no beforeRemove event. By unmount the state shows where we went: another watch route means
  // the episode was replaced (stay in fullscreen); this route on top is React's dev remount
  useEffect(
    () => () => {
      const state = navigation.getState();
      if (state?.routes[state.index]?.name === 'watch/[mediaType]') return;
      leavingRef.current = true;
      leaveFullscreen();
    },
    [navigation],
  );

  // Details opens the error log upright, and the player turns back to landscape as it shows again
  const rotates = usePlayerRotates();
  const uprightRef = useRef(false);
  const openDetails = () => {
    if (rotates) {
      uprightRef.current = true;
      RNOrientationDirector.lockTo(Orientation.portrait);
    }
    router.push(SETTINGS_SCREENS.developer.href);
  };

  // Leaving turns a phone back to portrait. Turned as this screen closed, it drew the player for portrait (Android) or
  // the screen below for landscape (iOS) during the turn, so the screen goes black and turns first, as other video apps
  // do, then closes onto an upright screen. Back leaves this way too: the toolkit lets it through (`backExitsFullscreen`)
  const [leaving, setLeaving] = useState<'cover' | 'turn' | null>(null);
  const leave = () => {
    if (leaving) return;
    if (!rotates) {
      goBack();
      return;
    }
    setLeaving('cover');
    // The cover is drawn a frame after React commits it
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        leavingRef.current = true;
        exitFullscreen();
        setLeaving('turn');
      }),
    );
  };
  // The screen below follows the window and the insets again once it's focused, so it shows once the window is upright
  // and the status bar is back (Android reports the bar a few frames after the turn), or after a second
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const { top: topInset } = useSafeAreaInsets();
  const settled = leaving === 'turn' && windowHeight >= windowWidth && topInset > 0;
  const wentBackRef = useRef(false);
  const goBackOnce = useEffectEvent(() => {
    if (wentBackRef.current) return;
    wentBackRef.current = true;
    goBack();
  });
  useEffect(() => {
    if (leaving !== 'turn') return;
    if (settled) {
      goBackOnce();
      return;
    }
    const timer = setTimeout(goBackOnce, 1000);
    return () => clearTimeout(timer);
  }, [leaving, settled]);
  useBackHandler(!isTV && focused, () => {
    leave();
    return true;
  });
  const leavingCover = leaving && <View className="absolute inset-0 bg-black" style={{ zIndex: 10001 }} />;

  useFocusEffect(
    useCallback(() => {
      if (uprightRef.current) {
        uprightRef.current = false;
        RNOrientationDirector.lockTo(Orientation.landscape);
      }
      if (playingSeason >= 0) setSeason(playingSeason);
      return () => {
        // The next episode's screen may have taken over already, as replacing the route focuses it first
        if (useNowPlayingStore.getState().currentUniqueId === uniqueId) {
          useNowPlayingStore.getState().setCurrentUniqueId(null);
        }
      };
    }, [uniqueId, playingSeason, setSeason]),
  );
  // The info page still shows while this screen comes in, so the episode is marked as playing only once it's covered:
  // marked on focus, its row turned into the taller "playing" card mid-transition
  useEffect(
    () =>
      navigation.addListener('transitionEnd', ({ data }) => {
        if (!data.closing && uniqueId) useNowPlayingStore.getState().setCurrentUniqueId(uniqueId);
      }),
    [navigation, uniqueId],
  );

  const dub = useProviderSelectionStore((state) => state.dub);
  const target = useMemo(
    () =>
      episodeTarget({
        mediaType,
        provider: currentProvider,
        episodeId: activeEpisodeId ?? '',
        mediaId: activeMediaId,
        dub,
      }),
    [mediaType, currentProvider, activeEpisodeId, dub, activeMediaId],
  );
  const playback = useServerPlayback(target, !waitingForList && !localUri);
  const nextDownloaded = !!useDownloadedFileUri(nextEpisode?.uniqueId);
  const nextTarget =
    nextEpisode?.id && !nextDownloaded
      ? episodeTarget({
          mediaType,
          provider: currentProvider,
          episodeId: nextEpisode.id,
          mediaId: activeMediaId,
          dub,
        })
      : undefined;
  // The next episode's stream is fetched this long before the end (Settings › Player), so it plays as it opens
  const prefetchNextSeconds = usePlayerSettingsStore((state) => state.prefetchNextSeconds);
  const prefetchedRef = useRef<string | null>(null);
  const { serversQuery, rotation } = playback;
  const serverNames = useMemo(() => playback.servers.map((server) => server.name), [playback.servers]);
  const serverLabels = useMemo(() => {
    const names = playback.servers.map((server) => serverDisplayName(server.name, server.label));
    // With one extractor behind every server its name adds nothing ("MegaPlay · HD-1"), so only the site's labels show
    const prefix = names[0]?.includes(' · ') ? `${names[0].split(' · ')[0]} · ` : '';
    const shared = !!prefix && names.every((name) => name.startsWith(prefix) && name.length > prefix.length);
    return Object.fromEntries(
      playback.servers.map((server, index) => [
        server.name,
        shared ? names[index]!.slice(prefix.length) : names[index]!,
      ]),
    );
  }, [playback.servers]);
  const labelOf = (name: string) => serverLabels[name] ?? serverDisplayName(name);
  // After a switch: which server took over, and which failed before it
  const switchNotice = (current: string) => {
    const skipped = Object.keys(rotation.failed);
    const which = skipped.length === 1 ? labelOf(skipped[0]!) : `${skipped.length} servers`;
    return `Playing from ${labelOf(current)} (${which} skipped)`;
  };

  const subtitleLanguage = useExternalSubtitleStore((state) => state.language);
  const subtitleSearch = useMemo(
    () => ({ imdbId: mediaInfo?.mappings?.imdb?.replace('tt', '') || '', episodeNumber, seasonNumber, type }),
    [mediaInfo?.mappings?.imdb, episodeNumber, seasonNumber, type],
  );
  // Only TMDB titles carry an IMDb id
  const canSearchSubtitles = mediaType === MediaType.MOVIE && canSearchExternalSubtitles(subtitleSearch);
  const wantsExternalSubtitles = !!subtitleLanguage && mediaType === MediaType.MOVIE;
  const { data: externalSubtitles } = useExternalSubtitles({
    ...subtitleSearch,
    language: subtitleLanguage,
    // A download already carries the subtitles it was saved with
    enabled: wantsExternalSubtitles && !localUri,
  });

  const data = playback.sources;
  // The provider's own intro and outro first, AniSkip's where it has none
  const skipTimes = data?.skipTimes.length ? data.skipTimes : aniSkipTimes;
  // Drawn on the seek bar, the stretches the skip button jumps over
  const skipSegments = useMemo(
    () => skipTimes.map(({ start, end, type }) => ({ start, end, kind: type })),
    [skipTimes],
  );

  useBackHandler(episodesOpen, () => {
    setEpisodesOpen(false);
    return true;
  });

  const playheadRef = useRef(0);
  const recordedEpisodeRef = useRef<string | null>(null);
  const savedBucketRef = useRef('');

  const [addedSubtitles, setAddedSubtitles] = useState<SubtitleTrack[]>([]);
  const pendingTrackUriRef = useRef<string | null>(null);
  const { textTracks: captionTracks, setTextTrack } = useSettings();
  // Hard-subbed HLS still lists the unnamed, empty caption track ExoPlayer assumes, so only files and the stream's own
  // tracks with a language count as subtitles to style (the list's Off entry is neither)
  const hasSubtitles = captionTracks.some(
    (track) => track.source === 'file' || (track.source === 'native' && !!track.language),
  );
  const queryClient = useQueryClient();

  // The toolkit picks a track whenever it relists the subtitle files, so the added one goes on after that
  useEffect(() => {
    const added = captionTracks.find((track) => track.source === 'file' && track.uri === pendingTrackUriRef.current);
    if (!added) return;
    pendingTrackUriRef.current = null;
    setTextTrack(added);
  }, [captionTracks, setTextTrack]);

  // Puts this show at the front of Continue watching
  const rememberEpisode = useCallback(() => {
    const showTitle = infoTitle(mediaInfo, titleLanguage);
    const showImage = mediaInfo?.image;
    recordContinueWatching({
      mediaType,
      showId: id,
      showTitle,
      showImage,
      uniqueId,
      // Unknown while the list loads, or when a season TMDB couldn't load might hold the next episode
      hasNextEpisode:
        adjacentEpisodes.currentIndex >= 0 && !movieSeasons?.some((season) => season.failed)
          ? adjacentEpisodes.hasNext
          : undefined,
      watchParams: watchHref({
        ...params,
        uniqueId,
        episodeNumber,
        // Resumes on the provider it was switched to
        ...(switchedProvider &&
          activeEpisodeId && { provider: currentProvider, episodeId: activeEpisodeId, mediaId: activeMediaId }),
      }).params,
      infoParams: infoHref({ mediaType, id, type, title: showTitle, image: showImage }).params,
    });
  }, [
    mediaInfo,
    id,
    params,
    recordContinueWatching,
    mediaType,
    uniqueId,
    episodeNumber,
    switchedProvider,
    activeEpisodeId,
    activeMediaId,
    adjacentEpisodes,
    movieSeasons,
    currentProvider,
    type,
    titleLanguage,
  ]);

  // react-native-video 7's progress events carry no duration; onLoad's is kept here
  const durationRef = useRef(0);
  const handleProgress = useCallback(
    ({ currentTime }: { currentTime: number }) => {
      const seekableDuration = durationRef.current;
      playheadRef.current = currentTime;
      // Save every 5 seconds: progress events come every 250 ms, so once per 5 s bucket, not on each event in it
      const bucket = `${uniqueId}:${Math.floor(currentTime / 5)}`;
      if (!uniqueId || !(seekableDuration > 0) || savedBucketRef.current === bucket) return;
      savedBucketRef.current = bucket;
      savePlayback(uniqueId, currentTime, seekableDuration);
      if (
        nextTarget &&
        prefetchNextSeconds > 0 &&
        seekableDuration - currentTime <= prefetchNextSeconds &&
        prefetchedRef.current !== uniqueId
      ) {
        prefetchedRef.current = uniqueId;
        prefetchFirstAttempt(nextTarget);
      }
      // Again on finishing, by when the episode list (and so whether there's a next one) has loaded
      const recordKey = `${uniqueId}:${isWatchedPercent((currentTime / seekableDuration) * 100)}`;
      if (recordedEpisodeRef.current !== recordKey) {
        recordedEpisodeRef.current = recordKey;
        rememberEpisode();
      }
    },
    [uniqueId, savePlayback, rememberEpisode, nextTarget, prefetchNextSeconds],
  );

  const videoTracks = useMemo(() => {
    if (!data?.sources || data.sources.length === 0) return undefined;
    const tracks: CustomVideoTrack[] = [];
    data.sources.forEach((track, index) => {
      if (track?.url) {
        const quality = track.quality?.toLowerCase() || '';
        const auto = quality === 'auto' || quality === 'default';
        const match = quality.match(/(\d{3,4})p/);
        tracks.push({
          index,
          height: match ? Number(match[1]) : auto ? 9999 : 0,
          label: auto ? 'Auto' : quality.toUpperCase(),
          uri: track.url,
        } as CustomVideoTrack);
      }
    });
    const sortedTracks = tracks.sort((a, b) => (b.height || 0) - (a.height || 0));
    sortedTracks.forEach((track, idx) => {
      (track as CustomVideoTrack & { index: number }).index = idx;
    });
    return sortedTracks;
  }, [data]);

  const source =
    localUri ||
    data?.sources?.[0]?.url ||
    data?.sources?.find((s) => s.quality === 'auto' || s.quality === 'default')?.url ||
    '';
  const sourceHeaders = localUri ? undefined : data?.headers;
  const sourceIsHls =
    !localUri && (!!data?.sources?.find((s) => s.url === source)?.isM3U8 || /\.m3u8(\?|$)/i.test(source));

  const downloadedThumbnails = useDownloadedThumbnailsUri(localUri ? uniqueId : undefined);
  const providerThumbnails = data?.thumbnails;
  const setSeekPreviewSource = useSeekPreviewStore((state) => state.setSource);
  useEffect(() => {
    const url = localUri ? downloadedThumbnails : providerThumbnails;
    setSeekPreviewSource(url ? { url, headers: sourceHeaders } : null);
    return () => setSeekPreviewSource(null);
  }, [localUri, downloadedThumbnails, providerThumbnails, sourceHeaders, setSeekPreviewSource]);

  // The source's own tracks first, so they're picked over external ones in the same language
  const subtitleTracks = useMemo<SubtitleTrack[]>(
    () => [...(data?.subtitles ?? []), ...(externalSubtitles ?? []), ...addedSubtitles],
    [data?.subtitles, externalSubtitles, addedSubtitles],
  );
  useCastPlayback({
    url: source,
    headers: sourceHeaders,
    hls: sourceIsHls,
    subtitles: subtitleTracks,
    title,
    subtitle: isMovieType(type) ? undefined : `Episode ${episodeNumber}`,
    poster,
    startAt: () => playheadRef.current,
    onCasting: () => player?.pause(),
  });

  // react-native-video sends the source's headers with each file, so they have none of their own; a file without a
  // known format is read by its extension
  // The extension's own tracks say where they come from ("English · AniKoto"); OpenSubtitles' and added files' titles
  // already do
  const providerTrackUris = useMemo(() => new Set(data?.subtitles?.map((track) => track.uri)), [data?.subtitles]);
  const providerName = useProviderName(mediaType, currentProvider);
  const subtitleFiles = useMemo(
    () =>
      subtitleTracks.map(
        (track) =>
          ({
            label: providerTrackUris.has(track.uri) ? `${track.title} · ${providerName}` : track.title,
            language: track.language,
            type: track.format ?? 'auto',
            uri: track.uri,
          }) as SubtitleFile,
      ),
    [subtitleTracks, providerTrackUris, providerName],
  );

  // Listed above "Off" in the Subtitles menu
  const addedTrackUris = useMemo(
    () => new Set([...(externalSubtitles ?? []), ...addedSubtitles].map((track) => track.uri)),
    [externalSubtitles, addedSubtitles],
  );

  const addSubtitleTracks = useCallback(
    (tracks: SubtitleTrack[]) => {
      const loaded = new Set(subtitleTracks.map((track) => track.uri));
      const fresh = tracks.filter((track) => !loaded.has(track.uri));
      // Already listed, such as the Settings language's
      if (!fresh.length) {
        const existing = captionTracks.find((track) => track.uri === tracks[0]?.uri);
        if (existing) setTextTrack(existing);
        return;
      }
      pendingTrackUriRef.current = fresh[0].uri;
      setAddedSubtitles((previous) => [...previous, ...fresh]);
    },
    [subtitleTracks, captionTracks, setTextTrack],
  );

  const addSubtitleFile = useCallback(async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
    if (result.canceled) return;
    const file = result.assets[0];
    if (!isSubtitleFile(file.name)) {
      toast.show({
        variant: 'danger',
        label: 'Not a subtitle file',
        description: `Pick an ${SUBTITLE_FILE_TYPES} file.`,
      });
      return;
    }
    addSubtitleTracks([await pickedSubtitleTrack(file)]);
  }, [addSubtitleTracks, toast]);

  const searchSubtitles = useCallback(
    async ({ code }: SubtitleLanguage): Promise<SubtitleSearchResult> => {
      try {
        const tracks = await queryClient.fetchQuery(externalSubtitlesQuery({ ...subtitleSearch, language: code }));
        if (!tracks.length) return 'none';
        addSubtitleTracks(tracks);
        return 'added';
      } catch {
        return 'failed';
      }
    },
    [queryClient, subtitleSearch, addSubtitleTracks],
  );

  // Another player takes over from here; VLC and MX Player report where they stopped, which is saved
  const openInOtherApp = useCallback(async () => {
    player?.pause();
    const episodeName = seasonEpisodeLabel(seasonNumber, episodeNumber);
    const name = isMovieType(type) ? (shownTitle ?? 'Video') : `${shownTitle ?? ''} · ${episodeName}`;
    try {
      if (localUri) {
        await openVideoInOtherApp(localUri, name);
        return;
      }
      const played = await openStreamInOtherApp({
        url: source,
        title: name,
        subtitles: subtitleTracks,
        startAt: playheadRef.current,
      });
      // Nested: the React Compiler skips a component with a logical expression inside a try block
      if (played) {
        if (uniqueId) savePlayback(uniqueId, played.position, played.duration);
      }
    } catch (error) {
      console.warn("Couldn't open another player:", error);
      toast.show({ variant: 'danger', label: 'No app could open this video' });
    }
  }, [
    player,
    type,
    shownTitle,
    seasonNumber,
    episodeNumber,
    localUri,
    source,
    subtitleTracks,
    uniqueId,
    savePlayback,
    toast,
  ]);

  // Why no server can be tried: the episode list or the server list failed, or there's no connection
  const online = useIsOnline();
  const statusError = missingOnProvider
    ? listError
    : (queryError(serversQuery) ?? (!online && !playback.loaded ? WAITING_FOR_CONNECTION : null));
  const phase: ServerPhase | 'loading' | 'playing' = localUri
    ? playback.loaded
      ? 'playing'
      : 'loading'
    : statusError
      ? 'unavailable'
      : missingOnProvider
        ? 'missing'
        : rotation.exhausted
          ? 'exhausted'
          : !source || waitingForList
            ? 'finding'
            : playback.loaded
              ? 'playing'
              : 'loading';

  const chips = useMemo<ServerChip[]>(
    () =>
      rotation.order.map((name) => ({
        name,
        label: serverLabels[name] ?? serverDisplayName(name),
        state: rotation.failed[name] ? 'failed' : name === rotation.attempt?.server ? 'current' : 'pending',
        reason: rotation.failed[name],
      })),
    [rotation.order, rotation.failed, rotation.attempt?.server, serverLabels],
  );
  const position = rotation.attempt ? rotation.order.indexOf(rotation.attempt.server) + 1 : 0;
  const { pick } = playback;
  const pickServer = useCallback((name: string) => pick(name, playheadRef.current), [pick]);

  if (phase !== 'loading' && phase !== 'playing') {
    return (
      <ThemedView testID="watch-screen" useStatusBar={false} useSafeArea>
        <ServerStatusScreen
          phase={phase}
          title={shownTitle}
          episodeName={isMovieType(type) ? shownTitle : seasonEpisodeLabel(seasonNumber, episodeNumber)}
          poster={poster}
          error={statusError}
          providerName={providerName}
          chips={chips}
          onBack={leave}
          onPick={rotation.pick}
          onRetry={
            phase === 'unavailable'
              ? () => (missingOnProvider ? refetchList() : serversQuery.refetch())
              : rotation.retryAll
          }
          onDetails={openDetails}
          changeProvider={
            <ProviderSelection
              mediaType={mediaType}
              isDubbed={params.isDubbed}
              size="sm"
              tvFocus={phase === 'finding' || phase === 'missing'}
            />
          }
        />
        {leavingCover}
      </ThemedView>
    );
  }

  return (
    <ThemedView testID="watch-screen" useStatusBar={false} useSafeArea>
      <PerfRun />
      <VideoPlayer
        // A fresh native player per attempt: a failed one can't deliver late events to the next
        key={`${activeEpisodeId || 'video'}|${rotation.attemptKey}`}
        gestureProps={{ onSwipeUp: openEpisodes, onSwipeDown: closeEpisodes, onSingleTap: closeEpisodes }}
        viewProps={{
          resizeMode: 'contain',
          poster: { source: { uri: poster }, resizeMode: 'contain' },
          autoEnterPictureInPicture: !isTV && focused && isPlaying && autoPip,
        }}
        setup={(video) => {
          video.mixAudioMode = 'mixWithOthers';
        }}
        events={{
          onProgress: handleProgress,
          onError: (error) => {
            recordIssue('error', 'player', [
              `${providerName} · ${localUri ? 'downloaded file' : rotation.attempt ? labelOf(rotation.attempt.server) : 'no server'} failed (${error.code}):`,
              error.message,
            ]);
            if (localUri) {
              console.error('❌ The downloaded file would not play, streaming instead:', localUri);
              toast.show({ label: 'This download won’t play', description: 'Streaming the episode instead' });
              setDownloadFailed(true);
              return;
            }
            playback.onError(playheadRef.current, failureOf(error.message));
          },
          onLoad: ({ duration }) => {
            const resume = playback.onLoad();
            durationRef.current = duration;
            setLoadedLength(Math.round(duration));
            const startAt = resume ?? resumeAt(uniqueId, duration);
            playheadRef.current = startAt;
            player?.seekTo(startAt);
          },
        }}
        customVideoTracks={videoTracks}
        source={{
          uri: source,
          type: sourceIsHls ? 'm3u8' : undefined,
          headers: sourceHeaders,
          externalSubtitles: subtitleFiles,
          // Progressive files (VegaMovies' MKVs) only: HLS and sources with subtitle files aren't cached
          shouldCache: !localUri,
          bufferConfig: {
            minBufferMs: 60000,
            maxBufferMs: 120000,
            bufferForPlaybackMs: 2500,
            bufferForPlaybackAfterRebufferMs: 5000,
            backBufferDurationMs: 30000,
            bufferingStrategy: 'dependingOnMemory',
            maxHeapAllocationPercent: 0.25,
            automaticallyWaitsToMinimizeStalling: true,
          },
        }}>
        <DefaultLayout
          title={shownTitle}
          progressBarProps={{ segments: skipSegments }}
          titleProps={{ style: { width: windowWidth * 0.75 }, numberOfLines: 1 }}
          subtitle={[
            !isMovieType(type) && seasonEpisodeLabel(seasonNumber, episodeNumber),
            !isMovieType(type) && listedEpisode?.title,
          ]
            .filter(Boolean)
            .join(' · ')}
          pinSubtitleTrack={(track) => {
            const { uri } = track as PlayerSubtitleTrack;
            return typeof uri === 'string' && addedTrackUris.has(uri);
          }}
          slots={{
            beforeSubtitleTracks: (
              <>
                {!isTV && <AddSubtitlesItem canSearch={canSearchSubtitles} onAddFile={addSubtitleFile} />}
                {hasSubtitles && <SubtitleStyleItem onOpen={stylePanel.show} />}
              </>
            ),
            afterMenuItems: !isTV ? (
              <MenuRow
                testID="video-settings-open-in-other-app"
                title="Open in another app"
                value=""
                icon="open-outline"
                onPress={() => void openInOtherApp()}
              />
            ) : undefined,
            beforeMenuItems: serverNames.length ? (
              <ServerMenuItem current={rotation.attempt ? labelOf(rotation.attempt.server) : undefined} />
            ) : undefined,
            menuViews: (
              <>
                <ServerMenuView
                  servers={serverNames}
                  labels={serverLabels}
                  current={rotation.attempt?.server}
                  failed={rotation.failed}
                  onPick={pickServer}
                />
                {!isTV && canSearchSubtitles && (
                  <AddSubtitlesViews onAddFile={addSubtitleFile} onSearch={searchSubtitles} />
                )}
              </>
            ),
            beforeTitle: (
              <BaseIconButton
                testID="watch-back"
                accessibilityLabel="Back"
                onTap={leave}
                IconComponent={() => <MaterialIconsIcon name="arrow-back" size={26} color="white" />}
              />
            ),
            beforeSubtitleToggleButton: <PlayerCastButton />,
            afterTimeDisplay: (
              <PlaybackInfo
                source={
                  localUri
                    ? 'Downloaded · works offline'
                    : rotation.attempt
                      ? labelOf(rotation.attempt.server)
                      : undefined
                }
              />
            ),
            beforeMuteButton: isTV ? (
              <BaseIconButton
                testID="watch-episodes"
                accessibilityLabel="Episodes"
                onTap={openEpisodes}
                IconComponent={() => <MaterialIconsIcon name="video-library" size={24} color="white" />}
              />
            ) : (
              <ControlButton testID="watch-episodes" label="Episodes" onPress={openEpisodes} />
            ),
            beforeProgressBar: (
              <SkipSlot skipTimes={skipTimes} skipForward={skipForward} upNext={upNext} onNext={handleNextEpisode} />
            ),
            beforeCenterPlayButton: (
              <BaseIconButton
                testID="watch-previous"
                accessibilityLabel="Previous episode"
                onTap={handlePrevEpisode}
                IconComponent={() => (
                  <SkipPrevious size={30} color={hasPrev ? 'white' : 'rgba(255,255,255,0.5)'} className="mr-10" />
                )}
              />
            ),
            afterCenterPlayButton: (
              <BaseIconButton
                testID="watch-next"
                accessibilityLabel="Next episode"
                onTap={handleNextEpisode}
                IconComponent={() => (
                  <SkipNext size={30} color={hasNext ? 'white' : 'rgba(255,255,255,0.5)'} className="ml-10" />
                )}
              />
            ),
          }}
        />
        <PlayerOverlay skipTimes={skipTimes} upNext={upNext} onNext={handleNextEpisode} />
        <ServerLoadingOverlay
          loading={phase === 'loading'}
          label={
            localUri
              ? 'Loading the download'
              : rotation.attempt?.reloads
                ? `Reconnecting to ${labelOf(rotation.attempt.server)}`
                : `Starting ${rotation.attempt ? labelOf(rotation.attempt.server) : ''} · ${position} of ${rotation.order.length}`
          }
          notice={rotation.switched && rotation.attempt ? switchNotice(rotation.attempt.server) : undefined}
        />
        {/* The toolkit's ended flag outlives a source until the next one loads, so a new episode would otherwise
            count down to the one after it before it plays */}
        {upNext && phase === 'playing' && (
          <VideoPlayer.UpNext
            title={upNext.title ? `${upNext.label} · ${upNext.title}` : upNext.label}
            onPlayNext={handleNextEpisode}
          />
        )}
      </VideoPlayer>
      <PerfProfiler id="EpisodesPanel">
        <EpisodesPanel
          currentUniqueId={uniqueId}
          open={episodesOpen}
          onOpenChange={setEpisodesOpen}
          onSelect={openEpisode}
        />
      </PerfProfiler>
      <SubtitleStylePanel panel={stylePanel} />
      {isTV && (
        <TVGoToEpisode
          episodes={episodes}
          currentUniqueId={uniqueId}
          enabled={phase === 'playing' && !episodesOpen && !stylePanel.open}
          onOpen={openEpisode}
        />
      )}
      {leavingCover}
    </ThemedView>
  );
};

export default Watch;
