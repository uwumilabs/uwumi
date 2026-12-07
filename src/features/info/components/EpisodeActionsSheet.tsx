import React, { memo, useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Platform, ScrollView, Text, View } from 'react-native';
import { serverDisplayName, type IEpisodeServer } from 'react-native-consumet/core';
import { resumeAt, useWatchProgressStore } from '@/stores/useWatchProgressStore';
import { episodeTarget, useEpisodeServers, useEpisodeSources } from '@/api/watchQueries';
import { useLastServerStore, lastServerKey } from '@/stores/useLastServerStore';
import { useDownloadStore, useDownloadedFileUri } from '@/features/downloads/stores/useDownloadStore';
import {
  episodeLabel,
  episodeNumber,
  episodeSeason,
  episodeTitle,
  notOnProvider,
  type EpisodeContext,
  type EpisodeItem,
} from '@/utils/episodes';
import { useMediaInfo, useShownTitle } from '@/api/infoQueries';
import { focusOnMount, isTV } from '@/utils/tv';
import { openVideoInOtherApp, shareMedia } from '@/lib/share';
import { useProviderName, useProviderSelectionStore } from '@/stores/useProviderStore';
import * as IntentLauncher from 'expo-intent-launcher';
import { HUXStack, HUYStack, RippleButton } from '@/components/ui/ui-primitives';
import { BottomSheet } from '@/components/native/sheet/BottomSheet';
import { IoniconsIcon } from '@/components/ui/Icons';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useToast } from '@/components/ui/heroui';
import { showUndoToast } from '@/components/ui/UndoToast';

interface EpisodeActionsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  episode: EpisodeItem | null;
  /** The show the episode is from, on the provider the list is from */
  context: EpisodeContext;
  /** Opens at the download's server and quality choice (a row's download button) rather than the menu */
  startAt?: 'download';
}

interface SheetButtonProps {
  testID: string;
  onPress: () => void;
  icon?: React.ComponentProps<typeof IoniconsIcon>['name'];
  label: string;
  /** Under the label, smaller */
  detail?: string;
  /** Leads on to another step of the sheet */
  chevron?: boolean;
  destructive?: boolean;
  /** TV: takes the focus as the step opens */
  focusOnOpen?: boolean;
  /** Not the group's last row: a divider under it */
  divided?: boolean;
}

/** A row of the sheet's grouped list: a muted icon, the label, and a chevron where it leads on */
const StyledSheetButton: React.FC<SheetButtonProps> = memo(
  ({ testID, onPress, icon, label, detail, chevron, destructive, focusOnOpen, divided }) => {
    const theme = useCurrentTheme();
    return (
      <TVFocusWrapper
        testID={testID}
        ref={focusOnOpen ? focusOnMount : undefined}
        onPress={onPress}
        focusScale={1}
        focusBorderRadius={12}
        accessibilityRole="button"
        className={`min-h-[52px] flex-row items-center gap-3.5 px-3.5 py-2.5 ${divided ? 'border-b border-border/50' : ''}`}>
        {icon && <IoniconsIcon name={icon} size={20} color={destructive ? theme.danger : theme.muted} />}
        <HUYStack className="min-w-0 flex-1 gap-0.5">
          <Text className={`text-[15px] ${destructive ? 'text-danger' : 'text-foreground'}`} numberOfLines={1}>
            {label}
          </Text>
          {!!detail && (
            <Text className="text-xs text-subtle" numberOfLines={1}>
              {detail}
            </Text>
          )}
        </HUYStack>
        {chevron && <IoniconsIcon name="chevron-forward" size={18} color={theme.subtle} />}
      </TVFocusWrapper>
    );
  },
);

StyledSheetButton.displayName = 'StyledSheetButton';

/** Rows grouped in one rounded surface, as the app's lists are. Not clipped: a TV focus ring is drawn outside its row */
const SheetGroup = ({ children }: { children: React.ReactNode }) => (
  <View className="rounded-2xl bg-surface">{children}</View>
);

const NO_SERVERS: IEpisodeServer[] = [];

// On TV the sheet's own scroll view follows focus; a second one nested inside would hide focused rows below its fold

const SheetList = ({ children }: { children: React.ReactNode }) =>
  isTV ? <View>{children}</View> : <ScrollView style={{ maxHeight: 400 }}>{children}</ScrollView>;

const ListState = ({
  loading,
  title,
  subtitle,
  severity = 'default',
}: {
  loading?: boolean;
  title: string;
  subtitle?: string;
  severity?: 'default' | 'error';
}) => {
  const theme = useCurrentTheme();
  return (
    <HUYStack className="items-center justify-center gap-1.5 px-4 py-6">
      {loading ? <ActivityIndicator color={theme.muted} /> : null}
      <Text
        className={`text-center text-[15px] font-semibold ${severity === 'error' ? 'text-danger' : 'text-foreground'}`}>
        {title}
      </Text>
      {subtitle ? <Text className="text-center text-[13px] text-muted">{subtitle}</Text> : null}
    </HUYStack>
  );
};

const EpisodeActionsSheet: React.FC<EpisodeActionsSheetProps> = memo(
  ({ open, onOpenChange, episode, context, startAt }) => {
    const { mediaType, provider, type } = context;
    const episodeProgress = useWatchProgressStore((state) =>
      episode?.uniqueId ? state.progresses[episode.uniqueId] : undefined,
    );
    const providerName = useProviderName(mediaType, provider);
    const rememberedServer = useLastServerStore((state) => state.servers[lastServerKey(mediaType, provider)]);
    const download = useDownloadStore((state) => state.download);
    const removeDownloads = useDownloadStore((state) => state.removeDownloads);
    const downloadedUri = useDownloadedFileUri(episode?.uniqueId);
    const { data: mediaInfo } = useMediaInfo();
    const { title: showTitle, image: showImage } = useShownTitle();
    const dub = useProviderSelectionStore((state) => state.dub);
    const { toast } = useToast();
    const theme = useCurrentTheme();

    const [shouldFetchSources, setShouldFetchSources] = useState(false);
    const [selectedServer, setSelectedServer] = useState<IEpisodeServer | null>(null);
    const [actionMode, setActionMode] = useState<'external-player' | 'download'>('external-player');

    // The same servers and sources as the player, fetched once an action needs them
    const target = useMemo(
      () => episodeTarget({ mediaType, provider, episodeId: episode?.id ?? '', mediaId: context.mediaId, dub }),
      [mediaType, provider, episode?.id, context.mediaId, dub],
    );
    const serversQuery = useEpisodeServers(target, shouldFetchSources);
    const servers = serversQuery.data ?? NO_SERVERS;
    const server = selectedServer ?? servers.find(({ name }) => name === rememberedServer) ?? servers[0];
    const sourcesQuery = useEpisodeSources(target, shouldFetchSources ? server : undefined, 'sheet');
    const data = sourcesQuery.data;
    // Reset the menu when the sheet closes. Done while rendering rather than in an effect, so the closed sheet
    // never paints a frame of the old menu state.
    const [wasOpen, setWasOpen] = useState(open);
    if (open !== wasOpen) {
      setWasOpen(open);
      if (!open) {
        setSelectedServer(null);
        setShouldFetchSources(false);
        setActionMode('external-player');
      } else if (startAt === 'download') {
        setActionMode('download');
        setShouldFetchSources(true);
      }
    }

    // Which menu the sheet shows. Sources are fetched once an action is picked; the server list comes first (and
    // covers loading and errors) unless there's a single server or one was chosen.
    const step: 'menu' | 'servers' | 'quality' = !shouldFetchSources
      ? 'menu'
      : selectedServer || servers.length === 1
        ? 'quality'
        : 'servers';
    const showServerSelection = step === 'servers';
    const showQualitySelection = step === 'quality';

    const handleMarkComplete = useCallback(() => {
      if (!episode?.uniqueId) return;
      const watched = useWatchProgressStore.getState().toggleWatched(episode.uniqueId);
      toast.show({ variant: 'success', label: watched ? 'Marked as complete' : 'Marked as incomplete' });
      onOpenChange(false);
    }, [episode, onOpenChange, toast]);

    const handleShowQualityOptions = (mode: 'external-player' | 'download') => {
      setActionMode(mode);
      setShouldFetchSources(true);
    };

    const handleOpenWithQuality = useCallback(
      async (videoUrl: string) => {
        const subtitles = data?.subtitles ?? [];
        const hasSubtitles = subtitles.length > 0;
        const extras: Record<string, any> = {
          title: episode ? episodeTitle(episode) : 'Episode',
          position: episode?.uniqueId ? Math.floor(resumeAt(episode.uniqueId) * 1000) : 0,
          return_result: true,
          filename: episode?.title?.toLowerCase().replace(/\s/g, ' ') || episodeTitle,
        };

        if (hasSubtitles) {
          const subtitleUrls = subtitles.map((sub) => sub.uri);
          const subtitleNames = subtitles.map((sub) => sub.title);

          if (subtitleUrls.length > 0) {
            extras['subs'] = subtitleUrls;
            extras['subs.enable'] = subtitleUrls;
            extras['subs.name'] = subtitleNames;
            extras['subs.filename'] = subtitleUrls;
            extras['subtitle'] = subtitleUrls[0];
            extras['subtitles_location'] = subtitleUrls[0];
          }
        }

        const uniqueId = episode?.uniqueId;

        let result: IntentLauncher.IntentLauncherResult | null = null;
        try {
          if (Platform.OS === 'android') {
            result = await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
              data: videoUrl,
              type: 'video/*',
              flags: 1,
              extra: extras,
            });
          } else if (Platform.OS === 'ios') {
            await Linking.openURL(videoUrl);
          }
        } catch (e) {
          console.error('❌ Error opening external player:', e);
          const message = String((e as Error).message || 'Unknown error');
          toast.show({ variant: 'danger', label: 'Failed to open external player', description: message });
          return;
        }

        // VLC and MX Player report where playback stopped, in ms
        const played = result?.extra as
          | { extra_position?: number; position?: number; extra_duration?: number; duration?: number }
          | undefined;
        const position = played?.extra_position ?? played?.position;
        const duration = played?.extra_duration ?? played?.duration;
        if (position && duration && uniqueId) {
          useWatchProgressStore.getState().savePlayback(uniqueId, position / 1000, duration / 1000);
        }
        onOpenChange(false);
      },
      [onOpenChange, data, episode, toast],
    );

    const openDownload = async () => {
      if (!downloadedUri) return;
      onOpenChange(false);
      const title = episode?.title;
      try {
        await openVideoInOtherApp(downloadedUri, title);
      } catch (e) {
        toast.show({
          variant: 'danger',
          label: "Couldn't open the download",
          description: String((e as Error).message),
        });
      }
    };

    const deleteDownload = () => {
      if (!episode?.uniqueId) return;
      onOpenChange(false);
      showUndoToast(toast, 'Download deleted', removeDownloads([episode.uniqueId]));
    };

    const handleDownloadWithQuality = useCallback(
      async (videoUrl: string) => {
        if (!episode) return;
        const number = episodeNumber(episode) ?? 1;
        const episodeName = episodeTitle(episode, number);
        const description = showTitle ? `${showTitle} - ${episodeName}` : episodeName;
        const season = episodeSeason(episode) ?? (mediaInfo as { season?: number } | undefined)?.season;

        // Probing the stream can take half a minute, so close the sheet and say so instead of sitting on it
        onOpenChange(false);
        toast.show({ label: 'Getting the download ready', description });
        const started = await download({
          episode,
          context,
          showName: showTitle,
          showImage,
          season: season !== undefined ? Number(season) : undefined,
          url: videoUrl,
          source: data,
          server: server?.name,
        });
        if (started?.status === 'failed') {
          toast.show({ variant: 'danger', label: "Couldn't start the download", description: started.error });
        } else if (started?.status === 'downloading') {
          toast.show({ variant: 'success', label: 'Download started', description });
        }
      },
      [episode, data, mediaInfo, showTitle, showImage, context, download, onOpenChange, toast, server?.name],
    );

    // From a chosen server's qualities back to the server list, otherwise back to the main menu
    const handleBackToMainMenu = useCallback(() => {
      if (!selectedServer) setShouldFetchSources(false);
      setSelectedServer(null);
    }, [selectedServer]);

    const progress = episodeProgress ?? null;
    const isCompleted = progress?.isCompleted ?? false;

    const videoSources = data?.sources ?? [];

    // The episode's title stays; the label above it says which step this is
    const headerTitle =
      showQualitySelection && server
        ? serverDisplayName(server.name, server.label)
        : episode?.title || (episode ? `Episode ${episodeNumber(episode) ?? ''}` : '');

    const snapPoints = useMemo(
      () => (showQualitySelection || showServerSelection ? ['70%'] : ['40%']),
      [showQualitySelection, showServerSelection],
    );

    const shouldShowBack = showQualitySelection || showServerSelection;
    // Which step the header is on, beside the episode
    const stepLabel = showServerSelection
      ? actionMode === 'download'
        ? 'Download from'
        : 'Play from'
      : showQualitySelection
        ? 'Quality'
        : undefined;

    return (
      <BottomSheet open={open} onOpenChange={onOpenChange} snapPoints={snapPoints}>
        {episode ? (
          <HUYStack className="gap-3 px-4 pb-2">
            {/* Explicit width and shrink: iOS sheets measure the title at its full length otherwise, pushing Close out */}
            <HUXStack className="items-center gap-3 pb-1" style={{ width: '100%' }}>
              <HUYStack className="gap-0.5" style={{ flex: 1, flexShrink: 1, minWidth: 0 }}>
                <Text className="text-[11px] font-semibold uppercase tracking-wider text-accent" numberOfLines={1}>
                  {[episodeLabel(episodeNumber(episode)), stepLabel].filter(Boolean).join(' · ')}
                </Text>
                <Text className="text-[17px] font-semibold text-foreground" numberOfLines={1}>
                  {headerTitle}
                </Text>
              </HUYStack>
              <RippleButton
                testID={shouldShowBack ? 'episode-actions-back' : 'episode-actions-close'}
                accessibilityLabel={shouldShowBack ? 'Back' : 'Close'}
                className="size-10 items-center justify-center rounded-full bg-surface p-0"
                onPress={() => (shouldShowBack ? handleBackToMainMenu() : onOpenChange(false))}>
                <IoniconsIcon name={shouldShowBack ? 'chevron-back' : 'close'} size={20} color={theme.muted} />
              </RippleButton>
            </HUXStack>

            {!showQualitySelection && !showServerSelection && (
              <SheetGroup>
                <StyledSheetButton
                  testID="episode-action-toggle-watched"
                  focusOnOpen
                  divided
                  onPress={handleMarkComplete}
                  icon={isCompleted ? 'close-circle-outline' : 'checkmark-circle-outline'}
                  label={isCompleted ? 'Mark as unwatched' : 'Mark as watched'}
                />
                <StyledSheetButton
                  testID="episode-action-external-player"
                  divided
                  chevron={!downloadedUri}
                  onPress={downloadedUri ? openDownload : () => handleShowQualityOptions('external-player')}
                  icon="open-outline"
                  label={downloadedUri ? 'Open the download in another app' : 'Open in another player'}
                />
                <StyledSheetButton
                  testID="episode-action-download"
                  divided
                  chevron={!downloadedUri}
                  destructive={!!downloadedUri}
                  onPress={downloadedUri ? deleteDownload : () => handleShowQualityOptions('download')}
                  icon={downloadedUri ? 'trash-outline' : 'download-outline'}
                  label={downloadedUri ? 'Delete download' : 'Download'}
                />
                <StyledSheetButton
                  testID="episode-action-share"
                  onPress={() => {
                    onOpenChange(false);
                    shareMedia({
                      mediaType,
                      id: context.id,
                      type,
                      title: showTitle,
                      episode: episodeNumber(episode),
                      season: episodeSeason(episode),
                    });
                  }}
                  icon="share-outline"
                  label="Share episode"
                />
              </SheetGroup>
            )}

            {showServerSelection && (
              <SheetList>
                <SheetGroup>
                  {!episode.id ? (
                    <ListState
                      title={notOnProvider(providerName).title}
                      subtitle={notOnProvider(providerName).detail}
                      severity="error"
                    />
                  ) : serversQuery.isLoading ? (
                    <ListState loading title="Finding servers…" />
                  ) : serversQuery.error ? (
                    <ListState title="Couldn't load the servers" subtitle="Go back and try again." severity="error" />
                  ) : servers.length === 0 ? (
                    <ListState title="No servers for this episode" subtitle="Try another extension." severity="error" />
                  ) : (
                    servers.map((option, index) => (
                      <StyledSheetButton
                        testID="episode-action-server"
                        key={option.name}
                        focusOnOpen={index === 0}
                        divided={index < servers.length - 1}
                        chevron
                        onPress={() => setSelectedServer(option)}
                        icon="server-outline"
                        label={serverDisplayName(option.name, option.label)}
                        detail={option.name === rememberedServer ? 'Played last' : undefined}
                      />
                    ))
                  )}
                </SheetGroup>
              </SheetList>
            )}

            {showQualitySelection && (
              <SheetList>
                <SheetGroup>
                  {sourcesQuery.isLoading || !server ? (
                    <ListState loading title="Getting the qualities…" />
                  ) : sourcesQuery.error ? (
                    <ListState
                      title="This server didn't answer"
                      subtitle="Go back and pick another one."
                      severity="error"
                    />
                  ) : videoSources.length === 0 ? (
                    <ListState
                      title="Nothing to play on this server"
                      subtitle="Go back and pick another one."
                      severity="error"
                    />
                  ) : (
                    videoSources.map((source, index) => {
                      const quality = source.quality || `Source ${index + 1}`;
                      const url = source.url;

                      return (
                        <StyledSheetButton
                          testID="episode-action-quality"
                          key={`${index}-${url}`}
                          focusOnOpen={index === 0}
                          divided={index < videoSources.length - 1}
                          onPress={() =>
                            actionMode === 'download' ? handleDownloadWithQuality(url) : handleOpenWithQuality(url)
                          }
                          icon={actionMode === 'download' ? 'download-outline' : 'play-outline'}
                          label={quality}
                          detail={source.server}
                        />
                      );
                    })
                  )}
                </SheetGroup>
              </SheetList>
            )}
          </HUYStack>
        ) : null}
      </BottomSheet>
    );
  },
);

EpisodeActionsSheet.displayName = 'EpisodeActionsSheet';

export default EpisodeActionsSheet;
