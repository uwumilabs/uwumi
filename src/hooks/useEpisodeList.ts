import { useCallback, useMemo } from 'react';
import { useShowParams } from '@/utils/routes';
import { MediaType } from '@/constants/types';
import { useActiveProvider } from '@/stores/useProviderStore';
import { useAnimeEpisodes, useMediaInfo, useMoviesEpisodes } from '@/api/infoQueries';
import type { IMovieInfo } from 'react-native-consumet/core';
import { useSeasonStore } from '@/stores/useEpisodesStore';
import type { EpisodeContext, EpisodeItem } from '@/utils/episodes';
import { queryError } from '@/utils/errors';

/**
 * The current route's episodes (the selected season's, for TV shows). The episode list, the watch screen's
 * previous/next and the info header all read it through the query cache rather than a copied store.
 */
export function useEpisodeList() {
  const { mediaType, type, id } = useShowParams();
  const providerToUse = useActiveProvider(mediaType);
  const animeResult = useAnimeEpisodes({ id, provider: providerToUse, enabled: mediaType === MediaType.ANIME });
  const movieResult = useMoviesEpisodes({
    id,
    type: type!,
    provider: providerToUse,
    enabled: mediaType === MediaType.MOVIE,
  });
  const result = mediaType === MediaType.ANIME ? animeResult : movieResult;
  const { isLoading, refetch } = result;
  const error = queryError(result);
  const tmdbInfo = useMediaInfo().data as IMovieInfo | undefined;
  // A failing provider leaves TMDB's own episodes, without the provider's ids, listed beside its error
  const movieInfo = mediaType === MediaType.MOVIE ? (movieResult.data ?? (error ? tmdbInfo : undefined)) : undefined;

  const showKey = `${mediaType}-${id}`;
  const storedSeason = useSeasonStore((state) => state.seasons[showKey] ?? 0);
  const setSeasonForShow = useSeasonStore((state) => state.setSeason);
  const setSeason = useCallback((season: number) => setSeasonForShow(showKey, season), [setSeasonForShow, showKey]);

  const movieSeasons = movieInfo?.seasons;
  const activeSeason = movieSeasons && storedSeason >= movieSeasons.length ? 0 : storedSeason;
  const episodes = useMemo<EpisodeItem[]>(() => {
    if (mediaType === MediaType.MOVIE) return movieSeasons?.[activeSeason]?.episodes ?? [];
    return animeResult.data ?? [];
  }, [mediaType, movieSeasons, activeSeason, animeResult.data]);

  // TMDB keeps a season that failed to load in its place, without episodes; refetching may fill it
  const seasonError =
    !error && movieSeasons?.[activeSeason]?.failed ? new Error(`TMDB couldn't load season ${activeSeason + 1}`) : null;

  // The movie provider's id for the title, for its server and source calls; unset when it has no match
  const providerMediaId = movieInfo?.providerId;
  const context = useMemo<EpisodeContext>(
    () => ({ mediaType, provider: providerToUse, id, mediaId: providerMediaId, type }),
    [mediaType, providerToUse, id, providerMediaId, type],
  );

  return {
    episodes,
    context,
    movieSeasons,
    activeSeason,
    setSeason,
    isLoading,
    error: error ?? seasonError,
    refetch,
  };
}
