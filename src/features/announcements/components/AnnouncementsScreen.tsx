import { useFocusEffect } from 'expo-router';
import React, { useCallback } from 'react';
import { ActivityIndicator, ScrollView } from 'react-native';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { ErrorState, ListEmptyState } from '@/components/ui/ListEmptyState';
import { ThemedRefreshControl } from '@/components/ui/ThemedRefreshControl';
import { ThemedView } from '@/components/ui/ui-primitives';
import { useShownAnnouncements } from '@/features/announcements/hooks/useShownAnnouncements';
import { useAnnouncementStore } from '@/features/announcements/stores/useAnnouncementStore';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { queryError } from '@/utils/errors';
import { isTV } from '@/utils/tv';
import { AnnouncementCard } from './AnnouncementCard';

/** More › Announcements: every post for this install, newest first; the ones on screen count as read */
export const AnnouncementsScreen = () => {
  const theme = useCurrentTheme();
  const { announcements, query } = useShownAnnouncements();
  const error = queryError(query);
  const shown = announcements.map(({ id }) => id);
  useFocusEffect(useCallback(() => useAnnouncementStore.getState().markSeen(shown), [shown]));
  return (
    <ThemedView testID="announcements-screen">
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, gap: 12, padding: 12 }}
        refreshControl={
          isTV ? undefined : (
            <ThemedRefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} />
          )
        }>
        {announcements.map((post) =>
          // TV: a card takes the focus only so the remote can scroll the list
          isTV ? (
            <TVFocusWrapper key={post.id} focusScale={1} focusBorderRadius={24}>
              <AnnouncementCard announcement={post} />
            </TVFocusWrapper>
          ) : (
            <AnnouncementCard key={post.id} announcement={post} />
          ),
        )}
        {!announcements.length &&
          (query.isLoading ? (
            <ActivityIndicator className="flex-1" color={theme.accent} />
          ) : error ? (
            <ErrorState error={error} what="announcements" />
          ) : (
            <ListEmptyState
              icon="megaphone-outline"
              title="No announcements"
              description="News about uwumi shows here."
            />
          ))}
      </ScrollView>
    </ThemedView>
  );
};
