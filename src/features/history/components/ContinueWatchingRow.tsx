import {
  continueWatchingEpisodeLabel,
  continueWatchingHref,
  continueWatchingInfoHref,
  mangaInfoHref,
  mangaPageLabel,
  mangaProgressHref,
  useMangaHistory,
  useEntryProgress,
  useWatchHistory,
  type MangaHistoryEntry,
} from '@/features/history/hooks/useHistory';
import React, { memo, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { useShownWindowDimensions } from '@/hooks/useShownWindowDimensions';
import { CardRow, ROW, rowCardWidth } from '@/components/tv/TVRow';
import { useToast } from '@/components/ui/heroui';
import { showUndoToast } from '@/components/ui/UndoToast';
import { isMovieType } from '@/utils/media';
import { MediaType } from '@/constants/types';
import { isTV } from '@/utils/tv';
import { ContinueWatchingEntry, useContinueWatchingStore } from '@/stores/useContinueWatchingStore';
import { resumePage, useMangaProgressStore } from '@/stores/useMangaProgressStore';
import { useWatchProgressStore } from '@/stores/useWatchProgressStore';
import { Image } from '@/components/ui/Image';
import { Progress } from '@/components/native/progress/Progress';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { HUYStack } from '@/components/ui/ui-primitives';
import { ContextMenu, type CardPressProps, type MenuAction } from '@/components/native/context-menu/ContextMenu';

const CARDS_PER_SCREEN = isTV ? 3.5 : 1.6;
const THUMBNAIL_ASPECT = 9 / 16;
const CAPTION_HEIGHT = 46;

interface HistoryCardProps extends CardPressProps {
  testID: string;
  width: number;
  /** Width over height */
  aspectRatio: number;
  image?: string;
  /** Shows a progress bar when set */
  percent?: number;
  title: string;
  caption?: string;
  accessibilityHint: string;
}

const HistoryCard = ({ width, aspectRatio, image, percent, title, caption, ...pressProps }: HistoryCardProps) => {
  // Fills the wrapper rather than `width`, so on TV it sits inside the focus ring's border instead of covering it
  const picture = (
    <View className="overflow-hidden rounded-xl bg-default" style={{ width: '100%', aspectRatio }}>
      <Image source={image} style={{ width: '100%', height: '100%' }} />
      {percent !== undefined && <Progress className="absolute inset-x-0 bottom-0" value={percent} />}
    </View>
  );
  const details = (
    <HUYStack className="pt-1.5">
      <Text className="text-[15px] font-semibold text-foreground" numberOfLines={1}>
        {title}
      </Text>
      {!!caption && (
        <Text className="text-[13px] text-muted" numberOfLines={1}>
          {caption}
        </Text>
      )}
    </HUYStack>
  );

  // TV: only the picture takes focus, so the ring and scale wrap it and the text stays below
  // iOS's menu Link marks the card a link; it's a button like the other cards
  return isTV ? (
    <View style={{ width }}>
      <TVFocusWrapper {...pressProps} focusBorderRadius={12} accessibilityLabel={title}>
        {picture}
      </TVFocusWrapper>
      {details}
    </View>
  ) : (
    <TVFocusWrapper {...pressProps} role="button" style={{ width }}>
      {picture}
      {details}
    </TVFocusWrapper>
  );
};

interface ContinueWatchingCardProps {
  entry: ContinueWatchingEntry;
  width: number;
  /** TV: focused when the screen opens */
  preferredFocus?: boolean;
  onFocus?: ContinueWatchingFocus;
}

/** TV: a Continue watching card took the D-pad focus */
export type ContinueWatchingFocus = (
  entry: ContinueWatchingEntry,
  progress: { isCompleted: boolean; minutesLeft: number | null },
) => void;

const ContinueWatchingCard = memo(({ entry, width, preferredFocus, onFocus }: ContinueWatchingCardProps) => {
  const { isCompleted, percent, minutesLeft } = useEntryProgress(entry.uniqueId);
  const remove = useContinueWatchingStore((state) => state.remove);
  const restore = useContinueWatchingStore((state) => state.restore);
  const toggleWatched = useWatchProgressStore((state) => state.toggleWatched);
  const { toast } = useToast();
  const { title: episodeTitle, poster } = entry.watchParams;
  const episodeLabel = continueWatchingEpisodeLabel(entry);
  const showTitle = entry.showTitle || episodeTitle || '';

  // "EP 3 · Black Guardian", or how long is left when the episode has no title of its own
  const detail =
    episodeTitle && episodeTitle !== entry.showTitle ? episodeTitle : minutesLeft ? `${minutesLeft}m left` : undefined;
  const caption = isCompleted ? 'Watched · next episode' : [episodeLabel, detail].filter(Boolean).join(' · ');

  const actions: MenuAction[] = [
    ...(isCompleted
      ? []
      : [
          {
            label: isMovieType(entry.watchParams.type) ? 'Resume' : `Play ${episodeLabel}`,
            icon: 'play.fill' as const,
            onPress: () => router.push(continueWatchingHref(entry, false)),
          },
        ]),
    { label: 'Go to show', icon: 'info.circle', onPress: () => router.push(continueWatchingInfoHref(entry)) },
    ...(isCompleted
      ? []
      : [{ label: 'Mark as watched', icon: 'checkmark' as const, onPress: () => toggleWatched(entry.uniqueId) }]),
    {
      label: 'Remove',
      icon: 'trash',
      destructive: true,
      onPress: () => {
        const index = useContinueWatchingStore.getState().entries.findIndex(({ key }) => key === entry.key);
        remove(entry.key);
        showUndoToast(toast, `Removed ${showTitle || 'it'}`, () => restore(entry, Math.max(index, 0)));
      },
    },
  ];

  return (
    <ContextMenu
      href={continueWatchingHref(entry, isCompleted)}
      actions={actions}
      title={showTitle}
      testID="continue-watching-menu">
      {(press) => (
        <HistoryCard
          testID="continue-watching-card"
          width={width}
          aspectRatio={1 / THUMBNAIL_ASPECT}
          image={poster || entry.showImage}
          percent={percent}
          title={showTitle}
          caption={caption}
          {...press}
          hasTVPreferredFocus={press.hasTVPreferredFocus || preferredFocus}
          onFocus={() => {
            press.onFocus?.();
            onFocus?.(entry, { isCompleted, minutesLeft });
          }}
          accessibilityHint="Long press for more actions"
        />
      )}
    </ContextMenu>
  );
});
ContinueWatchingCard.displayName = 'ContinueWatchingCard';

/** The latest episode of each show watched on this media type, most recent first, that's left to continue */
export const useContinueWatchingItems = (mediaType: MediaType) => {
  const history = useWatchHistory(mediaType);
  // Only which entries are finished, so the progress saves while watching don't re-render the row
  const finishedKey = useWatchProgressStore((state) =>
    history
      .filter((entry) => state.progresses[entry.uniqueId]?.isCompleted)
      .map((entry) => entry.uniqueId)
      .join('|'),
  );
  // Nothing left to continue after a finished movie or an anime's last episode
  return useMemo(() => {
    const finished = new Set(finishedKey.split('|'));
    return history
      .filter(
        (entry) =>
          !(finished.has(entry.uniqueId) && (isMovieType(entry.watchParams.type) || entry.hasNextEpisode === false)),
      )
      .slice(0, ROW.maxItems);
  }, [history, finishedKey]);
};

/** The Continue watching row; hidden when there's nothing to continue. On TV its first card takes the first focus */
export const ContinueWatchingRow = memo(
  ({ mediaType, onItemFocus }: { mediaType: MediaType; onItemFocus?: ContinueWatchingFocus }) => {
    const items = useContinueWatchingItems(mediaType);
    // TV's first focus waits for the row to be drawn: FlashList replaces the cells of its first pass
    const [drawn, setDrawn] = useState(false);
    const { width: screenWidth } = useShownWindowDimensions();
    const cardWidth = rowCardWidth(screenWidth, CARDS_PER_SCREEN);
    if (items.length === 0) return null;

    return (
      <CardRow<ContinueWatchingEntry>
        testID="continue-watching-row"
        title="Continue watching"
        cardHeight={cardWidth * THUMBNAIL_ASPECT + CAPTION_HEIGHT}
        items={items}
        keyExtractor={(entry) => entry.key}
        onLoad={isTV ? () => setDrawn(true) : undefined}
        renderItem={(entry, index) => (
          <ContinueWatchingCard
            entry={entry}
            width={cardWidth}
            preferredFocus={drawn && index === 0}
            onFocus={onItemFocus}
          />
        )}
      />
    );
  },
);
ContinueWatchingRow.displayName = 'ContinueWatchingRow';

// Manga covers are portrait, so more of them fit across
const MANGA_CARDS_PER_SCREEN = isTV ? 6.5 : 3.2;
const COVER_ASPECT = 3 / 2;

const ContinueReadingCard = memo(({ entry, width }: { entry: MangaHistoryEntry; width: number }) => {
  const hide = useMangaProgressStore((state) => state.hide);
  const unhide = useMangaProgressStore((state) => state.unhide);
  const { toast } = useToast();
  const { progress } = entry;
  const page = resumePage(progress, progress.lastChapterId);
  const percent = page > 1 && progress.pageCount ? (page / progress.pageCount) * 100 : 0;
  const title = progress.title ?? '';

  const actions: MenuAction[] = [
    { label: 'Continue reading', icon: 'book.fill', onPress: () => router.push(mangaProgressHref(entry)) },
    { label: 'Go to manga', icon: 'info.circle', onPress: () => router.push(mangaInfoHref(entry)) },
    {
      label: 'Remove',
      icon: 'trash',
      destructive: true,
      onPress: () => {
        hide(entry.key);
        showUndoToast(toast, `Removed ${title || 'it'}`, () => unhide(entry.key));
      },
    },
  ];

  return (
    <ContextMenu href={mangaProgressHref(entry)} actions={actions} title={title} testID="continue-reading-menu">
      {(press) => (
        <HistoryCard
          testID="continue-reading-card"
          width={width}
          aspectRatio={1 / COVER_ASPECT}
          image={progress.image}
          percent={percent > 0 ? percent : undefined}
          title={title}
          caption={mangaPageLabel(progress) ?? progress.lastChapterTitle}
          {...press}
          accessibilityHint="Long press for more actions"
        />
      )}
    </ContextMenu>
  );
});
ContinueReadingCard.displayName = 'ContinueReadingCard';

/** The manga home's row: each manga's last chapter, opening at the page it was left on. Hidden when there are none. */
export const ContinueReadingRow = memo(() => {
  const history = useMangaHistory();
  const { width: screenWidth } = useShownWindowDimensions();
  const cardWidth = rowCardWidth(screenWidth, MANGA_CARDS_PER_SCREEN);
  const items = history.slice(0, ROW.maxItems);

  if (items.length === 0) return null;

  return (
    <CardRow<MangaHistoryEntry>
      testID="continue-reading-row"
      title="Continue reading"
      cardHeight={cardWidth * COVER_ASPECT + CAPTION_HEIGHT}
      items={items}
      keyExtractor={(entry) => entry.key}
      renderItem={(entry) => <ContinueReadingCard entry={entry} width={cardWidth} />}
    />
  );
});
ContinueReadingRow.displayName = 'ContinueReadingRow';
