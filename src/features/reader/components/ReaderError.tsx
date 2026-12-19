import React, { useState } from 'react';
import { ActivityIndicator } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { onlineManager } from '@tanstack/react-query';
import type { IMangaChapter } from 'react-native-consumet/core';
import { Button } from '@/components/ui/Button';
import { ErrorState, ListEmptyState } from '@/components/ui/ListEmptyState';
import { type ChapterSource, useChapterFallback } from '@/api/mangaQueries';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { isTV, requestTVFocus } from '@/utils/tv';
import { motionStyles } from '@/utils/motion';

interface ReaderErrorProps {
  id: string;
  provider: string;
  providerName: string;
  chapter?: IMangaChapter;
  /** The pages' error; none when the source listed no pages */
  error: Error | null;
  onRetry: () => void;
  onUseSource: (source: ChapterSource) => void;
}

/**
 * A chapter its source couldn't give: what went wrong, worded by describeError (its own text behind Details), and in
 * the same card the next source that has the chapter and loads it, found in the background. Offline, another source
 * can't help, so only Try again is offered.
 */
export const ReaderError = ({ id, provider, providerName, chapter, error, onRetry, onUseSource }: ReaderErrorProps) => {
  const theme = useCurrentTheme();
  const online = onlineManager.isOnline();
  const fallback = useChapterFallback({ id, provider, chapter, enabled: online });
  const source = fallback.data;
  // It fades in only in place of "Checking sources"; found at once, it comes with the card
  const [foundLater] = useState(!source);
  const reducedMotion = useReducedMotion();

  const actions = [
    source ? (
      // A key of its own, so it mounts enabled: reusing the disabled "Checking sources" button, TV's focus request
      // lands before it can take the focus
      <Animated.View key="other-source" style={foundLater && !reducedMotion ? motionStyles.fadeIn : undefined}>
        <Button
          testID="reader-other-source"
          size="sm"
          // Found after the card showed: TV moves the focus to it rather than mounting it asking for the focus
          ref={(view) => {
            if (isTV) requestTVFocus(view);
          }}
          onPress={() => onUseSource(source)}>
          <Button.Label>{`Read on ${source.name}`}</Button.Label>
        </Button>
      </Animated.View>
    ) : online && fallback.isFetching ? (
      <Button key="source" testID="reader-finding-source" size="sm" variant="outline" isDisabled>
        <ActivityIndicator size="small" color={theme.muted} />
        <Button.Label>Checking sources</Button.Label>
      </Button>
    ) : null,
    error ? (
      <Button
        key="retry"
        testID="reader-retry"
        size="sm"
        variant={source ? 'outline' : 'primary'}
        hasTVPreferredFocus
        onPress={onRetry}>
        <Button.Label>Try again</Button.Label>
      </Button>
    ) : null,
  ].filter(Boolean);

  if (error) {
    return (
      <ErrorState variant="card" error={error} source={providerName} what="this chapter" other="source">
        {actions.length ? actions : undefined}
      </ErrorState>
    );
  }
  return (
    <ListEmptyState
      variant="card"
      icon="document-outline"
      title="This chapter has no pages"
      description={`${providerName} lists no pages for it. Try another source.`}>
      {actions.length ? actions : undefined}
    </ListEmptyState>
  );
};
