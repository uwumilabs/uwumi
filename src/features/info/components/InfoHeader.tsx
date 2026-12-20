import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useRouter } from 'expo-router';
import { MediaStatus } from 'react-native-consumet/core';
import { useMediaInfo, useShownTitle } from '@/api/infoQueries';
import { MediaCarousel } from '@/components/media/MediaCarousel';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Button } from '@/components/ui/Button';
import { IoniconsIcon } from '@/components/ui/Icons';
import { AnimatedImage, Image } from '@/components/ui/Image';
import { ImagePreview } from '@/components/ui/ImagePreview';
import { Progress } from '@/components/native/progress/Progress';
import Animated from 'react-native-reanimated';
import { LinearGradient } from '@/components/ui/LinearGradient';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { MediaType } from '@/constants/types';
import {
  continueLabel,
  useContinueTarget,
  useMinutesLeft,
  useWatchedCount,
} from '@/features/info/hooks/useContinueTarget';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useEpisodeList } from '@/hooks/useEpisodeList';
import { openBrowser } from '@/lib/share';
import { useExtensionStore } from '@/stores/useExtensionStore';
import { useActiveProvider } from '@/stores/useProviderStore';
import { descriptionText, hexToRGB } from '@/utils/format';
import { comingLabel, countryName, formatLabel, isMovieType, nextAiringTime, type MediaItem } from '@/utils/media';
import { INFO_TITLE_SIZE, posterFlight, titleToCard } from '@/utils/motion';
import { episodeWatchHref, sharedTransitionTags, useInfoParams } from '@/utils/routes';
import { isTV } from '@/utils/tv';
import type { EpisodeItem } from '@/utils/episodes';

/** The artwork at the top, which the details overlap */
const INFO_HERO_HEIGHT = 300;
const POSTER_WIDTH = 104;
const POSTER_HEIGHT = 148;

const STATUS_LABELS: Partial<Record<string, string>> = {
  [MediaStatus.ONGOING]: 'Releasing',
  [MediaStatus.COMPLETED]: 'Finished',
  [MediaStatus.NOT_YET_AIRED]: 'Not yet released',
  [MediaStatus.HIATUS]: 'On hiatus',
  [MediaStatus.CANCELLED]: 'Cancelled',
};
/** "2 h 28 min", or "48 min" */
const runtimeLabel = (minutes: number) =>
  minutes >= 60 ? `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}` : `${minutes} min`;
const airingDay = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

/** The "More like this" row, at the end of the About tab */
export const InfoRecommendations = () => {
  const { data } = useMediaInfo();
  const { mediaType } = useInfoParams();
  const recommendations = data?.recommendations as MediaItem[] | undefined;
  if (!recommendations?.length) return null;
  return <MediaCarousel title="More like this" items={recommendations} mediaType={mediaType} />;
};

const Stat = ({ value, label, divided }: { value: string; label: string; divided?: boolean }) => (
  <HUYStack className={`flex-1 items-center gap-0.5 ${divided ? 'border-x border-border/60' : ''}`}>
    <Text
      className="text-[17px] font-semibold text-foreground"
      style={{ fontVariant: ['tabular-nums'] }}
      numberOfLines={1}>
      {value}
    </Text>
    <Text className="text-xs text-subtle" numberOfLines={1}>
      {label}
    </Text>
  </HUYStack>
);

const Action = ({
  icon,
  label,
  testID,
  onPress,
}: {
  icon: React.ComponentProps<typeof IoniconsIcon>['name'];
  label: string;
  testID: string;
  onPress: () => void;
}) => {
  const theme = useCurrentTheme();
  return (
    <TVFocusWrapper
      testID={testID}
      onPress={onPress}
      focusScale={1}
      focusBorderRadius={12}
      accessibilityRole="button"
      className="h-[58px] flex-1 items-center justify-center gap-[5px] rounded-xl">
      <IoniconsIcon name={icon} size={22} color={theme.muted} />
      <Text className="text-xs font-medium text-muted">{label}</Text>
    </TVFocusWrapper>
  );
};

interface InfoHeaderProps {
  /** The download button: the next episode's download (or the film's). Left out for manga, which has no episodes */
  onDownload?: (episode: EpisodeItem) => void;
  /** TV: the play button takes the first focus, once the list it heads is drawn */
  focusPlay?: boolean;
  /** Under the actions, before the story: where a film plays from */
  afterActions?: React.ReactNode;
  /** In place of the episodes' Continue: a manga's Continue chapter */
  play?: React.ReactNode;
  /** After the story: a manga's anime adaptation */
  afterStory?: React.ReactNode;
}

/** The info page's top: artwork, poster and title, the numbers, Continue, the actions, the story and the genres */
export const InfoHeader = ({ onDownload, focusPlay, afterActions, play, afterStory }: InfoHeaderProps) => {
  const router = useRouter();
  const { data } = useMediaInfo();
  const { mediaType, id, sharedTag, type } = useInfoParams();
  const { title: shownTitle, image: poster } = useShownTitle();
  const tags = sharedTransitionTags(mediaType, id, sharedTag);
  const headerHeight = useHeaderHeight();
  const theme = useCurrentTheme();
  const currentProvider = useActiveProvider(mediaType);
  const { episodes, context, movieSeasons, notOut } = useEpisodeList();
  const { target } = useContinueTarget({ episodes, movieSeasons });
  const watched = useWatchedCount(episodes);
  const minutesLeft = useMinutesLeft(target?.episode.uniqueId as string | undefined);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);

  const isMovie = isMovieType(type);
  const description = useMemo(() => descriptionText(data?.description), [data?.description]);
  const info = data as
    | (typeof data & {
        studios?: string[];
        countryOfOrigin?: string;
        season?: string;
        startDate?: { year?: number | null; month?: number | null; day?: number | null };
      })
    | undefined;
  // A released film's status says nothing a viewer needs
  const status = info?.status && (!isMovie || notOut) ? STATUS_LABELS[info.status] : undefined;
  const year = data?.releaseDate ? String(data.releaseDate).slice(0, 4) : undefined;
  const season = info?.season ? `${info.season[0]}${info.season.slice(1).toLowerCase()} ${year ?? ''}`.trim() : year;
  // A film reads as TMDB's own page does: "2010 · 2 h 28 min · Action, Science Fiction, Crime"
  const isManga = mediaType === MediaType.MANGA;
  const score = data?.rating ? (data.rating > 10 ? data.rating / 10 : data.rating).toFixed(1) : undefined;
  const details =
    // A manga's score sits in its details line ("Manga · Japan · 1997 · 9.1 on AniList"), with no numbers card
    (
      isManga
        ? [formatLabel(data?.type), countryName(info?.countryOfOrigin), year, score && `${score} on AniList`]
        : isMovie
          ? [
              year,
              data?.duration ? runtimeLabel(Number(data.duration)) : undefined,
              data?.genres?.slice(0, 3).join(', '),
            ]
          : [
              formatLabel(data?.type),
              season,
              data?.duration ? `${data.duration} min` : undefined,
              countryName(info?.countryOfOrigin),
            ]
    )
      .filter(Boolean)
      .join(' · ');

  const total = (data as { totalEpisodes?: number } | undefined)?.totalEpisodes ?? episodes.length;
  const nextAiring = nextAiringTime(data);
  const nextEpisode = (data?.nextAiringEpisode as { episode?: number } | undefined)?.episode;
  const lastStat = nextAiring
    ? { value: airingDay.format(nextAiring), label: nextEpisode ? `Ep ${nextEpisode} airs` : 'Next episode' }
    : year
      ? { value: year, label: status ?? 'Released' }
      : undefined;

  // Continue where it was left, else the first episode
  const playEpisode = target?.episode ?? episodes[0];
  // Nothing to play before it comes out, so the button says when it does
  const playLabel = notOut
    ? comingLabel(info)
    : isMovie
      ? minutesLeft
        ? 'Resume'
        : 'Play'
      : target
        ? `Continue ${continueLabel(target, !!movieSeasons)}`
        : episodes.length
          ? 'Start watching'
          : 'Play';

  const siteUrl = useExtensionStore((state) => state.getExtensionInfo(currentProvider)?.baseUrl);
  const webviewUrl = episodes[0]?.url || siteUrl;
  const trailerId = data?.trailer?.id;

  return (
    <View testID="info-header">
      {!!poster && (
        <ImagePreview uri={poster} title={shownTitle} visible={previewOpen} onClose={() => setPreviewOpen(false)} />
      )}
      <View style={{ height: INFO_HERO_HEIGHT }} focusable={isTV ? false : undefined}>
        <Image source={{ uri: data?.cover }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
        <LinearGradient
          style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
          colors={['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)', hexToRGB(theme.screenBackground, 0.6), theme.screenBackground]}
          locations={[0, 0.32, 0.66, 1]}
        />
        {/* The poster and title sit on the artwork's lower edge, below the header */}
        <HUXStack className="absolute inset-x-4 items-end gap-4" style={{ bottom: -16, top: headerHeight }}>
          <Pressable
            testID="info-cover"
            onPress={() => setPreviewOpen(true)}
            disabled={!poster || isTV}
            accessibilityRole="imagebutton"
            accessibilityLabel="View cover">
            <AnimatedImage
              sharedTransitionTag={tags.poster}
              sharedTransitionStyle={posterFlight}
              allowDownscaling={false}
              source={{ uri: poster }}
              style={{ width: POSTER_WIDTH, height: POSTER_HEIGHT, borderRadius: 10 }}
            />
          </Pressable>
          <HUYStack className="min-w-0 flex-1 gap-1 pb-0.5">
            {!!status && (
              <Text className="text-[11px] font-semibold uppercase tracking-wider text-warning">{status}</Text>
            )}
            <Animated.View sharedTransitionTag={tags.title} sharedTransitionStyle={titleToCard}>
              <Text
                className="font-bold leading-[31px] text-foreground"
                style={{ fontSize: INFO_TITLE_SIZE }}
                numberOfLines={3}>
                {shownTitle}
              </Text>
            </Animated.View>
            {!!info?.studios?.[0] && <Text className="text-sm text-muted">{info.studios[0]}</Text>}
            {!!details && <Text className="text-[13px] text-subtle">{details}</Text>}
          </HUYStack>
        </HUXStack>
      </View>

      <HUYStack className="gap-4 px-4 pt-[34px]">
        {isMovie && score && (
          <HUXStack className="-mt-2 items-center gap-1.5">
            <IoniconsIcon name="star" size={14} color={theme.warning} />
            <Text className="text-sm font-bold text-foreground">{score}</Text>
            <Text className="text-sm text-muted">on TMDB</Text>
          </HUXStack>
        )}
        {!isMovie && !isManga && (score || total > 0 || lastStat) && (
          <HUXStack className="h-14 items-center rounded-[14px] bg-surface-tertiary">
            {score && <Stat value={score} label={mediaType === MediaType.MOVIE ? 'TMDB score' : 'AniList score'} />}
            {total > 0 && !isMovie && <Stat value={total.toLocaleString()} label="episodes" divided={!!score} />}
            {lastStat && <Stat value={lastStat.value} label={lastStat.label} />}
          </HUXStack>
        )}

        {play}
        {!!onDownload && (
          <HUYStack className="gap-2.5">
            <Button
              testID="info-continue"
              hasTVPreferredFocus={isTV && focusPlay}
              isDisabled={!playEpisode}
              className="h-[52px] justify-start gap-2.5 rounded-[14px] px-[18px]"
              onPress={() => playEpisode && router.push(episodeWatchHref(playEpisode, context))}>
              <IoniconsIcon name={notOut ? 'calendar-outline' : 'play'} size={18} color={theme.accentForeground} />
              <Button.Label className="text-base font-bold">{playLabel}</Button.Label>
              {!!minutesLeft && (
                <Text className="ml-auto text-[13px] font-semibold text-accent-foreground/80">
                  {minutesLeft} min left
                </Text>
              )}
            </Button>
            {watched > 0 && !isMovie && (
              <HUXStack className="items-center gap-2.5">
                <Progress className="flex-1" value={(watched / Math.max(episodes.length, 1)) * 100} />
                <Text className="text-xs text-subtle" style={{ fontVariant: ['tabular-nums'] }}>
                  {watched.toLocaleString()} of {episodes.length.toLocaleString()} watched
                </Text>
              </HUXStack>
            )}
          </HUYStack>
        )}

        <HUXStack className="gap-1">
          {!!onDownload && !notOut && (
            <Action
              testID="info-download"
              icon="download-outline"
              label="Download"
              onPress={() => playEpisode && onDownload(playEpisode)}
            />
          )}
          {!!trailerId && (
            <Action
              testID="info-trailer"
              icon="logo-youtube"
              label="Trailer"
              onPress={() => openBrowser(`https://www.youtube.com/watch?v=${trailerId}`)}
            />
          )}
          {!!webviewUrl && (
            <Action
              testID="info-webview"
              icon="globe-outline"
              label="WebView"
              onPress={() => openBrowser(webviewUrl)}
            />
          )}
        </HUXStack>

        {afterActions}

        {!!description && (
          <HUYStack className="gap-1.5">
            <Text
              testID="info-description"
              className="text-[15px] leading-[21px] text-muted"
              numberOfLines={storyOpen ? undefined : 3}>
              {description}
            </Text>
            <Pressable
              testID="info-description-more"
              className="self-start py-1"
              onPress={() => setStoryOpen(!storyOpen)}>
              <Text className="text-sm font-semibold text-accent">{storyOpen ? 'Less' : 'More'}</Text>
            </Pressable>
          </HUYStack>
        )}

        {afterStory}
      </HUYStack>

      {/* A film's genres are in its details line */}
      {!isMovie && !!data?.genres?.length && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          // Only as tall as the chips: a horizontal ScrollView otherwise takes a share of the list header's height
          style={{ flexGrow: 0 }}
          className="mt-3"
          contentContainerClassName="gap-2 px-4 pb-4">
          {data.genres.map((genre) => (
            // Labels only: nothing for the D-pad to stop on
            <View key={genre} className="h-[30px] justify-center rounded-lg bg-surface px-3">
              <Text className="text-[13px] text-muted">{genre}</Text>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
};
