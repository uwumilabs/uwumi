import { useCallback, useMemo } from 'react';
import { useShowParams } from '@/utils/routes';
import { MediaType } from '@/constants/types';
import { useActiveProvider } from '@/stores/useProviderStore';
import { useAnimeEpisodes, useMediaInfo, useMoviesEpisodes } from '@/api/infoQueries';
import type { IMovieInfo } from 'react-native-consumet/core';
import { useSeasonStore } from '@/stores/useEpisodesStore';
import type { EpisodeContext, EpisodeItem } from '@/utils/episodes';
import { queryError } from '@/utils/errors';
import { isNotOut } from '@/utils/media';

/**
 * The current route's episodes (the selected season's, for TV shows). The episode list, the watch screen's
 * previous/next and the info header all read it through the query cache rather than a copied store.
 */
export function useEpisodeList() {
  const { mediaType, type, id } = useShowParams();
  const providerToUse = useActiveProvider(mediaType);
  const tmdbInfo = useMediaInfo().data as IMovieInfo | undefined;
  // Nothing of a title that isn't out can play: an extension's match is another season or film (AniKoto gave
  // DAN DA DAN Season 3 its Season 2), and a film always gets its one episode, so the extensions aren't asked
  const notOut = isNotOut(tmdbInfo);
  const animeResult = useAnimeEpisodes({
    id,
    provider: providerToUse,
    enabled: mediaType === MediaType.ANIME && !notOut,
  });
  const movieResult = useMoviesEpisodes({
    id,
    type: type!,
    provider: providerToUse,
    enabled: mediaType === MediaType.MOVIE && !notOut,
  });
  const result = mediaType === MediaType.ANIME ? animeResult : movieResult;
  const { refetch } = result;
  const isLoading = !notOut && result.isLoading;
  const error = notOut ? null : queryError(result);
  // A failing provider leaves TMDB's own episodes, without the provider's ids, listed beside its error
  const movieInfo =
    mediaType === MediaType.MOVIE && !notOut ? (movieResult.data ?? (error ? tmdbInfo : undefined)) : undefined;

  const showKey = `${mediaType}-${id}`;
  const storedSeason = useSeasonStore((state) => state.seasons[showKey] ?? 0);
  const setSeasonForShow = useSeasonStore((state) => state.setSeason);
  const setSeason = useCallback((season: number) => setSeasonForShow(showKey, season), [setSeasonForShow, showKey]);

  const movieSeasons = movieInfo?.seasons;
  const activeSeason = movieSeasons && storedSeason >= movieSeasons.length ? 0 : storedSeason;
  const episodes = useMemo<EpisodeItem[]>(() => {
    if (notOut) return [];
    if (mediaType === MediaType.MOVIE) return movieSeasons?.[activeSeason]?.episodes ?? [];
    return animeResult.data ?? [];
  }, [notOut, mediaType, movieSeasons, activeSeason, animeResult.data]);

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
    /** A TV show with more than one season: its episodes go by season ("S2 E3") */
    hasSeasons: (movieSeasons?.length ?? 0) > 1,
    activeSeason,
    setSeason,
    isLoading,
    error: error ?? seasonError,
    refetch,
    notOut,
  };
}
