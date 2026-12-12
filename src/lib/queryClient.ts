import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { persistQueryClientSave, type PersistedClient } from '@tanstack/query-persist-client-core';
import { hydrate, QueryCache, QueryClient, type InfiniteData } from '@tanstack/react-query';
import * as Application from 'expo-application';
import { createMMKV } from 'react-native-mmkv';
import { getStoredOtaVersion } from 'react-native-nitro-ota';
import { queryKind, recordIssue } from '@/stores/useErrorLogStore';

const CACHE_KEY = 'query-cache';
export const PERSIST_MAX_AGE = 24 * 60 * 60 * 1000;
// Each binary and OTA bundle starts empty, so a bundle never reads data shaped by another one
const BUSTER = `${Application.nativeApplicationVersion}+${getStoredOtaVersion() ?? 'embedded'}`;
// Only the home feeds are saved: a launch shows the home rows at once, even offline
const PERSISTED_ROOTS = new Set<unknown>(['feed']);

// Its own instance, so dropping the cache never touches favorites, history or settings
const storage = createMMKV({ id: 'query-cache' });

// A module, not component state, so code outside React (the episode alerts) shares the cache
export const queryClient = new QueryClient({
  // Straight to the log, not console: a warning per failed request would cover the screen in LogBox toasts
  queryCache: new QueryCache({ onError: (error, query) => recordIssue('warn', queryKind(query.queryKey), [error]) }),
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 10 * 60 * 1000,
      gcTime: 60 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      retryDelay: 1000,
      // Offline (lib/network.ts), queries pause rather than run into a timeout, and resume on reconnect. Queries that
      // only read the device set networkMode 'always'
      networkMode: 'online',
    },
  },
});

// Restored synchronously so the first render already has the data; the library's async restore renders every
// persisted query as pending first
const restoreCache = () => {
  const raw = storage.getString(CACHE_KEY);
  if (!raw) return;
  try {
    const saved = JSON.parse(raw) as PersistedClient;
    if (saved.buster === BUSTER && Date.now() - saved.timestamp < PERSIST_MAX_AGE) {
      hydrate(queryClient, saved.clientState);
      return;
    }
  } catch {
    // Unreadable cache: dropped below
  }
  storage.remove(CACHE_KEY);
};

// Browse loads more pages into the same feed; only the first page, which the home row shows, is saved
const firstPageOnly = (client: PersistedClient): PersistedClient => ({
  ...client,
  clientState: {
    ...client.clientState,
    queries: client.clientState.queries.map((query) => {
      const data = query.state.data as InfiniteData<unknown> | undefined;
      return data?.pages?.length && data.pages.length > 1
        ? {
            ...query,
            state: { ...query.state, data: { pages: data.pages.slice(0, 1), pageParams: data.pageParams.slice(0, 1) } },
          }
        : query;
    }),
  },
});

restoreCache();

const persister = createAsyncStoragePersister({
  key: CACHE_KEY,
  storage: {
    getItem: (key) => storage.getString(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => {
      storage.remove(key);
    },
  },
  serialize: (client) => JSON.stringify(firstPageOnly(client)),
});

// Saved when a feed gets new data, rather than on every change anywhere in the cache (info pages, servers, sources)
queryClient.getQueryCache().subscribe((event) => {
  if (event.type !== 'updated' || event.action.type !== 'success' || !PERSISTED_ROOTS.has(event.query.queryKey[0]))
    return;
  persistQueryClientSave({
    queryClient,
    persister,
    buster: BUSTER,
    dehydrateOptions: {
      shouldDehydrateQuery: (query) => query.state.status === 'success' && PERSISTED_ROOTS.has(query.queryKey[0]),
    },
  });
});
