import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MediaStatus } from 'react-native-consumet/core';
import { useMediaInfo, useShownTitle } from '@/api/infoQueries';
import { Progress } from '@/components/native/progress/Progress';
import { CardRow } from '@/components/tv/TVRow';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Button } from '@/components/ui/Button';
import { ChoiceDialog, type ChoiceOption } from '@/components/ui/ChoiceDialog';
import { IoniconsIcon } from '@/components/ui/Icons';
import { Image } from '@/components/ui/Image';
import { LinearGradient } from '@/components/ui/LinearGradient';
import { cn } from '@/components/ui/heroui';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { MediaType } from '@/constants/types';
import { continueLabel, useContinueTarget, useMinutesLeft } from '@/features/info/hooks/useContinueTarget';
import { useInfoActions } from '@/features/info/hooks/useInfoActions';
import { type ExtensionStatus, useExtensionStatuses } from '@/features/info/hooks/useExtensionStatus';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useEpisodeList } from '@/hooks/useEpisodeList';
import { openBrowser } from '@/lib/share';
import { useProviderName, useProviders, useProviderStore } from '@/stores/useProviderStore';
import { useWatchProgressStore } from '@/stores/useWatchProgressStore';
import { describeError } from '@/utils/errors';
import { descriptionText } from '@/utils/format';
import { episodeImage, episodeNumber, type EpisodeItem } from '@/utils/episodes';
import { comingLabel, formatLabel, isMovieType, mediaTypeLabel, nextAiringTime } from '@/utils/media';
import { episodeWatchHref, useInfoParams } from '@/utils/routes';
import { requestTVFocus } from '@/utils/tv';
import { InfoRecommendations } from './InfoHeader';
import { EpisodesTV } from './EpisodesTV';

const STATUS_LABELS: Partial<Record<string, string>> = {
  [MediaStatus.ONGOING]: 'Releasing',
  [MediaStatus.COMPLETED]: 'Finished',
  [MediaStatus.NOT_YET_AIRED]: 'Not yet released',
};
const airingDay = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const UP_NEXT_COUNT = 10;
const CARD_WIDTH = 176;

type ButtonView = React.ComponentRef<typeof Button>;

/** An episode in the "Up next" row: its still with progress, then its number and title */
const UpNextCard = ({ episode, onPress }: { episode: EpisodeItem; onPress: () => void }) => {
  const id = episode.uniqueId as string | undefined;
  const progress = useWatchProgressStore((state) => (id ? Math.round(state.progresses[id]?.progress ?? 0) : 0));
  return (
    <View style={{ width: CARD_WIDTH }} className="gap-1.5">
      <TVFocusWrapper testID="info-up-next" focusBorderRadius={10} onPress={onPress}>
        <View className="overflow-hidden rounded-[10px] bg-surface" style={{ width: '100%', aspectRatio: 16 / 9 }}>
          <Image source={episodeImage(episode)} style={{ width: '100%', height: '100%' }} />
          {progress > 0 && progress < 100 && (
            <Progress className="absolute inset-x-0 bottom-0" value={progress} overImage />
          )}
        </View>
      </TVFocusWrapper>
      <Text className="text-[13px] font-semibold text-foreground" numberOfLines={2}>
        <Text className="text-muted">{`${episodeNumber(episode) ?? ''} · `}</Text>
        {episode.title || `Episode ${episodeNumber(episode) ?? ''}`}
      </Text>
    </View>
  );
};

// The source button's dot, as the extension picker colours its status
const STATUS_DOT: Record<ExtensionStatus['tone'], string> = {
  found: 'bg-success',
  failed: 'bg-danger',
  unknown: 'bg-muted',
};

/**
 * The info page on TV: the title and its details over the artwork, Continue first with the episodes, trailer and
 * favorite beside it, then the next episodes as a row. Episodes opens the two-pane episode view.
 */
export const InfoTV = () => {
  const router = useRouter();
  const theme = useCurrentTheme();
  const { mediaType, type } = useInfoParams();
  const isMovie = isMovieType(type);
  const { data } = useMediaInfo();
  const { title } = useShownTitle();
  const { episodes, context, movieSeasons, error, refetch, notOut } = useEpisodeList();
  const providerName = useProviderName(mediaType, context.provider);
  // Nothing to play because the provider failed: Continue becomes Try again
  const failure = error && !episodes.length ? describeError(error, { what: 'episodes', source: providerName }) : null;
  const { target } = useContinueTarget({ episodes, movieSeasons });
  const minutesLeft = useMinutesLeft(target?.episode.uniqueId as string | undefined);
  const { favorite } = useInfoActions();
  const [episodesOpen, setEpisodesOpen] = useState(false);
  // Back from the episodes puts the focus back on the button that opened them, as TV apps do
  const [backFromEpisodes, setBackFromEpisodes] = useState(false);
  const providers = useProviders()[mediaType];
  const setProvider = useProviderStore((state) => state.setProvider);
  const statuses = useExtensionStatuses(
    context,
    providers.map(({ value }) => value),
  );
  const sources: ChoiceOption<string>[] = providers.map(({ name, value }) => ({
    label: name,
    value,
    description: statuses[value].text,
    tone: statuses[value].tone === 'found' ? 'success' : statuses[value].tone === 'failed' ? 'danger' : undefined,
  }));
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const primaryRef = useRef<unknown>(null);
  const sourceRef = useRef<ButtonView>(null);
  // A source picked after a failure: Source moves back to its place as the new one loads, so Continue takes the focus
  const sourcePicked = useRef(false);
  const primaryMounted = useCallback(
    (view: unknown) => {
      primaryRef.current = view;
      if (!backFromEpisodes) requestTVFocus(view);
    },
    [backFromEpisodes],
  );
  const openSources = () => {
    sourcePicked.current = false;
    setSourcesOpen(true);
  };
  const closeSources = () => {
    setSourcesOpen(false);
    requestTVFocus(sourcePicked.current && failure ? primaryRef.current : sourceRef.current);
  };

  const info = data as (typeof data & { studios?: string[]; season?: string; totalEpisodes?: number }) | undefined;
  const description = useMemo(() => descriptionText(info?.description), [info?.description]);
  const status = info?.status ? STATUS_LABELS[info.status] : undefined;
  const year = info?.releaseDate ? String(info.releaseDate).slice(0, 4) : undefined;
  const season = info?.season ? `${info.season[0]}${info.season.slice(1).toLowerCase()} ${year ?? ''}` : year;
  const meta = [formatLabel(info?.type), season, info?.studios?.[0], info?.duration && `${info.duration} min`]
    .filter(Boolean)
    .join(' · ');
  const score = info?.rating ? (info.rating > 10 ? info.rating / 10 : info.rating).toFixed(1) : undefined;
  const total = info?.totalEpisodes ?? episodes.length;
  const next = nextAiringTime(info);
  const nextNumber = (info?.nextAiringEpisode as { episode?: number } | undefined)?.episode;
  const stats = [
    score && `★ ${score}`,
    !isMovie && total > 0 && `${total.toLocaleString()} episodes`,
    next && `${nextNumber ? `Ep ${nextNumber} airs` : 'Next'} ${airingDay.format(next)}`,
  ].filter(Boolean) as string[];

  const playEpisode = target?.episode ?? episodes[0];
  const play = () => playEpisode && router.push(episodeWatchHref(playEpisode, context));
  const hasSeasons = !!movieSeasons && movieSeasons.length > 1;
  const upNext = useMemo(() => {
    const from = target && target.season === 0 ? target.index : target ? -1 : 0;
    return from >= 0 ? episodes.slice(from, from + UP_NEXT_COUNT) : episodes.slice(0, UP_NEXT_COUNT);
  }, [episodes, target]);
  const trailerId = data?.trailer?.id;

  // Another source can help unless the TV is offline
  const canSwitch = providers.length > 1 && failure?.kind !== 'offline';
  // Right after Try again when the episodes failed, so it's one press away; beside the favorite otherwise
  const sourceButton = providers.length > 1 && (
    <Button
      testID="info-source"
      ref={sourceRef}
      variant="secondary"
      className="h-12 gap-2 rounded-xl bg-surface px-4"
      accessibilityLabel={`Extension, ${providerName}`}
      onPress={openSources}>
      <View className={cn('size-2 rounded-full', STATUS_DOT[statuses[context.provider]?.tone ?? 'unknown'])} />
      <Button.Label className="text-foreground">{providerName}</Button.Label>
    </Button>
  );

  if (episodesOpen) {
    return (
      <EpisodesTV
        onClose={() => {
          setEpisodesOpen(false);
          setBackFromEpisodes(true);
        }}
      />
    );
  }

  return (
    <>
      <ScrollView testID="info-tv" showsVerticalScrollIndicator={false} contentContainerClassName="pb-12">
        <View style={{ minHeight: 440 }} className="justify-end">
          <View className="absolute bottom-0 right-0 top-0 w-[70%]">
            <Image source={{ uri: data?.cover }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
            <LinearGradient
              colors={[theme.screenBackground, 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 0.6, y: 0 }}
              style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
            />
            <LinearGradient
              colors={['transparent', theme.screenBackground]}
              start={{ x: 0, y: 0.4 }}
              end={{ x: 0, y: 1 }}
              style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
            />
          </View>
          <HUYStack className="gap-2.5 px-14 pb-4 pt-16" style={{ maxWidth: '66%' }}>
            <Text className="text-[13px] font-bold uppercase tracking-widest text-warning">
              {[mediaTypeLabel(mediaType), status].filter(Boolean).join(' · ')}
            </Text>
            <Text className="text-[44px] font-extrabold leading-[48px] text-foreground" numberOfLines={2}>
              {title}
            </Text>
            {!!meta && <Text className="text-base text-muted">{meta}</Text>}
            {stats.length > 0 && <Text className="text-base text-foreground">{stats.join('   |   ')}</Text>}
            {!!description && (
              <Text className="text-base leading-6 text-muted" numberOfLines={3}>
                {description}
              </Text>
            )}
            {failure && (
              <Text testID="info-episodes-error" className="text-base text-danger" numberOfLines={2}>
                {canSwitch
                  ? `${failure.title}. Pick another extension with the ${providerName} button.`
                  : `${failure.title}. ${failure.message}`}
              </Text>
            )}
            <HUXStack className="mt-3 items-center gap-3">
              {/* One button throughout, loading, playing or retrying, so the focus it takes as the page opens stays on
                it: a button mounted later takes the focus from whatever had it, and can leave that one's ring drawn */}
              <Button
                testID={failure ? 'info-retry' : 'info-continue'}
                ref={primaryMounted}
                accessibilityState={{ disabled: !failure && !playEpisode }}
                className="h-12 justify-start gap-3 rounded-xl px-5"
                onPress={failure ? () => refetch() : play}>
                {failure ? (
                  <IoniconsIcon name="refresh" size={18} color={theme.accentForeground} />
                ) : notOut ? (
                  <IoniconsIcon name="calendar-outline" size={18} color={theme.accentForeground} />
                ) : playEpisode ? (
                  <IoniconsIcon name="play" size={18} color={theme.accentForeground} />
                ) : (
                  <ActivityIndicator size="small" color={theme.accentForeground} />
                )}
                <HUYStack>
                  <Button.Label className="text-base font-bold">
                    {failure
                      ? 'Try again'
                      : notOut
                        ? comingLabel(info)
                        : isMovie
                          ? minutesLeft
                            ? 'Resume'
                            : 'Play'
                          : target
                            ? `Continue ${continueLabel(target, hasSeasons)}`
                            : 'Start watching'}
                  </Button.Label>
                  {!failure && !!minutesLeft && (
                    <Text className="text-xs text-accent-foreground/80">{minutesLeft} min left</Text>
                  )}
                </HUYStack>
              </Button>
              {failure && sourceButton}
              {!isMovie && episodes.length > 0 && (
                <Button
                  testID="info-episodes"
                  ref={backFromEpisodes ? requestTVFocus : undefined}
                  variant="secondary"
                  className="h-12 gap-2 rounded-xl bg-surface px-4"
                  onPress={() => setEpisodesOpen(true)}>
                  <IoniconsIcon name="list" size={18} color={theme.foreground} />
                  <Button.Label className="text-foreground">Episodes</Button.Label>
                </Button>
              )}
              {!!trailerId && (
                <Button
                  testID="info-trailer"
                  variant="secondary"
                  className="h-12 gap-2 rounded-xl bg-surface px-4"
                  onPress={() => openBrowser(`https://www.youtube.com/watch?v=${trailerId}`)}>
                  <IoniconsIcon name="logo-youtube" size={18} color={theme.foreground} />
                  <Button.Label className="text-foreground">Trailer</Button.Label>
                </Button>
              )}
              {!failure && sourceButton}
              <Button
                testID="info-favorite"
                isIconOnly
                variant="secondary"
                className="size-12 rounded-xl bg-surface"
                accessibilityLabel={favorite.label}
                onPress={favorite.onPress}>
                <IoniconsIcon
                  name={favorite.active ? 'heart' : 'heart-outline'}
                  size={20}
                  color={favorite.active ? theme.accent : theme.foreground}
                />
              </Button>
            </HUXStack>
          </HUYStack>
        </View>

        {!isMovie && upNext.length > 0 && (
          <CardRow<EpisodeItem>
            testID="info-up-next-row"
            title="Up next"
            cardHeight={(CARD_WIDTH * 9) / 16 + 40}
            items={upNext}
            keyExtractor={(episode) => episode.id ?? String(episodeNumber(episode))}
            renderItem={(episode) => (
              <UpNextCard episode={episode} onPress={() => router.push(episodeWatchHref(episode, context))} />
            )}
          />
        )}
        {mediaType !== MediaType.MANGA && (
          <View className="pt-4">
            <InfoRecommendations />
          </View>
        )}
      </ScrollView>
      <ChoiceDialog
        open={sourcesOpen}
        onOpenChange={(open) => !open && closeSources()}
        title="Extension"
        options={sources}
        value={context.provider}
        onChange={(value) => {
          sourcePicked.current = true;
          setProvider(mediaType, value);
        }}
      />
    </>
  );
};
