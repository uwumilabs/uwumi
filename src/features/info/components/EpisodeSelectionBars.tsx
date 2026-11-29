import React from 'react';
import { useIsSelecting } from '@/features/info/stores/useEpisodeSelectionStore';
import { SelectionHint } from './SelectionHint';

/**
 * While episodes are selected, the page shows how to select a run of them under the bar. The bar itself (the count,
 * Select all, a way out) and the toolbar are the native header's: `InfoTopBar.android.tsx` and `InfoTopBar.ios.tsx`.
 */
export const EpisodeSelectionBars = ({ headerHeight }: { headerHeight: number }) =>
  useIsSelecting() ? <SelectionHint top={headerHeight} /> : null;
