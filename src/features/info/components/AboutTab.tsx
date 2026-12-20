import React, { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MediaStatus } from 'react-native-consumet/core';
import { useMediaInfo } from '@/api/infoQueries';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Image } from '@/components/ui/Image';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { MediaType } from '@/constants/types';
import { useTitleLanguage } from '@/hooks/useTitleLanguage';
import { useShownWindowDimensions } from '@/hooks/useShownWindowDimensions';
import { calendarDate, descriptionText, partialDate } from '@/utils/format';
import { countryName, formatLabel, infoTitle, isMovieType, nextAiringTime, type MediaItem } from '@/utils/media';
import { infoHref, useInfoParams } from '@/utils/routes';
import { InfoRecommendations } from './InfoHeader';

type Name = string | { full?: string; userPreferred?: string };
interface Character {
  id?: string | number;
  name?: Name;
  image?: string;
  /** TMDB's cast: who the actor plays */
  character?: string;
  voiceActors?: { name?: Name; language?: string }[];
}
type FuzzyDate = { year?: number; month?: number; day?: number };

// A cast card's width and the gap after it (w-24, gap-3)
const CAST_CARD_STEP = 108;

const nameOf = (name?: Name) => (typeof name === 'string' ? name : (name?.userPreferred ?? name?.full ?? ''));
const airingFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});
const RELATION_LABELS: Partial<Record<string, string>> = {
  SOURCE: 'Source',
  PREQUEL: 'Prequel',
  SEQUEL: 'Sequel',
  SIDE_STORY: 'Side story',
  SPIN_OFF: 'Spin-off',
  ALTERNATIVE: 'Alternative',
  ADAPTATION: 'Adaptation',
  PARENT: 'Parent story',
  SUMMARY: 'Summary',
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <HUYStack className="gap-3 pt-6">
    <Text className="px-4 text-[17px] font-bold text-foreground">{title}</Text>
    {children}
  </HUYStack>
);

const DetailRow = ({ label, value, last }: { label: string; value: string; last?: boolean }) => (
  <HUXStack className={`gap-3 py-2.5 ${last ? '' : 'border-b border-border/50'}`}>
    <Text className="w-[100px] text-sm text-subtle">{label}</Text>
    <Text className="flex-1 text-sm text-foreground">{value}</Text>
  </HUXStack>
);

/** The About tab: the whole story, the details, who's in it, related titles and more like it */
export const AboutTab = () => {
  const router = useRouter();
  const { mediaType, type } = useInfoParams();
  const isMovie = isMovieType(type);
  const titleLanguage = useTitleLanguage();
  const { data } = useMediaInfo();
  const info = data as
    | (typeof data & {
        synonyms?: string[];
        studios?: string[];
        startDate?: FuzzyDate;
        endDate?: FuzzyDate;
        popularity?: number;
        countryOfOrigin?: string;
        characters?: Character[];
        relations?: (MediaItem & { relationType?: string })[];
      })
    | undefined;
  const description = useMemo(() => descriptionText(info?.description), [info?.description]);

  const next = nextAiringTime(info);
  const nextEpisode = (info?.nextAiringEpisode as { episode?: number } | undefined)?.episode;
  const total = (info as { totalEpisodes?: number } | undefined)?.totalEpisodes;
  const started =
    partialDate(info?.startDate) ??
    calendarDate(info?.releaseDate) ??
    (info?.releaseDate ? String(info.releaseDate).slice(0, 4) : undefined);
  const ended = partialDate(info?.endDate);
  const unreleased = info?.status === MediaStatus.NOT_YET_AIRED;
  const score = info?.rating ? (info.rating > 10 ? info.rating / 10 : info.rating).toFixed(1) : undefined;
  const details = [
    next && {
      label: 'Next episode',
      value: `${nextEpisode ? `Ep ${nextEpisode} · ` : ''}${airingFormat.format(next)}`,
    },
    isMovie && info?.duration && { label: 'Runtime', value: `${info.duration} min` },
    !isMovie &&
      (total || info?.duration) && {
        label: 'Episodes',
        value: [
          total && `${total.toLocaleString()}${next ? ' so far' : ''}`,
          info?.duration && `${info.duration} min each`,
        ]
          .filter(Boolean)
          .join(' · '),
      },
    started && {
      label: isMovie ? (unreleased ? 'Releases' : 'Released') : unreleased ? 'Starts' : 'Aired',
      value:
        !unreleased && ended && ended !== started
          ? `${started} – ${ended}`
          : !unreleased && next
            ? `${started} – now`
            : started,
    },
    info?.studios?.length && { label: 'Studio', value: info.studios.join(', ') },
    info?.type && {
      label: 'Format',
      value: [formatLabel(info.type), countryName(info.countryOfOrigin)].filter(Boolean).join(' · '),
    },
    score && {
      label: 'Score',
      value: `${score} on ${mediaType === MediaType.MOVIE ? 'TMDB' : 'AniList'}${info?.popularity ? ` · ${Math.round(info.popularity / 1000)}K members` : ''}`,
    },
  ].filter((row): row is { label: string; value: string } => !!row);

  // TMDB's cast are people: round photos, as the board's film page has
  const isMovieCast = mediaType === MediaType.MOVIE;
  const characters = (info?.characters ?? []).filter((character) => nameOf(character.name)).slice(0, 20);
  const relations = (info?.relations ?? []).filter((relation) => relation.id).slice(0, 12);
  // The cast mounts what the screen shows, and the rest once the row is dragged: each card has a picture. Not a list:
  // the page measures this tab once, and a list that sizes itself later is cut short
  const [allCast, setAllCast] = useState(false);
  // A screen's worth and one more: a tablet or TV shows more than a phone, and on TV the row can't be dragged
  const firstCast = Math.ceil(useShownWindowDimensions().width / CAST_CARD_STEP) + 1;
  const shownCast = allCast ? characters : characters.slice(0, firstCast);

  return (
    <View testID="info-about" className="pb-8">
      {/* A film's page shows the story in its header already */}
      {!!description && !isMovie && (
        <Section title="Story">
          <Text className="px-4 text-[15px] leading-[22px] text-muted">{description}</Text>
          {!!info?.synonyms?.length && (
            <Text className="px-4 text-xs text-subtle">Also known as {info.synonyms.slice(0, 4).join(' · ')}</Text>
          )}
        </Section>
      )}

      {details.length > 0 && (
        <Section title="Details">
          <View className="px-4">
            {details.map((row, index) => (
              <DetailRow key={row.label} label={row.label} value={row.value} last={index === details.length - 1} />
            ))}
          </View>
        </Section>
      )}

      {characters.length > 0 && (
        <Section title={mediaType === MediaType.MOVIE ? 'Cast' : 'Characters and voices'}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            onScrollBeginDrag={() => setAllCast(true)}
            contentContainerClassName="gap-3 px-4">
            {shownCast.map((character, index) => {
              const voice =
                character.voiceActors?.find(({ language }) => language === 'Japanese') ?? character.voiceActors?.[0];
              return (
                <View key={character.id ?? index} className={`w-24 gap-1 ${isMovieCast ? 'items-center' : ''}`}>
                  <View
                    className={`overflow-hidden bg-surface ${isMovieCast ? 'size-16 rounded-full' : 'h-32 rounded-lg'}`}>
                    <Image source={character.image} style={{ width: '100%', height: '100%' }} />
                  </View>
                  <Text
                    className={`text-[13px] font-semibold text-foreground ${isMovieCast ? 'text-center' : ''}`}
                    numberOfLines={2}>
                    {nameOf(character.name)}
                  </Text>
                  {!!(character.character || voice) && (
                    <Text className={`text-xs text-subtle ${isMovieCast ? 'text-center' : ''}`} numberOfLines={2}>
                      {character.character ?? nameOf(voice?.name)}
                    </Text>
                  )}
                </View>
              );
            })}
          </ScrollView>
        </Section>
      )}

      {relations.length > 0 && (
        <Section title="Related">
          <HUYStack className="gap-2 px-4">
            {relations.map((relation) => (
              <TVFocusWrapper
                key={`${relation.relationType}-${relation.id}`}
                testID="info-related"
                focusScale={1}
                focusBorderRadius={14}
                onPress={() =>
                  router.push(
                    infoHref({
                      // AniList relations mix anime and manga; a manga opens on the manga page
                      mediaType:
                        relation.type === 'MANGA' || relation.type === 'NOVEL' || relation.type === 'ONE_SHOT'
                          ? MediaType.MANGA
                          : mediaType,
                      id: relation.id,
                      type: relation.type,
                      image: relation.image,
                      title: infoTitle(relation, titleLanguage),
                    }),
                  )
                }
                className="flex-row items-center gap-3 rounded-[14px] bg-surface p-2">
                <View className="h-[60px] w-[42px] overflow-hidden rounded-md bg-surface-tertiary">
                  <Image source={relation.image} style={{ width: '100%', height: '100%' }} />
                </View>
                <HUYStack className="min-w-0 flex-1 gap-0.5">
                  <Text className="text-[11px] font-semibold uppercase tracking-wider text-warning">
                    {[RELATION_LABELS[relation.relationType ?? ''] ?? relation.relationType, formatLabel(relation.type)]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                  <Text className="text-[15px] font-medium text-foreground" numberOfLines={2}>
                    {infoTitle(relation, titleLanguage)}
                  </Text>
                </HUYStack>
              </TVFocusWrapper>
            ))}
          </HUYStack>
        </Section>
      )}

      <View className="pt-6">
        <InfoRecommendations />
      </View>
    </View>
  );
};
