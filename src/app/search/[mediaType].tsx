import React, { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSearchRouteParams } from '@/utils/routes';
import type { SearchFilters } from '@/api/mediaQueries';
import { SearchField } from '@/components/ui/heroui';
import { Button } from '@/components/ui/Button';
import { List as NativeList } from '@/components/native/list/List';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { HUXStack, HUYStack, ThemedView } from '@/components/ui/ui-primitives';
import { IoniconsIcon } from '@/components/ui/Icons';
import { SearchFilterBar } from '@/features/search/components/SearchFilterBar';
import { SearchResults } from '@/features/search/components/SearchResults';
import { mediaTypeLabel } from '@/utils/media';
import { isTV } from '@/utils/tv';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useRecentSearchesStore } from '@/stores/useRecentSearchesStore';
import type { MediaType } from '@/constants/types';

const DEBOUNCE_MS = 400;
const MIN_QUERY_LENGTH = 2;
const NO_FILTERS: SearchFilters = {};

const NO_RECENT: string[] = [];

/** The media type's recent searches, most recent first; nothing when there are none */
const RecentSearches = ({ mediaType, onPick }: { mediaType: MediaType; onPick: (query: string) => void }) => {
  const recent = useRecentSearchesStore((state) => state.recent[mediaType] ?? NO_RECENT);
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

const Search = () => {
  const router = useRouter();
  const { mediaType, query: initialQuery = '' } = useSearchRouteParams();
  const currentTheme = useCurrentTheme();
  const label = mediaTypeLabel(mediaType).toLowerCase();

  const [query, setQuery] = useState(initialQuery);
  // Set by submit or by picking a recent search, so results load without waiting for the debounce
  const [submitted, setSubmitted] = useState<string | null>(initialQuery || null);
  const [filters, setFilters] = useState(NO_FILTERS);
  const debounced = useDebouncedValue(query.trim(), DEBOUNCE_MS);
  const trimmed = query.trim();
  const liveQuery = !trimmed ? '' : (submitted ?? (debounced.length >= MIN_QUERY_LENGTH ? debounced : ''));

  const addRecentSearch = useRecentSearchesStore((state) => state.addRecentSearch);
  const hasRecent = useRecentSearchesStore((state) => !!state.recent[mediaType]?.length);

  const handleChange = useCallback((text: string) => {
    setQuery(text);
    setSubmitted(null);
  }, []);

  const runSearch = useCallback(
    (text: string) => {
      const value = text.trim();
      if (!value) return;
      setQuery(value);
      setSubmitted(value);
      addRecentSearch(mediaType, value);
    },
    [addRecentSearch, mediaType],
  );

  const recent = <RecentSearches mediaType={mediaType} onPick={runSearch} />;

  return (
    <ThemedView testID="search-screen">
      <OfflineBanner />
      <HUXStack className="items-center gap-1 py-2 pl-3 pr-1">
        <SearchField value={query} onChange={handleChange} className="flex-1">
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input
              testID="search-input"
              autoFocus={!initialQuery}
              hasTVPreferredFocus={isTV}
              placeholder={`Search ${label}`}
              autoCapitalize="none"
              autoCorrect={false}
              onSubmitEditing={() => runSearch(query)}
            />
            <SearchField.ClearButton testID="search-clear" />
          </SearchField.Group>
        </SearchField>
        {/* TV leaves with Back */}
        {!isTV && (
          <Button testID="search-cancel" variant="ghost" size="sm" onPress={() => router.back()}>
            <Button.Label className="text-accent">Cancel</Button.Label>
          </Button>
        )}
      </HUXStack>

      {liveQuery ? (
        <View testID="search-list" className="flex-1">
          <SearchFilterBar mediaType={mediaType} filters={filters} onChange={setFilters} />
          <SearchResults
            mediaType={mediaType}
            query={liveQuery}
            filters={filters}
            onOpen={() => addRecentSearch(mediaType, liveQuery)}
            onClearFilters={() => setFilters(NO_FILTERS)}
            offlineExtra={recent}
          />
        </View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerClassName="pt-2 pb-32 gap-1">
          {hasRecent ? (
            recent
          ) : (
            <HUYStack testID="search-hint" className="items-center gap-2 pt-24">
              <IoniconsIcon name="search" size={40} color={currentTheme?.muted} />
              <Text className="text-muted text-base text-center">Search {label} by title</Text>
            </HUYStack>
          )}
        </ScrollView>
      )}
    </ThemedView>
  );
};

export default Search;
