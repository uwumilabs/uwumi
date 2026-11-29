import React, { useLayoutEffect, useRef, type ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Button } from '@/components/ui/Button';
import { TabRow } from '@/components/ui/HorizontalTabs';
import { SearchField } from '@/components/ui/heroui';
import { IoniconsIcon } from '@/components/ui/Icons';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useWatchProgressStore } from '@/stores/useWatchProgressStore';
import type { EpisodeItem } from '@/utils/episodes';

export interface EpisodeRange {
  start: number;
  end: number;
  label: string;
}

// A chip's width and the gap after it, to scroll the one in view near the end of the row
const RANGE_CHIP_STEP = 96;

/** One chip per 100 episodes, the one in view highlighted and scrolled to, each with how much of it is watched */
const RangeChips = ({
  ranges,
  episodes,
  current,
  onPick,
}: {
  ranges: EpisodeRange[];
  episodes: EpisodeItem[];
  current: number;
  onPick: (range: EpisodeRange) => void;
}) => {
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // As a string, so progress saves don't re-render the chips unless a count changes
  const watchedKey = useWatchProgressStore((state) =>
    ranges
      .map(({ start, end }) => {
        let count = 0;
        for (let i = start; i <= end; i++) {
          const id = episodes[i]?.uniqueId;
          if (id && state.progresses[id]?.isCompleted) count++;
        }
        return count;
      })
      .join(','),
  );
  const watched = watchedKey.split(',').map(Number);
  // The native scroll view follows the list's range, as the D-pad or a jump moves it
  useLayoutEffect(() => {
    scrollRef.current?.scrollTo({ x: Math.max(0, current - 1) * RANGE_CHIP_STEP, animated: true });
  }, [current]);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
      contentContainerClassName="gap-2 px-4">
      {ranges.map((range, index) => {
        const selected = index === current;
        const share = (watched[index] ?? 0) / (range.end - range.start + 1);
        return (
          <TVFocusWrapper
            key={range.start}
            testID="episode-range"
            focusScale={1}
            focusBorderRadius={10}
            onPress={() => onPick(range)}
            className={`h-9 justify-center gap-1 rounded-[10px] px-3 ${selected ? 'bg-accent/15' : 'bg-surface-tertiary'}`}>
            <Text className={`text-[13px] ${selected ? 'font-bold text-accent' : 'font-semibold text-subtle'}`}>
              {range.label}
            </Text>
            <View className="h-0.5 overflow-hidden rounded-sm bg-border">
              <View className="h-full bg-accent/70" style={{ width: `${share * 100}%` }} />
            </View>
          </TVFocusWrapper>
        );
      })}
    </ScrollView>
  );
};

export interface EpisodeStripProps {
  tab: 'episodes' | 'about';
  onTabChange: (tab: 'episodes' | 'about') => void;
  episodes: EpisodeItem[];
  /** The episode controls under the tabs, on the Episodes tab */
  controls?: {
    query: string;
    onQueryChange: (query: string) => void;
    /** Return with an episode number jumps to it */
    onQuerySubmit: () => void;
    filtersActive: boolean;
    onOpenFilters: () => void;
    watched: number;
    /** Where the episodes come from, at the end of the "watched" line */
    source: ReactNode;
    seasons?: { label: string; selected: boolean; onPress: () => void }[];
    ranges: EpisodeRange[];
    rangeIndex: number;
    onPickRange: (range: EpisodeRange) => void;
  };
}

/**
 * The tabs, then on the Episodes tab the search and filter, the watched count and source, and the season and range
 * chips: in the list under the header, and pinned under the bar once the page scrolls past it
 */
export const EpisodeStrip = ({ tab, onTabChange, episodes, controls }: EpisodeStripProps) => {
  const theme = useCurrentTheme();
  return (
    <View style={{ backgroundColor: theme.screenBackground }}>
      <View className="border-b border-border/60">
        <TabRow
          testID="info-tabs"
          align="start"
          tabs={[
            {
              key: 'episodes',
              label: 'Episodes',
              badge: episodes.length ? episodes.length.toLocaleString() : undefined,
            },
            { key: 'about', label: 'About' },
          ]}
          value={tab}
          onChange={(key) => onTabChange(key as 'episodes' | 'about')}
        />
      </View>
      {controls && (
        <HUYStack className="gap-2 pb-2 pt-2.5">
          <HUXStack className="gap-2 px-4">
            <SearchField value={controls.query} onChange={controls.onQueryChange} className="flex-1">
              <SearchField.Group>
                <SearchField.SearchIcon />
                <SearchField.Input
                  testID="episode-search"
                  placeholder="Episode number or title"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="go"
                  onSubmitEditing={controls.onQuerySubmit}
                />
                <SearchField.ClearButton />
              </SearchField.Group>
            </SearchField>
            <Button
              testID="episode-filter"
              isIconOnly
              variant="secondary"
              // The search field's size, corners and fill, so the two read as one row
              className="size-12 rounded-field bg-field"
              accessibilityLabel={controls.filtersActive ? 'Filters, some on' : 'Filters'}
              onPress={controls.onOpenFilters}>
              <IoniconsIcon name="filter" size={20} color={theme.foreground} />
              {controls.filtersActive && <View className="absolute right-2 top-2 size-2 rounded-full bg-accent" />}
            </Button>
          </HUXStack>
          <HUXStack className="min-h-7 items-center justify-between pl-4 pr-1">
            <Text className="text-[13px] text-subtle" style={{ fontVariant: ['tabular-nums'] }}>
              {episodes.length
                ? `${controls.watched.toLocaleString()} of ${episodes.length.toLocaleString()} watched`
                : ''}
            </Text>
            {controls.source}
          </HUXStack>
          {!!controls.seasons?.length && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 0 }}
              contentContainerClassName="gap-2 px-4">
              {controls.seasons.map((season) => (
                <TVFocusWrapper
                  key={season.label}
                  testID="episode-season"
                  focusScale={1}
                  focusBorderRadius={10}
                  onPress={season.onPress}
                  className={`h-9 justify-center rounded-[10px] px-3 ${season.selected ? 'bg-accent/15' : 'bg-surface-tertiary'}`}>
                  <Text
                    className={`text-[13px] ${season.selected ? 'font-bold text-accent' : 'font-semibold text-subtle'}`}>
                    {season.label}
                  </Text>
                </TVFocusWrapper>
              ))}
            </ScrollView>
          )}
          {controls.ranges.length > 0 && (
            <RangeChips
              ranges={controls.ranges}
              episodes={episodes}
              current={controls.rangeIndex}
              onPick={controls.onPickRange}
            />
          )}
        </HUYStack>
      )}
    </View>
  );
};
