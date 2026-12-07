import React from 'react';
import { Text } from 'react-native';
import { Image } from 'expo-image';
import type { IMangaChapterPage } from 'react-native-consumet/core';
import { Button } from '@/components/ui/Button';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { chapterLabel } from '@/features/reader/pages';
import { useReaderStore } from '@/features/reader/stores/useReaderStore';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { TV_RING_OFFSET, TV_RING_WIDTH } from '@/utils/tv';
import { type TransitionPageProps, useTargetMeta } from './TransitionPage';

interface TransitionPageTVProps extends TransitionPageProps {
  /** The chapter's last page (or first, at its start), shown beside the card so it stays in view */
  edgePage?: IMangaChapterPage;
  pageCount: number;
}

// The remote's place on the card, drawn as the focus ring is: the buttons themselves never take the focus (ReaderMenuTV)
const RING = { outlineWidth: TV_RING_WIDTH, outlineOffset: TV_RING_OFFSET };

/**
 * The TV's page between chapters: the chapter's last page on the left (its first, before it) and, beside it, the
 * next chapter with Read (the remote on it as the card shows, so one press goes on) and All chapters. The long strip
 * gives it the screen's width and its own height.
 */
export const TransitionPageTV = ({
  kind,
  chapter,
  target,
  provider,
  providerName,
  onOpen,
  onAllChapters,
  width,
  height,
  edgePage,
  pageCount,
}: TransitionPageTVProps) => {
  const theme = useCurrentTheme();
  const end = kind === 'end';
  const action = useReaderStore((state) => (state.card === kind ? state.cardAction : null));
  const ring = (on: boolean) => (on ? { ...RING, outlineColor: theme.foreground } : undefined);
  const meta = useTargetMeta(kind, target, provider, providerName);
  const targetLabel = chapterLabel(target);
  const pageWidth = height ? Math.round((height * 390) / 552) : 0;

  return (
    <HUXStack
      testID={end ? 'reader-chapter-end' : 'reader-chapter-start'}
      style={{ width, height }}
      className={height ? 'items-center gap-12 pl-[90px]' : 'justify-center py-16'}>
      {!!height && (
        <HUYStack style={{ width: pageWidth, height }}>
          {edgePage && (
            <Image
              source={{ uri: edgePage.img, headers: edgePage.headerForImage }}
              style={{ flex: 1 }}
              contentFit="contain"
              cachePolicy="memory-disk"
              accessibilityLabel={`Page ${edgePage.page}`}
            />
          )}
          {edgePage && (
            <Text
              className="absolute inset-x-0 bottom-3 text-center text-sm text-subtle"
              style={{ fontVariant: ['tabular-nums'] }}>
              {`Page ${edgePage.page} of ${pageCount}`}
            </Text>
          )}
        </HUYStack>
      )}
      <HUYStack className="w-[350px] gap-3">
        <Text className="text-xs font-bold uppercase tracking-widest text-subtle">
          {`${end ? 'Finished' : 'Start of'} ${chapterLabel(chapter)}`}
        </Text>
        <HUYStack className="gap-1.5 rounded-[18px] bg-surface p-6">
          {target ? (
            <>
              <Text className="text-[13px] text-muted">{end ? 'Next' : 'Previous'}</Text>
              <Text className="text-[28px] font-extrabold text-foreground">{targetLabel}</Text>
              <Text className="text-[13px] text-muted" style={{ fontVariant: ['tabular-nums'] }}>
                {meta}
              </Text>
              <Button
                testID={end ? 'reader-next-chapter' : 'reader-previous-chapter'}
                focusable={false}
                className="mt-3 h-12 self-start rounded-xl px-6"
                style={ring(action === 'read')}
                onPress={() => onOpen(target)}>
                <Button.Label className="text-base font-bold">{`Read ${targetLabel}`}</Button.Label>
              </Button>
            </>
          ) : (
            <>
              <Text className="text-xl font-bold text-foreground">
                {end ? 'No next chapter yet' : 'This is the first chapter'}
              </Text>
              <Text className="text-[13px] text-muted">
                {end ? `${providerName} has nothing after this one.` : `${providerName} has nothing before it.`}
              </Text>
            </>
          )}
        </HUYStack>
        <Button
          testID="reader-all-chapters"
          focusable={false}
          variant="secondary"
          className="h-10 self-start rounded-[10px] bg-foreground/10 px-4"
          style={ring(action === 'all')}
          onPress={onAllChapters}>
          <Button.Label className="text-sm font-semibold text-foreground">All chapters</Button.Label>
        </Button>
      </HUYStack>
    </HUXStack>
  );
};
