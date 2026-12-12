import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, TVFocusGuideView, useWindowDimensions, View } from 'react-native';
import type { FlashListRef } from '@shopify/flash-list';
import { useWatchParams } from '@/utils/routes';
import { cn } from '@/components/ui/heroui';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  css,
  cubicBezier,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useControlsVisibility } from 'react-native-video-toolkit';
import ProviderSelection from './ProviderSelection';
import { isTV } from '@/utils/tv';
import { useEpisodeList } from '@/hooks/useEpisodeList';
import {
  episodeImage,
  episodeLabel,
  episodeRangeLabel,
  episodeTitle,
  listEpisodeNumber,
  type EpisodeItem,
} from '@/utils/episodes';
import { useListJump } from '@/hooks/useListJump';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { HUXStack } from '@/components/ui/ui-primitives';
import { Image } from '@/components/ui/Image';
import { List } from '@/components/ui/List';
import { Select } from '@/components/ui/Select';
import { LinearGradient } from '@/components/ui/LinearGradient';
import { ThumbnailProgress } from '@/components/media/ThumbnailProgress';

const CARD_WIDTH = 200;
const THUMBNAIL_HEIGHT = (CARD_WIDTH * 9) / 16;
const CARD_GAP = 10;
const TITLE_HEIGHT = 44;

const TV_THUMBNAIL_WIDTH = 144;
const TV_THUMBNAIL_HEIGHT = (TV_THUMBNAIL_WIDTH * 9) / 16;
const TV_PANEL_EDGE = 48;
const TV_PANEL_COLOR = 'rgba(0,0,0,0.92)';

const SLIDE = { duration: 240, easing: Easing.out(Easing.cubic) };
const CLOSE_DISTANCE_RATIO = 0.3;
const CLOSE_VELOCITY = 800;

const WAVE_BAR = {
  animationName: css.keyframes({
    '0%': { transform: [{ scaleY: 1.0 }] },
    '50%': { transform: [{ scaleY: 0.4 }] },
    '100%': { transform: [{ scaleY: 1.0 }] },
  }),
  animationDuration: '0.9s',
  animationTimingFunction: cubicBezier(0.85, 0.25, 0.37, 0.85),
  animationIterationCount: 'infinite',
} as const;

// The middle bar leads and the outer ones follow, so the wave runs out from the centre
const waveStyles = css.create({
  middle: { ...WAVE_BAR, animationDelay: '0s' },
  inner: { ...WAVE_BAR, animationDelay: '0.2s' },
  outer: { ...WAVE_BAR, animationDelay: '0.4s' },
});
const WAVE_BARS = [waveStyles.outer, waveStyles.inner, waveStyles.middle, waveStyles.inner, waveStyles.outer];

/** The playing episode's mark: five bars bouncing out from the middle */
const WavyAnimation = memo(() => (
  <HUXStack className="h-3 gap-0.5">
    {WAVE_BARS.map((style, index) => (
      <Animated.View key={index} className="h-full w-0.5 rounded-full bg-default" style={style} />
    ))}
  </HUXStack>
));
WavyAnimation.displayName = 'WavyAnimation';
const tvPanelWidth = (width: number) => Math.min(560, Math.max(360, width * 0.42));

const EpisodeCard = memo(
  ({
    episode,
    index,
    isCurrent,
    onPress,
  }: {
    episode: EpisodeItem;
    index: number;
    isCurrent: boolean;
    onPress: (episode: EpisodeItem) => void;
  }) => {
    const image = episodeImage(episode);
    return (
      <TVFocusWrapper
        testID="episodes-panel-item"
        onPress={() => onPress(episode)}
        focusScale={1.03}
        focusBorderRadius={12}
        style={{ width: CARD_WIDTH }}>
        <View
          className={cn('overflow-hidden rounded-xl bg-white/10', isCurrent && 'border-2 border-accent')}
          style={{ height: THUMBNAIL_HEIGHT }}>
          <Image source={image} style={{ width: '100%', height: '100%' }} />
          {isCurrent && <View className="absolute inset-0 bg-black/50" />}
          <Text className="absolute left-2 top-2 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-black text-accent">
            {episodeLabel(listEpisodeNumber(episode, index))}
          </Text>
          {isCurrent ? (
            <View className="absolute bottom-2 right-2">
              <WavyAnimation />
            </View>
          ) : (
            <ThumbnailProgress uniqueId={episode.uniqueId as string} />
          )}
        </View>
        <Text className="mt-1.5 text-sm font-semibold text-white" numberOfLines={2}>
          {episode.title}
        </Text>
      </TVFocusWrapper>
    );
  },
);
EpisodeCard.displayName = 'EpisodeCard';

const EpisodeRow = memo(
  ({
    episode,
    index,
    isCurrent,
    preferFocus,
    onPress,
    onFocus,
  }: {
    episode: EpisodeItem;
    index: number;
    isCurrent: boolean;
    preferFocus: boolean;
    onPress: (episode: EpisodeItem) => void;
    onFocus: () => void;
  }) => {
    const image = episodeImage(episode);
    const number = listEpisodeNumber(episode, index);
    return (
      <TVFocusWrapper
        testID="episodes-panel-item"
        onPress={() => onPress(episode)}
        onFocus={onFocus}
        hasTVPreferredFocus={preferFocus}
        focusScale={1}
        focusBorderRadius={12}
        className={cn('flex-row items-center gap-3 rounded-[14px] p-1.5', isCurrent && 'bg-white/10')}>
        <View
          className="overflow-hidden rounded-xl bg-white/10"
          style={{ width: TV_THUMBNAIL_WIDTH, height: TV_THUMBNAIL_HEIGHT }}>
          <Image source={image} style={{ width: '100%', height: '100%' }} />
          {!isCurrent && <ThumbnailProgress uniqueId={episode.uniqueId as string} />}
        </View>
        <View className="flex-1 gap-1 pr-2">
          <Text className="text-xs font-black text-accent">{episodeLabel(number)}</Text>
          <Text className="text-sm font-semibold text-white" numberOfLines={2}>
            {episodeTitle(episode, number)}
          </Text>
          {isCurrent && (
            <HUXStack className="items-center gap-2">
              <WavyAnimation />
              <Text className="text-xs text-white/70">Now playing</Text>
            </HUXStack>
          )}
        </View>
      </TVFocusWrapper>
    );
  },
);
EpisodeRow.displayName = 'EpisodeRow';

const EpisodesStrip = memo(
  ({
    currentUniqueId,
    onSelect,
    onFocusInside,
  }: {
    currentUniqueId: string;
    onSelect: (episode: EpisodeItem) => void;
    onFocusInside: () => void;
  }) => {
    const { mediaType, isDubbed } = useWatchParams();
    const { episodes, movieSeasons, activeSeason, setSeason } = useEpisodeList();
    // A show's seasons, as the info page's chips: picking one lists its episodes here and there
    const seasons =
      movieSeasons && movieSeasons.length > 1
        ? movieSeasons.map((season, index) => ({
            name: `Season ${index + 1}${season.episodes?.length ? ` · ${season.episodes.length}` : ''}`,
            value: String(index),
          }))
        : [];
    const listRef = useRef<FlashListRef<EpisodeItem>>(null);
    // TV: the row the remote lands on as the panel opens. Cleared once focus is in, so a recycled row
    // showing the current episode again doesn't pull the focus back to it
    const [focusId, setFocusId] = useState<string | undefined>(() => currentUniqueId || episodes[0]?.uniqueId);
    const rowFocused = useCallback(() => {
      setFocusId(undefined);
      onFocusInside();
    }, [onFocusInside]);

    // Only the range parts: the scroll tracking is for vertical, Reanimated-wrapped lists
    const { listProps, ranges, rangeValue, jumpToRange } = useListJump({
      items: episodes,
      listRef,
      rangeLabel: episodeRangeLabel,
    });
    const currentIndex = episodes.findIndex((episode) => episode.uniqueId === currentUniqueId);

    const pickers = (
      <>
        <ProviderSelection mediaType={mediaType} isDubbed={isDubbed} />
        {seasons.length > 0 && (
          <Select
            testID="episodes-panel-season-select"
            size="sm"
            SelectItem={seasons}
            SelectLabel="Season"
            value={String(activeSeason)}
            onValueChange={(value) => setSeason(Number(value))}
          />
        )}
        {ranges.length > 0 && (
          <Select
            testID="episodes-panel-range-select"
            size="sm"
            SelectItem={ranges}
            SelectLabel="Episodes"
            value={rangeValue}
            onValueChange={jumpToRange}
          />
        )}
      </>
    );

    return (
      <>
        {isTV ? (
          <View className="gap-3 px-5 pb-3">
            <Text className="text-xl font-bold text-white">Episodes</Text>
            <HUXStack className="flex-wrap items-center gap-2">{pickers}</HUXStack>
          </View>
        ) : (
          <HUXStack className="flex-1 justify-center items-center gap-2 px-4 pb-3">{pickers}</HUXStack>
        )}
        <View style={isTV ? styles.tvList : styles.list}>
          <List<EpisodeItem>
            // A new season is a new list: FlashList would otherwise open it scrolled to where the last one was
            key={activeSeason}
            ref={listRef}
            horizontal={!isTV}
            data={episodes}
            keyExtractor={(episode, index) => (episode.uniqueId as string) ?? `${episode.id}-${index}`}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            scrollsToTop={false}
            // One card early, so the strip reads previous → current → next
            initialScrollIndex={currentIndex > 0 ? currentIndex - 1 : undefined}
            onViewableItemsChanged={listProps.onViewableItemsChanged}
            viewabilityConfig={listProps.viewabilityConfig}
            contentContainerStyle={isTV ? styles.tvListContent : styles.listContent}
            ItemSeparatorComponent={() => <View style={{ width: CARD_GAP, height: isTV ? 6 : CARD_GAP }} />}
            ListFooterComponent={null}
            renderItem={({ item, index }) =>
              isTV ? (
                <EpisodeRow
                  episode={item}
                  index={index}
                  isCurrent={item.uniqueId === currentUniqueId}
                  preferFocus={item.uniqueId === focusId}
                  onPress={onSelect}
                  onFocus={rowFocused}
                />
              ) : (
                <EpisodeCard
                  episode={item}
                  index={index}
                  isCurrent={item.uniqueId === currentUniqueId}
                  onPress={onSelect}
                />
              )
            }
          />
        </View>
      </>
    );
  },
);
EpisodesStrip.displayName = 'EpisodesStrip';

interface EpisodesPanelProps {
  currentUniqueId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (episode: EpisodeItem) => void;
}

/**
 * YouTube-style "more episodes" strip over the player: a swipe up on the video opens it, a swipe down on the video
 * or on the strip closes it. On TV it's a side panel. Mounted only while shown.
 */
export const EpisodesPanel = ({ currentUniqueId, open, onOpenChange, onSelect }: EpisodesPanelProps) => {
  const { hideControls } = useControlsVisibility();
  const { width, height } = useWindowDimensions();
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  // How far the panel travels to hide (on TV, with its faded edge), kept across opens; the window's size until it's laid out
  const size = useSharedValue(isTV ? tvPanelWidth(width) + TV_PANEL_EDGE : height);
  const shown = useSharedValue(0);
  const drag = useSharedValue(0);

  useEffect(() => {
    if (open) {
      // TV hides them once a row has focus (onFocusInside): hidden while a player button still has it,
      // the player would take the focus back
      if (!isTV) hideControls();
      drag.set(withTiming(0, SLIDE));
    }
    shown.set(
      withTiming(open ? 1 : 0, SLIDE, (finished) => {
        if (!finished || open) return;
        drag.set(0);
        scheduleOnRN(setMounted, false);
      }),
    );
  }, [open, hideControls, shown, drag]);

  const panelStyle = useAnimatedStyle(() => {
    const offset = (1 - shown.get()) * size.get() + drag.get();
    return { transform: [isTV ? { translateX: offset } : { translateY: offset }] };
  });
  const scrimStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, shown.get() - drag.get() / size.get())),
  }));

  const dragToClose = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!isTV)
        .activeOffsetY(12)
        .failOffsetX([-16, 16])
        .onUpdate((event) => {
          drag.set(Math.max(0, event.translationY));
        })
        .onEnd((event) => {
          if (event.translationY > size.get() * CLOSE_DISTANCE_RATIO || event.velocityY > CLOSE_VELOCITY) {
            scheduleOnRN(onOpenChange, false);
          } else {
            drag.set(withTiming(0, SLIDE));
          }
        }),
    [drag, size, onOpenChange],
  );

  const select = useCallback(
    (episode: EpisodeItem) => {
      onOpenChange(false);
      if (episode.uniqueId !== currentUniqueId) onSelect(episode);
    },
    [onOpenChange, onSelect, currentUniqueId],
  );

  if (!mounted) return null;

  return (
    <>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.scrim, scrimStyle]} />
      <GestureDetector gesture={dragToClose}>
        <Animated.View
          testID="episodes-panel"
          pointerEvents={open ? 'auto' : 'none'}
          onLayout={(event) => {
            size.set(isTV ? event.nativeEvent.layout.width + TV_PANEL_EDGE : event.nativeEvent.layout.height);
          }}
          style={[isTV ? [styles.tvPanel, { width: tvPanelWidth(width) }] : styles.panel, panelStyle]}>
          {!isTV && (
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.85)', 'rgba(0,0,0,0.95)']}
              locations={[0, 0.3, 1]}
              style={StyleSheet.absoluteFill}
            />
          )}
          {!isTV && <View className="mb-2 h-1 w-10 self-center rounded-full bg-white/40" />}
          {isTV ? (
            <>
              <LinearGradient
                colors={['transparent', TV_PANEL_COLOR]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.tvEdge}
              />
              {/* The D-pad stays in the panel rather than reaching the player's controls behind it */}
              <TVFocusGuideView trapFocusUp trapFocusDown trapFocusLeft trapFocusRight style={styles.tvContent}>
                <EpisodesStrip currentUniqueId={currentUniqueId} onSelect={select} onFocusInside={hideControls} />
              </TVFocusGuideView>
            </>
          ) : (
            <EpisodesStrip currentUniqueId={currentUniqueId} onSelect={select} onFocusInside={hideControls} />
          )}
        </Animated.View>
      </GestureDetector>
    </>
  );
};

const styles = StyleSheet.create({
  scrim: { backgroundColor: 'rgba(0,0,0,0.35)' },
  panel: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 36, paddingBottom: 16 },
  tvPanel: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    paddingTop: 28,
    backgroundColor: TV_PANEL_COLOR,
  },
  tvEdge: { position: 'absolute', top: 0, bottom: 0, left: -TV_PANEL_EDGE, width: TV_PANEL_EDGE },
  tvContent: { flex: 1 },
  list: { height: THUMBNAIL_HEIGHT + TITLE_HEIGHT },
  listContent: { paddingHorizontal: 16 },
  tvList: { flex: 1 },
  tvListContent: { paddingHorizontal: 14, paddingTop: 4, paddingBottom: 24 },
});
