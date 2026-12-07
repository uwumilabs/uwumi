import { Image } from 'expo-image';
import type { QueryClient } from '@tanstack/react-query';
import type { IMangaChapter, IMangaChapterPage } from 'react-native-consumet/core';
import { chapterPagesQuery } from '@/api/mangaQueries';

/** One chapter's pages in the reader's list, between the chapter's start and its end card */
export type ReaderItem =
  | { kind: 'start'; chapterId: string }
  | { kind: 'page'; chapterId: string; page: IMangaChapterPage; number: number; count: number }
  | { kind: 'end'; chapterId: string };

export interface ChapterSection {
  chapterId: string;
  pages: IMangaChapterPage[];
}

/**
 * The list the reader scrolls: the first chapter's start, then each chapter's pages and end card (the long strip
 * runs on from one chapter into the next). Right to left lays it out reversed, so it starts at the right-hand end.
 */
export const readerItems = (sections: ChapterSection[], rtl: boolean) => {
  const items: ReaderItem[] = sections.length ? [{ kind: 'start', chapterId: sections[0].chapterId }] : [];
  for (const { chapterId, pages } of sections) {
    pages.forEach((page, index) =>
      items.push({ kind: 'page', chapterId, page, number: index + 1, count: pages.length }),
    );
    items.push({ kind: 'end', chapterId });
  }
  return rtl ? items.reverse() : items;
};

export const readerItemKey = (item: ReaderItem) =>
  item.kind === 'page' ? `${item.chapterId}-${item.page.page}-${item.page.img}` : `${item.kind}-${item.chapterId}`;

/** "Chapter 42" when the chapter has a number, else its own title */
export const chapterLabel = (chapter?: IMangaChapter) =>
  chapter?.chapterNumber !== undefined ? `Chapter ${chapter.chapterNumber}` : chapter?.title?.trim() || 'Chapter';

// Pages download this far ahead of the one being read, so turning to them doesn't wait on the network. A long-strip
// page is taller than FlashList's draw distance, so without this each one only starts loading as it scrolls in.
const DOWNLOAD_AHEAD = 4;
// The nearest of them are decoded too, into the memory cache, so a page turn draws at once
const DECODE_AHEAD = 2;

/**
 * Fetches the pages after `index` (0-based: the page on screen) ahead of the reader. The nearest are decoded into
 * memory; the rest only downloaded, so a long chapter doesn't hold decoded pages it isn't showing. A page that fails
 * here loads, and reports its error, when it's shown.
 */
export const prefetchAhead = (pages: IMangaChapterPage[], index: number, done: Map<string, 'disk' | 'memory'>) => {
  pages.slice(index + 1, index + 1 + DOWNLOAD_AHEAD).forEach(({ img, headerForImage }, ahead) => {
    const cachePolicy = ahead < DECODE_AHEAD ? 'memory-disk' : 'disk';
    const before = done.get(img);
    if (before === 'memory' || (before === 'disk' && cachePolicy === 'disk')) return;
    done.set(img, cachePolicy === 'disk' ? 'disk' : 'memory');
    Image.prefetch(img, { headers: headerForImage, cachePolicy }).catch(() => {});
  });
};

// The next chapter's first pages, fetched while this one is read so it opens at once
const NEXT_CHAPTER_PAGES = 3;

/** Loads the next chapter's page list and downloads its first pages; the end card shows when it's ready */
export const prefetchChapter = (queryClient: QueryClient, provider: string, chapterId: string) =>
  queryClient
    .fetchQuery(chapterPagesQuery(provider, chapterId))
    .then((pages) =>
      Promise.all(
        pages
          .slice(0, NEXT_CHAPTER_PAGES)
          .map(({ img, headerForImage }) => Image.prefetch(img, { headers: headerForImage, cachePolicy: 'disk' })),
      ),
    )
    .catch(() => {});
