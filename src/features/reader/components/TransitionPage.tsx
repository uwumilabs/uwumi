import React from 'react';
import { Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import type { IMangaChapter } from 'react-native-consumet';
import { Button } from '@/components/ui/Button';
import { HUYStack } from '@/components/ui/ui-primitives';
import { chapterPagesQuery } from '@/api/mangaQueries';
import { chapterLabel } from '@/features/reader/pages';

export interface TransitionPageProps {
  kind: 'start' | 'end';
  /** The chapter this card starts or finishes */
  chapter?: IMangaChapter;
  /** The chapter before it, or after it */
  target?: IMangaChapter;
  provider: string;
  providerName: string;
  onOpen: (chapter: IMangaChapter) => void;
  onAllChapters: () => void;
  /** The long strip runs on into the next chapter, so scrolling on starts it */
  flows?: boolean;
  width: number;
  /** Paged: the card fills a page; the strip gives it its own height */
  height?: number;
}

/** The target's pages, its source, and whether they're loaded yet: the end card loads the next chapter's */
export const useTargetMeta = (
  kind: 'start' | 'end',
  target: IMangaChapter | undefined,
  provider: string,
  providerName: string,
) => {
  const pages = useQuery({ ...chapterPagesQuery(provider, target?.id ?? ''), enabled: kind === 'end' && !!target });
  const count = pages.data?.length ?? target?.pages;
  const state = pages.data ? 'ready' : pages.isError ? "couldn't load yet" : kind === 'end' ? 'loading…' : undefined;
  return [count ? `${count} pages` : undefined, providerName, state].filter(Boolean).join(' · ');
};

/**
 * The page between two chapters, as Mihon has: after the last page, the next chapter named, loaded while this one was
 * read, and one tap (or in the long strip, more scrolling) away; before the first, the previous one.
 */
export const TransitionPage = ({
  kind,
  chapter,
  target,
  provider,
  providerName,
  onOpen,
  onAllChapters,
  flows,
  width,
  height,
}: TransitionPageProps) => {
  const end = kind === 'end';
  const meta = useTargetMeta(kind, target, provider, providerName);
  const targetLabel = chapterLabel(target);

  return (
    <View
      testID={end ? 'reader-chapter-end' : 'reader-chapter-start'}
      style={{ width, height }}
      className={height ? 'justify-center px-6' : 'px-6 py-12'}>
      <HUYStack className="gap-[18px]">
        <Text className="text-[13px] font-semibold uppercase tracking-wide text-subtle">
          {`${end ? 'Finished' : 'Start of'} ${chapterLabel(chapter)}`}
        </Text>
        <HUYStack className="gap-1.5 rounded-[18px] bg-surface p-[18px]">
          {target ? (
            <>
              <Text className="text-[13px] text-muted">{end ? 'Next' : 'Previous'}</Text>
              <Text className="text-[22px] font-bold text-foreground">{targetLabel}</Text>
              <Text className="text-sm text-muted" style={{ fontVariant: ['tabular-nums'] }}>
                {meta}
              </Text>
              <Button
                testID={end ? 'reader-next-chapter' : 'reader-previous-chapter'}
                variant={end ? 'primary' : 'outline'}
                className="mt-2.5 h-12 rounded-[14px]"
                onPress={() => onOpen(target)}>
                <Button.Label className="text-base font-bold">{`Read ${targetLabel}`}</Button.Label>
              </Button>
            </>
          ) : (
            <>
              <Text className="text-[17px] font-bold text-foreground">
                {end ? 'No next chapter yet' : 'This is the first chapter'}
              </Text>
              <Text className="text-sm text-muted">
                {end ? `${providerName} has nothing after this one.` : `${providerName} has nothing before it.`}
              </Text>
            </>
          )}
        </HUYStack>
        {end && flows && !!target && (
          <Text className="text-sm leading-5 text-muted">{`Keep scrolling to start ${targetLabel}.`}</Text>
        )}
        <Button testID="reader-all-chapters" variant="ghost" className="h-10 self-start px-0" onPress={onAllChapters}>
          <Button.Label className="text-[15px] font-semibold text-accent">All chapters</Button.Label>
        </Button>
      </HUYStack>
    </View>
  );
};
