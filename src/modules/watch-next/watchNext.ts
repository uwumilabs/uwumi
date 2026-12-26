import { requireOptionalNativeModule } from 'expo';

/** One show in the row; WatchNextItem.kt describes the fields */
export type WatchNextItem = {
  key: string;
  contentId: string;
  movie: boolean;
  title: string;
  poster?: string;
  link: string;
  lastWatchedAt: number;
} & (
  | { kind: 'next' }
  | {
      kind: 'continue';
      positionMs?: number;
      durationMs?: number;
      episodeTitle?: string;
      seasonNumber?: number;
      episodeNumber?: number;
    }
);

/**
 * Android TV's Watch Next row (WatchNextModule beside this file, Android only). Missing from builds made before it,
 * which an OTA bundle can still run on.
 */
export const watchNextModule = requireOptionalNativeModule<{ sync: (items: WatchNextItem[]) => Promise<void> }>(
  'WatchNextModule',
);
