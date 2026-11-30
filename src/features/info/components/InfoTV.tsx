import React, { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MediaStatus } from 'react-native-consumet';
import { useMediaInfo, useShownTitle } from '@/api/infoQueries';
import { Progress } from '@/components/native/progress/Progress';
import { CardRow } from '@/components/tv/TVRow';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Button } from '@/components/ui/Button';
import { IoniconsIcon } from '@/components/ui/Icons';
import { Image } from '@/components/ui/Image';
import { LinearGradient } from '@/components/ui/LinearGradient';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { MediaType } from '@/constants/types';
import { continueLabel, useContinueTarget, useMinutesLeft } from '@/features/info/hooks/useContinueTarget';
import { useInfoActions } from '@/features/info/hooks/useInfoActions';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useEpisodeList } from '@/hooks/useEpisodeList';
import { openBrowser } from '@/lib/share';
import { useProviderName } from '@/stores/useProviderStore';
import { useWatchProgressStore } from '@/stores/useWatchProgressStore';
import { describeError } from '@/utils/errors';
import { descriptionText } from '@/utils/format';
import { episodeImage, episodeNumber, type EpisodeItem } from '@/utils/episodes';
import { formatLabel, isMovieType, mediaTypeLabel, nextAiringTime } from '@/utils/media';
import { episodeWatchHref, useInfoParams } from '@/utils/routes';
import { InfoRecommendations } from './InfoHeader';
import { TVEpisodes } from './TVEpisodes';

const STATUS_LABELS: Partial<Record<string, string>> = {
  [MediaStatus.ONGOING]: 'Releasing',
  [MediaStatus.COMPLETED]: 'Finished',
  [MediaStatus.NOT_YET_AIRED]: 'Not yet released',
};
const airingDay = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const UP_NEXT_COUNT = 10;
const CARD_WIDTH = 176;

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
  const { episodes, context, movieSeasons, error, refetch } = useEpisodeList();
  const providerName = useProviderName(mediaType, context.provider);
  // Nothing to play because the provider failed: Retry takes Continue's place, and the focus
  const failure = error && !episodes.length ? describeError(error, { what: 'episodes', source: providerName }) : null;
  const { target } = useContinueTarget({ episodes, movieSeasons });
  const minutesLeft = useMinutesLeft(target?.episode.uniqueId as string | undefined);
  const { favorite } = useInfoActions();
  const [episodesOpen, setEpisodesOpen] = useState(false);
  // Back from the episodes puts the focus back on the button that opened them, as TV apps do
  const [backFromEpisodes, setBackFromEpisodes] = useState(false);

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

  if (episodesOpen) {
    return (
      <TVEpisodes
        onClose={() => {
          setEpisodesOpen(false);
          setBackFromEpisodes(true);
        }}
      />
    );
  }

  return (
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
              {`${failure.title}. ${failure.message}`}
            </Text>
          )}
          <HUXStack className="mt-3 items-center gap-3">
            {failure ? (
              <Button
                key="retry"
                testID="info-retry"
                hasTVPreferredFocus
                className="h-12 gap-3 rounded-xl px-5"
                onPress={() => refetch()}>
                <IoniconsIcon name="refresh" size={18} color={theme.accentForeground} />
                <Button.Label className="text-base font-bold">Try again</Button.Label>
              </Button>
            ) : (
              <Button
                // Mounted again once there's something to play, so it asks for the first focus then: a disabled button
                // can't take it, and enabling it and asking in one update can come in the wrong order
                key={playEpisode ? 'ready' : 'loading'}
                testID="info-continue"
                hasTVPreferredFocus={!!playEpisode && !backFromEpisodes}
                isDisabled={!playEpisode}
                className="h-12 justify-start gap-3 rounded-xl px-5"
                onPress={play}>
                <IoniconsIcon name="play" size={18} color={theme.accentForeground} />
                <HUYStack>
                  <Button.Label className="text-base font-bold">
                    {isMovie
                      ? minutesLeft
                        ? 'Resume'
                        : 'Play'
                      : target
                        ? `Continue ${continueLabel(target, hasSeasons)}`
                        : 'Start watching'}
                  </Button.Label>
                  {!!minutesLeft && <Text className="text-xs text-accent-foreground/80">{minutesLeft} min left</Text>}
                </HUYStack>
              </Button>
            )}
            {!isMovie && episodes.length > 0 && (
              <Button
                testID="info-episodes"
                hasTVPreferredFocus={backFromEpisodes}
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
  );
};
