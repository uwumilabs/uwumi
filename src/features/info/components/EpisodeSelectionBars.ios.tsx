import React from 'react';
import { useIsSelecting } from '@/features/info/stores/useEpisodeSelectionStore';
import { SelectionHint } from './SelectionHint';

/** iOS: the native header and bottom toolbar show the selection (`InfoTopBar.ios.tsx`); the page adds the hint */
export const EpisodeSelectionBars = ({ headerHeight }: { headerHeight: number }) =>
  useIsSelecting() ? <SelectionHint top={headerHeight} /> : null;
