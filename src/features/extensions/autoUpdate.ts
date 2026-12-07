import { onlineManager } from '@tanstack/react-query';
import { storage } from '@/lib/MMKV';
import { MediaType } from '@/constants/types';
import {
  installedExtensions,
  isOfficialRepository,
  repositoryOf,
  updateAvailable,
  useExtensionStore,
} from '@/stores/useExtensionStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useProviderStore } from '@/stores/useProviderStore';

// A repository changes when a provider fix ships, rarely more than daily
const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;
const MANGA_MOVED_KEY = 'mangaSourceInstalled';

/**
 * Manga sources were built in before they came from repositories. Once uwumi's own repository lists the one someone
 * read with, install it for them (they already have extensions: a first run is the first-run sheet's), so the
 * reader keeps working. Only from uwumi's own: code from another repository is installed only when they choose it.
 */
const installSavedMangaSource = async () => {
  if (storage.getBoolean(MANGA_MOVED_KEY)) return;
  const { installed, installExtension } = useExtensionStore.getState();
  const saved = useProviderStore.getState().providers[MediaType.MANGA];
  if (!saved || !isOfficialRepository(repositoryOf(saved))) return;
  storage.set(MANGA_MOVED_KEY, true);
  const hasManga = installedExtensions(useExtensionStore.getState()).some(({ category }) => category === 'manga');
  if (Object.keys(installed).length && !hasManga) await installExtension(saved);
};

let running: Promise<void> | null = null;

/** Installs every update the repositories have, one after another; an update that fails waits for the next check */
const installUpdates = async () => {
  const { registry, installed, installExtension } = useExtensionStore.getState();
  for (const extension of installedExtensions({ registry, installed })) {
    if (updateAvailable(extension, installed)) await installExtension(extension.id);
  }
};

/**
 * Checks the repositories for new versions, at most every few hours unless `force` (pull to refresh), and installs them
 * when Update automatically is on. Safe to call again while a check runs.
 */
export const checkExtensionUpdates = ({ force = false } = {}) => {
  running ??= (async () => {
    // The least recently checked repository decides
    const checkedAt = Math.min(
      ...useExtensionStore.getState().repositories.map(({ updatedAt }) => Date.parse(updatedAt ?? '') || 0),
    );
    if (force || (Date.now() - checkedAt > CHECK_EVERY_MS && onlineManager.isOnline())) {
      await useExtensionStore.getState().refreshRepositories();
    }
    await installSavedMangaSource();
    if (usePreferencesStore.getState().autoUpdateExtensions) await installUpdates();
  })().finally(() => {
    running = null;
  });
  return running;
};
