import { useInfoParams, useShowParams } from '@/utils/routes';
import { infoTitle } from '@/utils/media';
import { TMDB_API_KEY } from '@/constants/config';
import { MediaType } from '@/constants/types';
import { type QueryClient, queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';
import { IAnimeInfo, IMovieInfo, MediaFormat, META, TvType, IMetaAnimeEpisode } from 'react-native-consumet/core';
import { loadAnimeProvider, loadMovieProvider } from '@/stores/useExtensionStore';
import { useTitleLanguage } from '@/hooks/useTitleLanguage';

// TMDB's info alone, without the provider's search and scrape, so the info page shows it as soon as TMDB answers.
// The episode list adds the provider's ids to it.
const tmdbInfoQuery = (id: string, type: MediaFormat | TvType) => ({
  queryKey: ['tmdb', 'info', id, type],
  queryFn: () => new META.TMDB(TMDB_API_KEY).fetchTmdbInfo(id, type),
});

/** AniList's info for an anime or manga; manga chapters are matched from it */
export const anilistInfoQuery = (mediaType: MediaType, id: string) => ({
  queryKey: [mediaType, 'info', id],
  queryFn: async () => (await new META.Anilist().fetchAnilistInfoById(id)) as unknown as IAnimeInfo,
});

/** A show's info if a screen already loaded it, without fetching */
export const cachedMediaInfo = (
  queryClient: QueryClient,
  { mediaType, id, type }: { mediaType: MediaType; id: string; type?: string },
) =>
  queryClient.getQueryData<IAnimeInfo | IMovieInfo>(
    mediaType === MediaType.MOVIE
      ? tmdbInfoQuery(id, type as MediaFormat | TvType).queryKey
      : anilistInfoQuery(mediaType, id).queryKey,
  );

/**
 * The current route's show info. The info page, its episode sheet and the watch screen all read it through the query
 * cache, so the watch screen has it even when resumed from home.
 */
export function useMediaInfo() {
  const { mediaType, id, type } = useShowParams();
  const isMovie = mediaType === MediaType.MOVIE;
  // Neither depends on the provider that plays the title
  return useQuery<IAnimeInfo | IMovieInfo>(isMovie ? tmdbInfoQuery(id, type!) : anilistInfoQuery(mediaType, id));
}

/** The title and poster the info screen shows: the card's until the info loads, as a shared link may carry neither */
export function useShownTitle() {
  const { title, image } = useInfoParams();
  const { data } = useMediaInfo();
  const titleLanguage = useTitleLanguage();
  return { title: title || infoTitle(data, titleLanguage), image: image || data?.image };
}

/** An AniList anime's episodes on a provider */
export const animeEpisodesQuery = (id: string, provider: string) =>
  queryOptions<IMetaAnimeEpisode[]>({
    queryKey: ['anime', 'episodes', id, provider],
    queryFn: async () => new META.Anilist(await loadAnimeProvider(provider)).fetchEpisodesListById(id),
  });

/** The info page's TMDB info, with the provider's ids for its episodes */
export const moviesEpisodesQuery = (
  queryClient: QueryClient,
  id: string,
  type: MediaFormat | TvType,
  provider: string,
) =>
  queryOptions<IMovieInfo>({
    queryKey: ['tmdb', 'episodes', id, type, provider],
    queryFn: async () => {
      const [info, movieProvider] = await Promise.all([
        queryClient.ensureQueryData(tmdbInfoQuery(id, type)),
        loadMovieProvider(provider),
      ]);
      return new META.TMDB(TMDB_API_KEY, movieProvider).matchProviderEpisodes(info);
    },
  });

export function useAnimeEpisodes({
  id,
  provider,
  enabled = true,
}: {
  id: string;
  provider: string;
  enabled?: boolean;
}) {
  return useQuery({ ...animeEpisodesQuery(id, provider), enabled: enabled && !!id });
}

export function useMoviesEpisodes({
  id,
  type,
  provider,
  enabled = true,
}: {
  id: string;
  type: MediaFormat | TvType;
  provider: string;
  enabled?: boolean;
}) {
  const queryClient = useQueryClient();
  return useQuery({ ...moviesEpisodesQuery(queryClient, id, type, provider), enabled: enabled && !!id });
}
