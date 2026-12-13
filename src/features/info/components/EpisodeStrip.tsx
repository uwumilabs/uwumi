import React, { useLayoutEffect, useRef, type ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { progressTrack } from '@/components/native/progress/shared';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Button } from '@/components/ui/Button';
import { TabRow } from '@/components/ui/HorizontalTabs';
import { SearchField } from '@/components/ui/heroui';
import { IoniconsIcon } from '@/components/ui/Icons';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import type { EpisodeItem } from '@/utils/episodes';
import { useRangeWatchedCounts, type EpisodeRange } from '@/features/info/hooks/useEpisodeRanges';

// A chip's width and the gap after it, to scroll the one in view near the end of the row
const RANGE_CHIP_STEP = 96;

/**
 * How much of a chip's range is watched, drawn like `Progress` but in plain views: a native bar per chip mounted 25
 * Compose hosts with the two strips, about 30 ms (dev) each time the chips came back
 */
const ChipProgress = ({ share }: { share: number }) => {
  const theme = useCurrentTheme();
  return (
    <View className="h-1 self-stretch overflow-hidden rounded-full" style={{ backgroundColor: progressTrack(theme) }}>
      <View
        className="h-full rounded-full"
        style={{ width: `${Math.round(Math.min(1, share) * 100)}%`, backgroundColor: theme.accent }}
      />
    </View>
  );
};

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
  const watched = useRangeWatchedCounts(ranges, episodes);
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
            <ChipProgress share={share} />
          </TVFocusWrapper>
        );
      })}
    </ScrollView>
  );
};

export interface EpisodeStripProps {
  tab: 'episodes' | 'about';
  onTabChange: (tab: 'episodes' | 'about') => void;
  /** The episodes listed (a show's season) */
  episodes: EpisodeItem[];
  /** Every episode of the show, for the tab's count; the listed ones by default */
  total?: number;
  /** The first tab's name: "Episodes", or "Chapters" for a manga */
  listLabel?: string;
  /** The episode controls under the tabs, on the Episodes tab */
  controls?: {
    query: string;
    onQueryChange: (query: string) => void;
    /** Return with an episode number jumps to it */
    onQuerySubmit: () => void;
    filtersActive: boolean;
    onOpenFilters: () => void;
    /** The search field's hint */
    searchPlaceholder?: string;
    /** "2008 · 3 of 7 watched", "41 chapters read" */
    progressText: string;
    /** Where the episodes come from, at the end of the progress line */
    source: ReactNode;
    seasons?: { label: string; selected: boolean; onPress: () => void }[];
    /** The search and filter row; a show's seasons are short enough to scroll */
    searchable: boolean;
    ranges?: EpisodeRange[];
    rangeIndex?: number;
    onPickRange?: (range: EpisodeRange) => void;
  };
}

/**
 * The tabs, then on the Episodes tab the search and filter, the watched count and source, and the season and range
 * chips: in the list under the header, and pinned under the bar once the page scrolls past it
 */
export const EpisodeStrip = ({
  tab,
  onTabChange,
  episodes,
  total,
  listLabel = 'Episodes',
  controls,
}: EpisodeStripProps) => {
  const count = total ?? episodes.length;
  const theme = useCurrentTheme();
  // Beside the search field on long lists; at the end of the progress line on short ones, which have no search
  const filterButton = (size: 'field' | 'compact') =>
    controls && (
      <Button
        testID="episode-filter"
        isIconOnly
        variant="secondary"
        // Beside the search: its size, corners and fill, so the two read as one row
        className={size === 'field' ? 'size-12 rounded-field bg-field' : 'size-9 rounded-[10px] bg-surface-tertiary'}
        accessibilityLabel={controls.filtersActive ? 'Filters, some on' : 'Filters'}
        onPress={controls.onOpenFilters}>
        <IoniconsIcon name="filter" size={size === 'field' ? 20 : 17} color={theme.foreground} />
        {controls.filtersActive && (
          <View
            className={`absolute rounded-full bg-accent ${size === 'field' ? 'right-2 top-2 size-2' : 'right-1.5 top-1.5 size-1.5'}`}
          />
        )}
      </Button>
    );
  return (
    <View style={{ backgroundColor: theme.screenBackground }}>
      <View className="border-b border-border/60">
        <TabRow
          testID="info-tabs"
          align="start"
          tabs={[
            {
              key: 'episodes',
              label: listLabel,
              badge: count ? count.toLocaleString() : undefined,
            },
            { key: 'about', label: 'About' },
          ]}
          value={tab}
          onChange={(key) => onTabChange(key as 'episodes' | 'about')}
        />
      </View>
      {controls && (
        <HUYStack className="gap-2 pb-2 pt-2.5">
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
          {controls.searchable && (
            <HUXStack className="gap-2 px-4">
              <SearchField value={controls.query} onChange={controls.onQueryChange} className="flex-1">
                <SearchField.Group>
                  <SearchField.SearchIcon />
                  <SearchField.Input
                    testID="episode-search"
                    placeholder={controls.searchPlaceholder ?? 'Episode number or title'}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="go"
                    onSubmitEditing={controls.onQuerySubmit}
                  />
                  <SearchField.ClearButton />
                </SearchField.Group>
              </SearchField>
              {filterButton('field')}
            </HUXStack>
          )}
          <HUXStack className="min-h-7 items-center justify-between pl-4 pr-1">
            <Text className="text-[13px] text-subtle" style={{ fontVariant: ['tabular-nums'] }}>
              {controls.progressText}
            </Text>
            <HUXStack className="items-center gap-1">
              {controls.source}
              {!controls.searchable && <View className="pr-3">{filterButton('compact')}</View>}
            </HUXStack>
          </HUXStack>
          {!!controls.ranges?.length && controls.onPickRange && (
            <RangeChips
              ranges={controls.ranges}
              episodes={episodes}
              current={controls.rangeIndex ?? 0}
              onPick={controls.onPickRange}
            />
          )}
        </HUYStack>
      )}
    </View>
  );
};
