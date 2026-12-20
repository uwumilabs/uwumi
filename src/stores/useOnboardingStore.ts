import { create } from 'zustand';
import { storage } from '@/lib/MMKV';
import { useContinueWatchingStore } from './useContinueWatchingStore';
import { useExtensionStore } from './useExtensionStore';
import { useFavoriteStore } from './useFavoriteStore';
import { useMangaProgressStore } from './useMangaProgressStore';
import { useWatchProgressStore } from './useWatchProgressStore';

const DONE_KEY = 'onboardingDone';
// Set by the first-run sheet before setup existed, so a device that answered it keeps its answer
const SOURCES_PICKED_KEY = 'sourcesPicked';
// Home's card offering automatic backups, answered once (turned on, Not now, closed) or asked in setup instead
const BACKUP_CARD_KEY = 'backupCardAnswered';

/**
 * Whether setup opens at launch: never finished, and nothing it would set up is there yet (no repository, history or
 * favorites), so an existing install that updates never sees it. All of it is read from MMKV synchronously.
 */
const needsOnboarding = () =>
  !storage.getBoolean(DONE_KEY) &&
  useExtensionStore.getState().repositories.length === 0 &&
  useContinueWatchingStore.getState().entries.length === 0 &&
  Object.keys(useWatchProgressStore.getState().progresses).length === 0 &&
  useFavoriteStore.getState().favorites.length === 0 &&
  !Object.values(useMangaProgressStore.getState().progress).some((progress) => progress.title && !progress.hidden);

interface OnboardingState {
  /** Setup is on screen: the root stack keeps every other route behind it, and the first-run sheet waits */
  shown: boolean;
  /** Setup was opened again from Settings: Back on its first page goes back to the app rather than leaving it */
  replaying: boolean;
  /** Home's card offering automatic backups was answered, or setup asked the same: it doesn't show */
  backupCardAnswered: boolean;
  setBackupCardAnswered: (answered: boolean) => void;
  /** The extensions were picked or turned down once, in setup or the first-run sheet, so neither offers them again */
  sourcesPicked: boolean;
  markSourcesPicked: () => void;
  /** Setup finished or skipped: the app opens, and setup doesn't come back by itself */
  finish: () => void;
}

export const useOnboardingStore = create<OnboardingState>()((set) => ({
  shown: needsOnboarding(),
  replaying: false,
  sourcesPicked: storage.getBoolean(SOURCES_PICKED_KEY) ?? false,
  backupCardAnswered: storage.getBoolean(BACKUP_CARD_KEY) ?? false,
  setBackupCardAnswered: (answered) => {
    storage.set(BACKUP_CARD_KEY, answered);
    set({ backupCardAnswered: answered });
  },
  markSourcesPicked: () => {
    storage.set(SOURCES_PICKED_KEY, true);
    set({ sourcesPicked: true });
  },
  finish: () => {
    storage.set(DONE_KEY, true);
    set({ shown: false, replaying: false });
  },
}));

/** Forgets that setup ran and that extensions were picked, and shows it again from the start */
export const resetOnboarding = () => {
  storage.remove(DONE_KEY);
  storage.remove(SOURCES_PICKED_KEY);
  useOnboardingStore.setState({ sourcesPicked: false, shown: true });
};

/** Settings' Run setup again: setup takes over again, with what's set up kept */
export const runSetupAgain = () => useOnboardingStore.setState({ shown: true, replaying: true });
