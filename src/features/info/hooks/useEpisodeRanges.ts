import { useMemo } from 'react';
import { useWatchProgressStore } from '@/stores/useWatchProgressStore';
import { episodeNumber, type EpisodeItem } from '@/utils/episodes';

/** A run of 100 episodes: list indices and its label by episode number ("1101–1180") */
export interface EpisodeRange {
  start: number;
  end: number;
  label: string;
}

// Episodes past this many are split into ranges to jump between
export const RANGE_SIZE = 100;

export const useEpisodeRanges = (episodes: EpisodeItem[]) =>
  useMemo<EpisodeRange[]>(() => {
    if (episodes.length <= RANGE_SIZE) return [];
    const ranges: EpisodeRange[] = [];
    for (let start = 0; start < episodes.length; start += RANGE_SIZE) {
      const end = Math.min(start + RANGE_SIZE, episodes.length) - 1;
      const first = episodeNumber(episodes[start]) ?? start + 1;
      const last = episodeNumber(episodes[end]) ?? end + 1;
      ranges.push({ start, end, label: `${first}–${last}` });
    }
    return ranges;
  }, [episodes]);

/** How many episodes of each range are watched; one string selection, so progress saves re-render only on a change */
export const useRangeWatchedCounts = (ranges: EpisodeRange[], episodes: EpisodeItem[], enabled = true) => {
  const key = useWatchProgressStore((state) =>
    enabled
      ? ranges
          .map(({ start, end }) => {
            let count = 0;
            for (let i = start; i <= end; i++) {
              const id = episodes[i]?.uniqueId;
              if (id && state.progresses[id]?.isCompleted) count++;
            }
            return count;
          })
          .join(',')
      : '',
  );
  return useMemo(() => key.split(',').map((count) => Number(count) || 0), [key]);
};
