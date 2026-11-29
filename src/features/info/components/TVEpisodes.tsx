import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, Text, TVEventHandler, View } from 'react-native';
import { useRouter } from 'expo-router';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { create } from 'zustand';
import { useShownTitle } from '@/api/infoQueries';
import { Progress } from '@/components/native/progress/Progress';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Button } from '@/components/ui/Button';
import { Image } from '@/components/ui/Image';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { useDownloadStore } from '@/features/downloads/stores/useDownloadStore';
import { useContinueTarget, useMinutesLeft } from '@/features/info/hooks/useContinueTarget';
import { useEpisodeRanges, useRangeWatchedCounts } from '@/features/info/hooks/useEpisodeRanges';
import { episodeKey } from '@/features/info/hooks/useSelectionActions';
import { useBackHandler } from '@/hooks/useBackHandler';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useEpisodeList } from '@/hooks/useEpisodeList';
import { useWatchProgressStore } from '@/stores/useWatchProgressStore';
import { descriptionText } from '@/utils/format';
import { episodeImage, episodeNumber, type EpisodeContext, type EpisodeItem } from '@/utils/episodes';
import { episodeWatchHref } from '@/utils/routes';
import { tvFocusScrollProps, TV_SNAP_CENTER } from '@/utils/tv';
import { TVJumpPad } from './TVJumpPad';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const NEW_FOR_MS = 7 * 24 * 60 * 60 * 1000;
// A range's height in the side pane, with the gap after it
const PANE_ITEM_HEIGHT = 54;
const DIGITS = new Set(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);

// The episode with the D-pad focus, for the preview; in a store so moving focus doesn't re-render the list
const useFocusedEpisode = create<{ episode: EpisodeItem | null }>(() => ({ episode: null }));

const airedAt = (episode: EpisodeItem) => {
  const time = episode.releaseDate ? new Date(episode.releaseDate).getTime() : NaN;
  return Number.isNaN(time) ? undefined : time;
};

/** A row of the list: number, title, and a line saying what's new about it */
const TVEpisodeRow = memo(
  ({
    episode,
    context,
    isUpNext,
    focus,
    now,
  }: {
    episode: EpisodeItem;
    context: EpisodeContext;
    isUpNext: boolean;
    focus: boolean;
    now: number;
  }) => {
    const router = useRouter();
    const id = episode.uniqueId as string | undefined;
    const isCompleted = useWatchProgressStore((state) => !!(id && state.progresses[id]?.isCompleted));
    const progress = useWatchProgressStore((state) => (id ? Math.round(state.progresses[id]?.progress ?? 0) : 0));
    const minutesLeft = useMinutesLeft(id);
    const downloaded = useDownloadStore((state) => !!id && state.downloads[id]?.status === 'completed');
    const aired = airedAt(episode);
    const isNew = !isCompleted && !!aired && aired <= now && now - aired < NEW_FOR_MS;

    return (
      <View scrollSnapAlign={TV_SNAP_CENTER} className="px-1 py-0.5">
        <TVFocusWrapper
          testID="tv-episode-row"
          hasTVPreferredFocus={focus}
          focusScale={1}
          focusBorderRadius={14}
          onFocus={() => useFocusedEpisode.setState({ episode })}
          onPress={() => router.push(episodeWatchHref(episode, context))}
          className={`min-h-[52px] flex-row items-center gap-4 rounded-[14px] px-3 py-2 ${isUpNext ? 'bg-surface' : ''}`}
          style={isCompleted ? { opacity: 0.55 } : undefined}>
          <Text
            className={`w-16 text-lg font-bold ${isUpNext ? 'text-accent' : 'text-foreground'}`}
            style={{ fontVariant: ['tabular-nums'] }}>
            {episodeNumber(episode) ?? ''}
          </Text>
          <HUYStack className="min-w-0 flex-1 gap-1">
            <Text className="text-base font-semibold text-foreground" numberOfLines={1}>
              {episode.title || `Episode ${episodeNumber(episode) ?? ''}`}
            </Text>
            {minutesLeft ? (
              <HUXStack className="items-center gap-3">
                <Progress className="flex-1" value={progress} />
                <Text className="text-[13px] text-muted">{minutesLeft} min left</Text>
              </HUXStack>
            ) : (
              <HUXStack className="items-center gap-2">
                {isNew && (
                  <View className="rounded-md bg-success/15 px-1.5 py-px">
                    <Text className="text-[11px] font-bold text-success">NEW</Text>
                  </View>
                )}
                <Text className={`text-[13px] ${downloaded ? 'text-success' : 'text-subtle'}`}>
                  {isCompleted ? 'Watched' : downloaded ? 'Downloaded' : aired ? dateFormat.format(aired) : ''}
                </Text>
              </HUXStack>
            )}
          </HUYStack>
        </TVFocusWrapper>
      </View>
    );
  },
);
TVEpisodeRow.displayName = 'TVEpisodeRow';

/** The focused episode, large: its still, what it is, when it aired and its synopsis */
const Preview = ({ upNext }: { upNext?: EpisodeItem }) => {
  const episode = useFocusedEpisode((state) => state.episode);
  const id = episode?.uniqueId as string | undefined;
  const progress = useWatchProgressStore((state) => (id ? Math.round(state.progresses[id]?.progress ?? 0) : 0));
  const minutesLeft = useMinutesLeft(id);
  if (!episode) return null;
  const aired = airedAt(episode);
  const details = [aired && dateFormat.format(aired), minutesLeft && `${minutesLeft} min left`].filter(Boolean);
  return (
    <HUYStack className="gap-3">
      <View className="overflow-hidden rounded-2xl bg-surface" style={{ width: '100%', aspectRatio: 16 / 9 }}>
        <Image source={episodeImage(episode)} style={{ width: '100%', height: '100%' }} />
        {progress > 0 && progress < 100 && (
          <Progress className="absolute inset-x-0 bottom-0" value={progress} overImage />
        )}
      </View>
      <Text className="text-xs font-bold uppercase tracking-widest text-accent">
        {episode === upNext ? 'Up next · ' : ''}Episode {episodeNumber(episode)}
      </Text>
      <Text className="text-xl font-bold text-foreground" numberOfLines={2}>
        {episode.title}
      </Text>
      {details.length > 0 && <Text className="text-sm text-muted">{details.join(' · ')}</Text>}
      {!!episode.description && (
        <Text className="text-sm leading-5 text-muted" numberOfLines={5}>
          {descriptionText(episode.description)}
        </Text>
      )}
    </HUYStack>
  );
};

/**
 * TV's episode view: ranges (or seasons) on the left, the episodes in the middle, the focused one previewed on the
 * right. It opens on the next episode to watch; number keys on the remote, or Go to episode, jump to one.
 */
export const TVEpisodes = ({ onClose }: { onClose: () => void }) => {
  const theme = useCurrentTheme();
  const { title } = useShownTitle();
  const { episodes, context, movieSeasons, activeSeason, setSeason } = useEpisodeList();
  const { target } = useContinueTarget({ episodes, movieSeasons });
  const ranges = useEpisodeRanges(episodes);
  const watched = useRangeWatchedCounts(ranges, episodes);
  const listRef = useRef<FlashListRef<EpisodeItem>>(null);
  const [now] = useState(() => Date.now());
  const [padOpen, setPadOpen] = useState<string | null>(null);
  const hasSeasons = !!movieSeasons && movieSeasons.length > 1;

  const upNext = target && (!hasSeasons || target.season === activeSeason) ? target.episode : undefined;
  const startIndex = upNext ? Math.max(0, episodes.indexOf(upNext)) : 0;
  // The row that takes the focus: the next episode at first, then the one a jump went to
  const [focusKey, setFocusKey] = useState<string | null>(() =>
    episodes[startIndex] ? episodeKey(episodes[startIndex]) : null,
  );

  // The range of the focused episode, so the pane follows the D-pad; a number, so it changes only between ranges
  const focusedIndex = useFocusedEpisode((state) =>
    state.episode ? Math.floor(episodes.indexOf(state.episode) / 100) * 100 : -1,
  );

  useBackHandler(true, () => {
    onClose();
    return true;
  });

  // Number keys open the pad with the digit typed
  useEffect(() => {
    const subscription = TVEventHandler.addListener(({ eventType }) => {
      if (DIGITS.has(eventType)) setPadOpen((open) => open ?? eventType);
    });
    return () => subscription?.remove();
  }, []);

  const goTo = (episode: EpisodeItem) => {
    const index = episodes.indexOf(episode);
    if (index < 0) return;
    // Aimed with estimated heights first; the second scroll settles on the measured rows, and then the row is there
    // to take the focus
    const scrollTo = () => listRef.current?.scrollToIndex({ index, animated: false, viewPosition: 0.4 });
    scrollTo()
      ?.then(scrollTo)
      .then(() => setFocusKey(episodeKey(episode)));
  };

  const sidePane = useMemo(() => {
    if (hasSeasons) {
      return movieSeasons!.map((season, index) => ({
        key: `s${index}`,
        label: `Season ${index + 1}`,
        detail: season.episodes?.length ? `${season.episodes.length}` : '',
        selected: index === activeSeason,
        share: 0,
        onPress: () => setSeason(index),
      }));
    }
    const current = Math.floor((focusedIndex >= 0 ? focusedIndex : startIndex) / 100);
    return ranges.map((range, index) => ({
      key: range.label,
      label: range.label,
      detail: `${watched[index]}/${range.end - range.start + 1}`,
      selected: index === current,
      share: watched[index] / (range.end - range.start + 1),
      onPress: () => episodes[range.start] && goTo(episodes[range.start]),
    }));
    // goTo only reads the list ref and state setters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasSeasons, movieSeasons, activeSeason, ranges, watched, startIndex, focusedIndex, episodes, setSeason]);

  // The pane keeps the current range in view as the list moves through them
  const paneRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const selectedSide = sidePane.findIndex((item) => item.selected);
  useEffect(() => {
    if (selectedSide >= 0) {
      paneRef.current?.scrollTo({ y: Math.max(0, selectedSide - 2) * PANE_ITEM_HEIGHT, animated: true });
    }
  }, [selectedSide]);

  return (
    <View testID="tv-episodes" className="flex-1 px-12 pt-8" style={{ backgroundColor: theme.screenBackground }}>
      <HUXStack className="items-center justify-between pb-5">
        <Text className="text-[28px] font-extrabold text-foreground" numberOfLines={1}>
          {title} <Text className="font-normal text-subtle">Episodes</Text>
        </Text>
        <Button
          testID="tv-episodes-go-to"
          variant="secondary"
          className="h-11 gap-2 rounded-xl bg-surface px-4"
          onPress={() => setPadOpen('')}>
          <Text className="text-lg font-bold text-muted">#</Text>
          <Button.Label className="text-foreground">Go to episode</Button.Label>
        </Button>
      </HUXStack>
      <HUXStack className="flex-1 gap-6">
        {sidePane.length > 0 && (
          <HUYStack className="w-[200px] gap-1.5">
            <Text className="pb-1 text-xs font-bold uppercase tracking-widest text-subtle">
              {hasSeasons ? 'Seasons' : 'Ranges'}
            </Text>
            <ScrollView
              ref={paneRef}
              showsVerticalScrollIndicator={false}
              contentContainerClassName="gap-1.5 pb-4"
              {...tvFocusScrollProps(8)}>
              {sidePane.map((item) => (
                <TVFocusWrapper
                  key={item.key}
                  testID="tv-episodes-range"
                  focusScale={1}
                  focusBorderRadius={12}
                  onPress={item.onPress}
                  className={`gap-1.5 rounded-xl px-3 py-2 ${item.selected ? 'bg-surface' : ''}`}>
                  <HUXStack className="items-baseline justify-between">
                    <Text
                      className={`text-base ${item.selected ? 'font-bold text-accent' : 'font-semibold text-muted'}`}
                      style={{ fontVariant: ['tabular-nums'] }}>
                      {item.label}
                    </Text>
                    <Text className={`text-xs font-semibold ${item.selected ? 'text-accent' : 'text-subtle'}`}>
                      {item.detail}
                    </Text>
                  </HUXStack>
                  {!hasSeasons && <Progress value={item.share * 100} />}
                </TVFocusWrapper>
              ))}
            </ScrollView>
          </HUYStack>
        )}
        <View className="flex-1">
          <FlashList
            ref={listRef}
            data={episodes}
            keyExtractor={episodeKey}
            initialScrollIndex={startIndex}
            extraData={focusKey}
            renderItem={({ item }) => (
              <TVEpisodeRow
                episode={item}
                context={context}
                isUpNext={item === upNext}
                focus={episodeKey(item) === focusKey}
                now={now}
              />
            )}
            removeClippedSubviews={false}
            {...tvFocusScrollProps(0)}
          />
        </View>
        <View className="w-[260px]">
          <Preview upNext={upNext} />
        </View>
      </HUXStack>
      <TVJumpPad
        open={padOpen !== null}
        initial={padOpen ?? ''}
        onClose={() => setPadOpen(null)}
        episodes={episodes}
        upNext={upNext}
        onGo={(episode) => {
          setPadOpen(null);
          goTo(episode);
        }}
      />
    </View>
  );
};
