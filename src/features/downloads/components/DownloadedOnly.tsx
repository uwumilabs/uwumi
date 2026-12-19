import React, { ReactNode } from 'react';
import { Text } from 'react-native';
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated';
import { Button } from '@/components/ui/Button';
import { ListEmptyState } from '@/components/ui/ListEmptyState';
import { IoniconsIcon } from '@/components/ui/Icons';
import { HUXStack } from '@/components/ui/ui-primitives';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { dropIn, liftOut } from '@/utils/motion';

/** At the top of a screen "Downloaded only" filters (History, Favorites): says it's on, with a way to turn it off */
export const DownloadedOnlyBanner = () => {
  const downloadedOnly = usePreferencesStore((state) => state.downloadedOnly);
  const setDownloadedOnly = usePreferencesStore((state) => state.setDownloadedOnly);
  const theme = useCurrentTheme();
  return (
    // Not as the screen opens with it on: only when it's turned on or off in place
    <LayoutAnimationConfig skipEntering>
      {downloadedOnly && (
        <Animated.View entering={dropIn} exiting={liftOut}>
          <HUXStack
            testID="downloaded-only-banner"
            className="mx-4 mt-3 h-12 items-center gap-2.5 rounded-[14px] bg-accent/12 pl-3.5 pr-1">
            <IoniconsIcon name="download-outline" size={18} color={theme.accent} />
            <Text className="flex-1 text-sm text-foreground">Downloaded only is on</Text>
            <Button
              testID="downloaded-only-turn-off"
              size="sm"
              variant="ghost"
              onPress={() => setDownloadedOnly(false)}>
              <Button.Label className="font-bold text-accent">Turn off</Button.Label>
            </Button>
          </HUXStack>
        </Animated.View>
      )}
    </LayoutAnimationConfig>
  );
};

/**
 * The empty state of a list "Downloaded only" filters, so an empty History or Favorites doesn't look like lost data.
 * `empty` is the list's own empty state, shown while the filter is off; `hidden` says what the filter hides
 * ("You've watched 23 shows").
 */
export const DownloadedOnlyEmpty = ({ empty, hidden }: { empty: ReactNode; hidden?: string }) => {
  const downloadedOnly = usePreferencesStore((state) => state.downloadedOnly);
  const setDownloadedOnly = usePreferencesStore((state) => state.setDownloadedOnly);
  if (!downloadedOnly) return empty;
  return (
    <ListEmptyState
      testID="downloaded-only-empty"
      title="Nothing downloaded here"
      description={`${hidden ? `${hidden}, but none of them are downloaded.` : 'Nothing here has a finished download.'} Turn off Downloaded only to see them.`}>
      <Button testID="downloaded-only-off" size="sm" hasTVPreferredFocus onPress={() => setDownloadedOnly(false)}>
        <Button.Label>Show everything</Button.Label>
      </Button>
    </ListEmptyState>
  );
};
