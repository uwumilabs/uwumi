import { useCallback, useMemo } from 'react';
import { useInfoParams } from '@/utils/routes';
import { useNowPlayingStore } from '@/stores/useEpisodesStore';
import { useWatchProgressStore } from '@/stores/useWatchProgressStore';
import { episodeNumber, episodeSeason, type EpisodeItem } from '@/utils/episodes';
import { comingLabel, isNotOut, type DatedInfo } from '@/utils/media';

/** An episode in the show's order: its season (0 for a show without seasons) and its index in that season */
export interface EpisodeEntry {
  episode: EpisodeItem;
  season: number;
  index: number;
}

interface ContinueTargetOptions {
  episodes: EpisodeItem[];
  /** A TV show's seasons, so "Continue" can point past the season on screen */
  movieSeasons?: { episodes?: EpisodeItem[] }[];
}

/**
 * Where "Continue" points: a shared link's episode, else the episode being watched, else the furthest one with
 * progress, or the one after it once that one is finished. Undefined without progress, or once the last episode is
 * finished.
 */
export const useContinueTarget = ({ episodes, movieSeasons }: ContinueTargetOptions) => {
  const { episode: sharedEpisode, season: sharedSeason } = useInfoParams();
  const currentUniqueId = useNowPlayingStore((state) => state.currentUniqueId);

  const entries = useMemo<EpisodeEntry[]>(() => {
    const seasons: EpisodeItem[][] = movieSeasons ? movieSeasons.map((season) => season.episodes ?? []) : [episodes];
    return seasons.flatMap((seasonEpisodes, season) =>
      seasonEpisodes.map((episode, index) => ({ episode, season, index })),
    );
  }, [movieSeasons, episodes]);

  const continueIndex = useWatchProgressStore(
    useCallback(
      ({ progresses }) => {
        const uniqueIdAt = (index: number) => entries[index].episode.uniqueId as string;
        let index = entries.findIndex(({ episode }) => episode.uniqueId === currentUniqueId);
        if (index < 0) {
          index = entries.length - 1;
          while (index >= 0 && !progresses[uniqueIdAt(index)]) index--;
        }
        if (index < 0) return -1;
        if (!progresses[uniqueIdAt(index)]?.isCompleted) return index;
        return index < entries.length - 1 ? index + 1 : -1;
      },
      [entries, currentUniqueId],
    ),
  );

  const sharedIndex = useMemo(() => {
    if (!sharedEpisode) return -1;
    return entries.findIndex(
      ({ episode, season }) =>
        String(episodeNumber(episode)) === sharedEpisode &&
        (!sharedSeason || String(episodeSeason(episode) ?? season + 1) === sharedSeason),
    );
  }, [sharedEpisode, sharedSeason, entries]);

  const targetIndex = sharedIndex >= 0 ? sharedIndex : continueIndex;
  return {
    target: targetIndex >= 0 ? entries[targetIndex] : undefined,
    /** The target is a shared link's episode, not one being watched */
    isShared: sharedIndex >= 0,
    sharedKey: sharedIndex >= 0 ? `${sharedSeason ?? ''}|${sharedEpisode}` : null,
  };
};

/** "Ep 1176", or "S5 E14" for a TV show's episode */
export const continueLabel = ({ episode, season }: EpisodeEntry, hasSeasons: boolean) =>
  hasSeasons ? `S${season + 1} E${episodeNumber(episode) ?? ''}` : `Ep ${episodeNumber(episode) ?? ''}`;

/** The info page's main button: nothing plays before the title comes out, so then it says when it does */
export const playLabel = ({
  info,
  isMovie,
  minutesLeft,
  target,
  hasSeasons,
  hasEpisodes,
}: {
  info?: DatedInfo;
  isMovie: boolean;
  minutesLeft: number | null;
  target?: EpisodeEntry;
  hasSeasons: boolean;
  hasEpisodes: boolean;
}) => {
  if (isNotOut(info)) return comingLabel(info);
  if (isMovie) return minutesLeft ? 'Resume' : 'Play';
  if (target) return `Continue ${continueLabel(target, hasSeasons)}`;
  return hasEpisodes ? 'Start watching' : 'Play';
};

/** How many of these episodes are watched to the end; a number, so progress saves don't re-render readers */
export const useWatchedCount = (episodes: EpisodeItem[]) =>
  useWatchProgressStore(
    useCallback(
      ({ progresses }) =>
        episodes.reduce((count, { uniqueId }) => count + (uniqueId && progresses[uniqueId]?.isCompleted ? 1 : 0), 0),
      [episodes],
    ),
  );

/** Minutes left in an episode with progress, else null */
export const useMinutesLeft = (uniqueId?: string) =>
  useWatchProgressStore((state) => {
    const progress = uniqueId ? state.progresses[uniqueId] : undefined;
    if (!progress?.duration || progress.isCompleted || !progress.currentTime) return null;
    return Math.max(1, Math.round((progress.duration - progress.currentTime) / 60));
  });
