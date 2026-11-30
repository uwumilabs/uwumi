// Shared by DownloadList.android/ios; it can't live in DownloadList.tsx, which those files would resolve back to themselves
import type React from 'react';
import type { DownloadGroup } from '@/features/downloads/model';
import { isTV } from '@/utils/tv';

export interface DownloadListProps {
  groups: DownloadGroup[];
  /** RN content above the groups: the storage bar */
  header: React.ReactElement;
  /** The empty state's button */
  onBrowse: () => void;
}

/** The rows' layout on both platforms, from the Downloads board */
export const ROW = {
  paddingHorizontal: 12,
  paddingVertical: 10,
  gap: 12,
  thumbnailWidth: 88,
  thumbnailHeight: 50,
  thumbnailRadius: 8,
  titleSize: 15,
  detailSize: 12,
  endSize: 36,
} as const;

/** A show's header above its rows; larger on TV, for the distance */
export const GROUP = isTV
  ? { posterWidth: 40, posterHeight: 56, posterRadius: 8, titleSize: 20, summarySize: 15 }
  : { posterWidth: 30, posterHeight: 42, posterRadius: 6, titleSize: 16, summarySize: 12 };

export const EMPTY = {
  title: 'No downloads yet',
  description: isTV
    ? 'On a show’s page, hold OK on an episode and choose Download. Downloads play here without a connection.'
    : 'On a show’s page, select episodes and tap Download. Downloads play here without a connection.',
  action: 'Go to Continue watching',
};
