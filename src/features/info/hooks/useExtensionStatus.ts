import { skipToken, useQueries, type QueryObserverResult } from '@tanstack/react-query';
import type { IMovieInfo } from 'react-native-consumet';
import { MediaType } from '@/constants/types';
import type { EpisodeContext } from '@/utils/episodes';

export interface ExtensionStatus {
  text: string;
  tone: 'found' | 'failed' | 'unknown';
}

const listKey = (context: EpisodeContext, provider: string) =>
  context.mediaType === MediaType.MOVIE
    ? ['tmdb', 'episodes', context.id, context.type, provider]
    : context.mediaType === MediaType.MANGA
      ? ['manga', 'chapters', context.id, provider]
      : ['anime', 'episodes', context.id, provider];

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
 * Whether each extension (or built-in manga source) has the show, from what its list answered this session. It fetches nothing itself
 * (`skipToken`) but watches those queries, so a status changes as its answer comes in.
 */
export const useExtensionStatuses = (context: EpisodeContext, providers: string[]): Record<string, ExtensionStatus> => {
  const noun = context.mediaType === MediaType.MANGA ? 'chapters' : 'episodes';
  return useQueries({
    queries: providers.map((provider) => ({
      queryKey: listKey(context, provider),
      queryFn: skipToken as never,
    })),
    combine: (results) =>
      Object.fromEntries(
        results.map((result, index) => [
          providers[index],
          statusOf(result as QueryObserverResult<unknown[] | IMovieInfo>, noun),
        ]),
      ),
  });
};
