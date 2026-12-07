import { type QueryClient, type QueryObserverResult, useQueries, useQueryClient } from '@tanstack/react-query';
import type { IMovieInfo, MediaFormat, TvType } from 'react-native-consumet/core';
import { animeEpisodesQuery, moviesEpisodesQuery } from '@/api/infoQueries';
import { mangaChaptersQuery } from '@/api/mangaQueries';
import { MediaType } from '@/constants/types';
import type { EpisodeContext } from '@/utils/episodes';

export interface ExtensionStatus {
  text: string;
  tone: 'found' | 'failed' | 'unknown';
}

const listQuery = (queryClient: QueryClient, context: EpisodeContext, provider: string) =>
  context.mediaType === MediaType.MOVIE
    ? moviesEpisodesQuery(queryClient, context.id, context.type as MediaFormat | TvType, provider)
    : context.mediaType === MediaType.MANGA
      ? mangaChaptersQuery(queryClient, context.id, provider)
      : animeEpisodesQuery(context.id, provider);

const statusOf = (result: QueryObserverResult<unknown[] | IMovieInfo>, noun: string): ExtensionStatus => {
  if (result.status === 'error') return { text: "Couldn't connect last time", tone: 'failed' };
  if (result.status !== 'success') {
    return result.fetchStatus === 'fetching'
      ? { text: 'Checking…', tone: 'unknown' }
      : { text: 'Not checked yet', tone: 'unknown' };
  }
  const data = result.data;
  if (Array.isArray(data)) {
    return data.length
      ? { text: `Found · ${data.length.toLocaleString()} ${noun}`, tone: 'found' }
      : { text: 'Not found', tone: 'failed' };
  }
  return data?.providerId ? { text: 'Found', tone: 'found' } : { text: 'Not found', tone: 'failed' };
};

/**
 * Whether each extension (or built-in manga source) has the show, from what its list answered this session. It fetches
 * nothing itself (disabled) but watches those queries, so a status changes as its answer comes in. Each watcher carries
 * the list's own options: an observer's options become the query's, and a retry of the list's fetch runs them
 */
export const useExtensionStatuses = (context: EpisodeContext, providers: string[]): Record<string, ExtensionStatus> => {
  const queryClient = useQueryClient();
  const noun = context.mediaType === MediaType.MANGA ? 'chapters' : 'episodes';
  return useQueries({
    queries: providers.map((provider) => ({ ...listQuery(queryClient, context, provider), enabled: false })),
    combine: (results) =>
      Object.fromEntries(
        results.map((result, index) => [
          providers[index],
          statusOf(result as QueryObserverResult<unknown[] | IMovieInfo>, noun),
        ]),
      ),
  });
};
