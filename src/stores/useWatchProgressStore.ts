import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from '@/lib/MMKV';
import { usePlayerSettingsStore } from './usePlayerSettingsStore';
import { usePreferencesStore } from './usePreferencesStore';

interface WatchProgress {
  currentTime: number;
  duration: number;
  /** Percent of the episode watched */
  progress: number;
  isCompleted?: boolean;
}

interface WatchProgressState {
  progresses: Record<string, WatchProgress>;
  /**
   * Where playback got to. Not saved in incognito, nor when it's behind the saved point (a rewatch keeps the
   * furthest point); it counts as watched from the player setting's percent on
   */
  savePlayback: (uniqueId: string, currentTime: number, duration: number) => void;
  /** Marks the episode watched, or unwatched when it was; returns whether it's now watched */
  toggleWatched: (uniqueId: string) => boolean;
  /**
   * Marks several episodes watched or unwatched at once (a selection, "up to here"); returns what they were, for
   * `restore` to undo it
   */
  setWatched: (uniqueIds: string[], watched: boolean) => Record<string, WatchProgress | undefined>;
  /** Puts back what `setWatched` returned */
  restore: (previous: Record<string, WatchProgress | undefined>) => void;
  clearAll: () => void;
}

// Saved progress this close to the end counts as finished
const RESTART_TAIL_SECONDS = 10;

/**
 * Where to start an episode: where it was left, or the start once it's watched or nearly over, as resuming at its
 * end would end it at once and roll on to the next. `duration` is the loaded video's, else the saved one
 */
export const resumeAt = (uniqueId: string, duration?: number) => {
  const saved = useWatchProgressStore.getState().progresses[uniqueId];
  const length = duration ?? saved?.duration ?? 0;
  return saved && !saved.isCompleted && saved.currentTime < length - RESTART_TAIL_SECONDS ? saved.currentTime : 0;
};

export const isWatchedPercent = (percent: number) => percent >= usePlayerSettingsStore.getState().watchedPercent;

export const useWatchProgressStore = create<WatchProgressState>()(
  persist(
    (set, get) => ({
      progresses: {},
      savePlayback: (uniqueId, currentTime, duration) => {
        if (usePreferencesStore.getState().incognito || !(duration > 0)) return;
        const saved = get().progresses[uniqueId];
        if (saved && currentTime <= (saved.currentTime ?? 0)) return;
        const progress = (currentTime / duration) * 100;
        set((state) => ({
          progresses: {
            ...state.progresses,
            [uniqueId]: {
              currentTime,
              duration,
              progress,
              isCompleted: isWatchedPercent(progress) || !!saved?.isCompleted,
            },
          },
        }));
      },
      toggleWatched: (uniqueId) => {
        const saved = get().progresses[uniqueId];
        const watched = !saved?.isCompleted;
        const duration = saved?.duration ?? 0;
        set((state) => ({
          progresses: {
            ...state.progresses,
            [uniqueId]: {
              currentTime: watched ? duration : 0,
              duration,
              progress: watched ? 100 : 0,
              isCompleted: watched,
            },
          },
        }));
        return watched;
      },
      setWatched: (uniqueIds, watched) => {
        const { progresses } = get();
        const previous = Object.fromEntries(uniqueIds.map((id) => [id, progresses[id]]));
        const next = { ...progresses };
        for (const id of uniqueIds) {
          const duration = progresses[id]?.duration ?? 0;
          if (watched) next[id] = { currentTime: duration, duration, progress: 100, isCompleted: true };
          else delete next[id];
        }
        set({ progresses: next });
        return previous;
      },
      restore: (previous) =>
        set((state) => {
          const next = { ...state.progresses };
          for (const [id, progress] of Object.entries(previous)) {
            if (progress) next[id] = progress;
            else delete next[id];
          }
          return { progresses: next };
        }),
      clearAll: () => set({ progresses: {} }),
    }),
    {
      name: 'watchProgress',
      storage: persistStorage,
    },
  ),
);
