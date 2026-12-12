import { useMemo } from 'react';
import { create } from 'zustand';
import type { ExtensionManifest } from 'react-native-consumet/core';
import { storage } from '@/lib/MMKV';
import { MediaType } from '@/constants/types';
import { IS_PLAY_BUILD } from '@/constants/config';
import { installedExtensions, useExtensionStore } from './useExtensionStore';

export interface Provider {
  name: string;
  value: string;
  subbed?: boolean;
  dubbed?: boolean;
}

type ProviderGroups = Record<MediaType, Provider[]>;

const groupProviders = (installed: ExtensionManifest[]): ProviderGroups => ({
  [MediaType.ANIME]: installed
    .filter((ext) => ext.category === 'anime')
    .map((ext) => ({ name: ext.name, value: ext.id, subbed: ext.subbed, dubbed: ext.dubbed })),
  [MediaType.MANGA]: installed
    .filter((ext) => ext.category === 'manga')
    .map((ext) => ({ name: ext.name, value: ext.id })),
  [MediaType.MOVIE]: installed
    .filter((ext) => ext.category === 'movies')
    .map((ext) => ({ name: ext.name, value: ext.id })),
});

export const getProviders = (): ProviderGroups => groupProviders(installedExtensions(useExtensionStore.getState()));

/** getProviders, again whenever the registry or the installed extensions change */
export const useProviders = (): ProviderGroups => {
  const registry = useExtensionStore((state) => state.registry);
  const installed = useExtensionStore((state) => state.installed);
  return useMemo(() => groupProviders(installedExtensions({ registry, installed })), [registry, installed]);
};

// What GitHub builds used before anything was chosen, which users who never changed it still rely on (the manga
// source they read with is installed from these). Play builds name no extension; the first installed is used.
const DEFAULT_PROVIDERS: Partial<Record<MediaType, string>> =
  process.env.EXPO_PUBLIC_DISTRIBUTION === 'play' || IS_PLAY_BUILD
    ? {}
    : { [MediaType.ANIME]: 'anikoto', [MediaType.MANGA]: 'mangapill', [MediaType.MOVIE]: 'vegamovies' };

// A stored choice or a default can name an extension that isn't installed (the defaults predate
// extensions), so fall back to the first one that is
const pickProvider = (available: Provider[], mediaType: MediaType, preferred?: string | null): string => {
  if (preferred && available.some((provider) => provider.value === preferred)) return preferred;
  return available[0]?.value ?? preferred ?? DEFAULT_PROVIDERS[mediaType] ?? '';
};

interface ProviderState {
  providers: Partial<Record<MediaType, string>>;
  setProvider: (mediaType: MediaType, provider: string) => void;
}

const STORAGE_KEY = 'mediaProviders';

const getInitialProviders = () => {
  const stored = storage.getString(STORAGE_KEY);
  return stored ? JSON.parse(stored) : DEFAULT_PROVIDERS;
};

export const useProviderStore = create<ProviderState>((set) => ({
  providers: getInitialProviders(),
  setProvider: (mediaType, provider) =>
    set((state) => {
      const providers = { ...state.providers, [mediaType]: provider };
      storage.set(STORAGE_KEY, JSON.stringify(providers));
      return { providers };
    }),
}));

/** The provider to fetch with: the user's choice if it's still installed, else the first installed one. */
export const useActiveProvider = (mediaType: MediaType): string => {
  const stored = useProviderStore((state) => state.providers[mediaType]);
  const providers = useProviders();
  return useMemo(() => pickProvider(providers[mediaType] ?? [], mediaType, stored), [providers, mediaType, stored]);
};

export const useProviderName = (mediaType: MediaType, provider: string) =>
  useProviders()[mediaType]?.find(({ value }) => value === provider)?.name ?? provider;

interface ProviderSelectionState {
  /** Anime: play the dub. For the session, like the player's own choices */
  dub: boolean;
  setDub: (dub: boolean) => void;
}

export const useProviderSelectionStore = create<ProviderSelectionState>((set) => ({
  dub: false,
  setDub: (dub) => set({ dub }),
}));
