import { onlineManager } from '@tanstack/react-query';
import { installedExtensions, updateAvailable, useExtensionStore } from '@/stores/useExtensionStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';

// The registry changes when a provider fix ships, rarely more than daily
const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;

let running: Promise<void> | null = null;

/** Installs every update the registry has, one after another; an update that fails waits for the next check */
const installUpdates = async () => {
  const { registry, installed, installExtension } = useExtensionStore.getState();
  for (const extension of installedExtensions({ registry, installed })) {
    if (updateAvailable(extension, installed)) await installExtension(extension.id);
  }
};

/**
 * Checks the registry for new versions, at most every few hours unless `force` (pull to refresh), and installs them
 * when Update automatically is on. Safe to call again while a check runs.
 */
export const checkExtensionUpdates = ({ force = false } = {}) => {
  running ??= (async () => {
    const checkedAt = Date.parse(useExtensionStore.getState().registry.updatedAt ?? '') || 0;
    if (force || (Date.now() - checkedAt > CHECK_EVERY_MS && onlineManager.isOnline())) {
      await useExtensionStore.getState().updateRegistry();
    }
    if (usePreferencesStore.getState().autoUpdateExtensions) await installUpdates();
  })().finally(() => {
    running = null;
  });
  return running;
};
