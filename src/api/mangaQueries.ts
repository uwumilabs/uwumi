import {
  type QueryClient,
  type UseQueryResult,
  queryOptions,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { META, type IMangaChapter, type IMangaChapterPage, type ITitle } from 'react-native-consumet/core';
import { MediaType } from '@/constants/types';
import { getProviders } from '@/stores/useProviderStore';
import { loadMangaProvider } from '@/stores/useExtensionStore';
import { anilistInfoQuery } from './infoQueries';

/** An AniList manga's chapters on a provider; the info page's list and the reader's previous and next share it */
export const mangaChaptersQuery = (queryClient: QueryClient, id: string, provider: string) =>
  queryOptions<IMangaChapter[]>({
    queryKey: ['manga', 'chapters', id, provider],
    // Matched from the info page's AniList info, so AniList is asked once (it rate-limits)
    queryFn: async () => {
      const info = await queryClient.ensureQueryData(anilistInfoQuery(MediaType.MANGA, id));
      return new META.Anilist.Manga(await loadMangaProvider(provider)).fetchChapters(info.title as ITitle, info.malId);
    },
  });

/**
 * An AniList manga's chapters on a provider, in reading order (first chapter first). Empty when the provider
 * doesn't have the title, or has no readable chapters for it (MangaDex links licensed titles out to the
 * publisher; AsuraScans hides early-access chapters until they unlock).
 */
export function useMangaChapters({ id, provider }: { id: string; provider: string }) {
  const queryClient = useQueryClient();
  return useQuery({ ...mangaChaptersQuery(queryClient, id, provider), enabled: !!id });
}

/** A chapter's pages, numbered from 1, each with the headers its image host needs (when it needs any). */
export const chapterPagesQuery = (provider: string, chapterId: string) =>
  queryOptions<IMangaChapterPage[]>({
    queryKey: ['manga', 'pages', provider, chapterId],
    // Some hosts sign page links for a limited time (MangaHere's expire), so they aren't kept long
    staleTime: 30 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    queryFn: async () => (await loadMangaProvider(provider)).fetchChapterPages(chapterId),
  });

export function useChapterPages({ chapterId, provider }: { chapterId: string; provider: string }) {
  return useQuery({ ...chapterPagesQuery(provider, chapterId), enabled: !!chapterId });
}

const pagesOf = (results: UseQueryResult<IMangaChapterPage[]>[]) => results.map((result) => result.data);

/** Several chapters' pages, in order (undefined until each loads): the long strip runs on into the next chapters */
export function useChaptersPages(provider: string, chapterIds: string[]) {
  return useQueries({
    queries: chapterIds.map((chapterId) => chapterPagesQuery(provider, chapterId)),
    combine: pagesOf,
  });
}

export interface ChapterSource {
  provider: string;
  name: string;
  chapter: IMangaChapter;
  pageCount: number;
}

/**
 * The next source, in the providers' order after `provider`, that has this chapter and returns its pages: for a
 * chapter whose source failed. Null when none does. Each source's chapter list and pages land in the cache, so
 * opening the one found doesn't ask again.
 */
export function useChapterFallback({
  id,
  provider,
  chapter,
  enabled,
}: {
  id: string;
  provider: string;
  chapter?: IMangaChapter;
  enabled: boolean;
}) {
  const queryClient = useQueryClient();
  const number = chapter?.chapterNumber;
  return useQuery<ChapterSource | null>({
    queryKey: ['manga', 'fallback', id, provider, number],
    enabled: enabled && number !== undefined,
    retry: false,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const providers = getProviders()[MediaType.MANGA];
      const at = providers.findIndex(({ value }) => value === provider);
      const others = [...providers.slice(at + 1), ...providers.slice(0, Math.max(at, 0))];
      for (const { value, name } of others) {
        try {
          const chapters = await queryClient.fetchQuery({
            ...mangaChaptersQuery(queryClient, id, value),
            retry: false,
          });
          const match = chapters.find((candidate) => candidate.chapterNumber === number);
          if (!match) continue;
          const pages = await queryClient.fetchQuery({ ...chapterPagesQuery(value, match.id), retry: false });
          if (pages.length) return { provider: value, name, chapter: match, pageCount: pages.length };
        } catch {
          // This source failed too: try the next
        }
      }
      return null;
    },
  });
}
