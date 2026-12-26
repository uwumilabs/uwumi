import { create } from 'zustand';
import { storage } from '@/lib/MMKV';

const SEEN_KEY = 'announcementsSeen';
// Ids of posts long gone from the file would pile up otherwise
const KEEP_SEEN = 200;

const readSeen = (): string[] => {
  try {
    const seen: unknown = JSON.parse(storage.getString(SEEN_KEY) ?? '[]');
    return Array.isArray(seen) ? seen.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
};

/** The announcements read on this device: dismissed on Home, or shown in the list. Backups don't keep it */
export const useAnnouncementStore = create<{ seen: string[]; markSeen: (ids: string[]) => void }>((set, get) => ({
  seen: readSeen(),
  markSeen: (ids) => {
    const fresh = ids.filter((id) => !get().seen.includes(id));
    if (!fresh.length) return;
    const seen = [...get().seen, ...fresh].slice(-KEEP_SEEN);
    storage.set(SEEN_KEY, JSON.stringify(seen));
    set({ seen });
  },
}));
