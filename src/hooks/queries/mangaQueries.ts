import { useQuery, useQueryClient } from '@tanstack/react-query';
import { META, type IMangaChapter, type IMangaChapterPage, type ITitle } from 'react-native-consumet';
import { MediaType } from '@/constants/types';
import { getMangaProvider } from '@/hooks/stores/useProviderStore';
import { anilistInfoQuery } from './infoQueries';

/**
 * An AniList manga's chapters on a provider, in reading order (first chapter first). Empty when the provider
 * doesn't have the title, or has no readable chapters for it (MangaDex links licensed titles out to the
 * publisher; AsuraScans hides early-access chapters until they unlock).
 */
export function useMangaChapters({ id, provider }: { id: string; provider: string }) {
  const queryClient = useQueryClient();
  return useQuery<IMangaChapter[]>({
    queryKey: ['manga', 'chapters', id, provider],
    enabled: !!id,
    // Matched from the info page's AniList info, so AniList is asked once (it rate-limits)
    queryFn: async () => {
      const info = await queryClient.ensureQueryData(anilistInfoQuery(MediaType.MANGA, id));
      return new META.Anilist.Manga(getMangaProvider(provider)).fetchChapters(info.title as ITitle, info.malId);
    },
  });
}

/** A chapter's pages, numbered from 1, each with the headers its image host needs (when it needs any). */
export function useChapterPages({ chapterId, provider }: { chapterId: string; provider: string }) {
  return useQuery<IMangaChapterPage[]>({
    queryKey: ['manga', 'pages', provider, chapterId],
    enabled: !!chapterId,
    // Some hosts sign page links for a limited time (MangaHere's expire), so they aren't kept long
    staleTime: 30 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    queryFn: () => getMangaProvider(provider).fetchChapterPages(chapterId),
  });
}
