import React from 'react';
import { Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { List as NativeList } from '@/components/native/list/List';
import { HUXStack } from '@/components/ui/ui-primitives';
import type { MediaType } from '@/constants/types';
import { useRecentSearchesStore } from '@/stores/useRecentSearchesStore';

const EMPTY: string[] = [];

/** The media type's recent searches, most recent first; nothing when there are none */
export const RecentSearches = ({ mediaType, onPick }: { mediaType: MediaType; onPick: (query: string) => void }) => {
  const recent = useRecentSearchesStore((state) => state.recent[mediaType] ?? EMPTY);
  const removeRecentSearch = useRecentSearchesStore((state) => state.removeRecentSearch);
  const clearRecentSearches = useRecentSearchesStore((state) => state.clearRecentSearches);
  if (recent.length === 0) return null;

  return (
    <View testID="recent-searches" className="gap-1 px-4">
      <HUXStack className="items-center justify-between">
        <Text className="text-xs font-semibold uppercase tracking-wider text-subtle">Recent</Text>
        <Button testID="search-clear-recent" variant="ghost" size="sm" onPress={() => clearRecentSearches(mediaType)}>
          <Button.Label className="text-accent">Clear all</Button.Label>
        </Button>
      </HUXStack>
      <NativeList>
        {recent.map((item) => (
          <NativeList.Item
            key={item}
            testID="recent-search"
            icon="time-outline"
            title={item}
            onPress={() => onPick(item)}
            chevron={false}
            action={{
              icon: 'close',
              label: `Remove ${item} from recent searches`,
              onPress: () => removeRecentSearch(mediaType, item),
            }}
          />
        ))}
      </NativeList>
    </View>
  );
};
