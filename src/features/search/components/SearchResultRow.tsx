import React, { memo } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MediaStatus } from 'react-native-consumet';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Image } from '@/components/ui/Image';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { MediaType } from '@/constants/types';
import { formatLabel, infoTitle, isMovieType, scoreLabel, type MediaItem } from '@/utils/media';
import { infoHref } from '@/utils/routes';
import { useTitleLanguage } from '@/hooks/useTitleLanguage';

export const POSTER_WIDTH = 60;
const POSTER_HEIGHT = 86;
// The row's padding above and below its poster
const ROW_PADDING = 8;
export const RESULT_ROW_HEIGHT = POSTER_HEIGHT + ROW_PADDING * 2;

const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short' });

const count = (value: unknown, unit: string) =>
  typeof value === 'number' && value > 0 ? `${value.toLocaleString()} ${unit}` : undefined;

/** "TV · 1999 · 1,180 eps · ★ 8.7", or "ONA · Not yet released" before it starts */
const resultMeta = (item: MediaItem, mediaType: MediaType) => {
  const format = formatLabel(item.type);
  if (item.status === MediaStatus.NOT_YET_AIRED) return [format, 'Not yet released'].filter(Boolean).join(' · ');
  const year = item.releaseDate ? String(item.releaseDate).slice(0, 4) : undefined;
  // A movie's one episode says nothing
  const length =
    mediaType === MediaType.MANGA
      ? count(item.totalChapters, 'ch')
      : isMovieType(item.type)
        ? undefined
        : count(item.totalEpisodes, 'eps');
  return [format, year, length, scoreLabel(item.rating as number | undefined)].filter(Boolean).join(' · ');
};

/** "Releasing · E1181 Sun" while it airs, with the next episode when it's scheduled */
const airingLine = (item: MediaItem) => {
  if (item.status !== MediaStatus.ONGOING) return undefined;
  const next = item.nextAiringEpisode as { episode?: number; airingTime?: number } | undefined;
  return next?.episode && next.airingTime
    ? `Releasing · E${next.episode} ${weekday.format(next.airingTime * 1000)}`
    : 'Releasing';
};

interface SearchResultRowProps {
  item: MediaItem;
  mediaType: MediaType;
  onOpen?: () => void;
}

/** A search result: poster, title, what it is and how long, and whether it's airing */
export const SearchResultRow = memo(({ item, mediaType, onOpen }: SearchResultRowProps) => {
  const router = useRouter();
  const title = infoTitle(item, useTitleLanguage()) ?? '';
  const airing = airingLine(item);
  // AniList results carry the cover's main colour, shown while the poster loads
  const tint = typeof item.color === 'string' ? item.color : undefined;

  return (
    <TVFocusWrapper
      testID="search-result"
      focusScale={1}
      focusBorderRadius={12}
      onPress={() => {
        onOpen?.();
        router.push(infoHref({ mediaType, id: item.id, type: item.type, image: item.image, title }));
      }}
      style={{ paddingVertical: ROW_PADDING }}
      className="px-4">
      <HUXStack className="items-center gap-3.5">
        <View
          className="overflow-hidden rounded-md bg-default"
          style={{ width: POSTER_WIDTH, height: POSTER_HEIGHT, backgroundColor: tint }}>
          <Image source={item.image} style={{ width: '100%', height: '100%' }} />
        </View>
        <HUYStack className="flex-1 gap-0.5">
          <Text className="text-base font-bold text-foreground" numberOfLines={2}>
            {title}
          </Text>
          <Text className="text-[13px] text-muted" numberOfLines={1}>
            {resultMeta(item, mediaType)}
          </Text>
          {!!airing && (
            <Text className="text-[13px] text-success" numberOfLines={1}>
              {airing}
            </Text>
          )}
        </HUYStack>
      </HUXStack>
    </TVFocusWrapper>
  );
});
SearchResultRow.displayName = 'SearchResultRow';
