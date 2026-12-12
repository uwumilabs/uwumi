import { useMemo } from 'react';
import { useShownWindowDimensions } from './useShownWindowDimensions';
import { isTV } from '@/utils/tv';

interface CardGridDimensions {
  numColumns: number;
  /** Each grid item's width, its padding included */
  itemWidth: number;
  /** The padding around each card */
  itemSpacing: number;
  horizontalPadding: number;
  verticalPadding: number;
  screenWidth: number;
  screenHeight: number;
}

const GRID_CARD_WIDTH = 160;

export function useCardGridDimensions(): CardGridDimensions {
  const { width: screenWidth, height: screenHeight } = useShownWindowDimensions();

  return useMemo(() => {
    if (isTV) {
      const numColumns = 6;
      const horizontalPadding = 48;
      const itemSpacing = 10;
      const itemWidth = (screenWidth - horizontalPadding * 2) / numColumns;

      return {
        numColumns,
        itemWidth,
        itemSpacing,
        horizontalPadding,
        verticalPadding: 16,
        screenWidth,
        screenHeight,
      };
    }

    // Three on a phone; a wider window fits more, each about as wide as a phone's
    const numColumns = Math.max(3, Math.floor(screenWidth / GRID_CARD_WIDTH));
    const horizontalPadding = 8;
    const itemSpacing = 4;
    const itemWidth = (screenWidth - horizontalPadding * 2) / numColumns;

    return {
      numColumns,
      itemWidth,
      itemSpacing,
      horizontalPadding,
      verticalPadding: 4,
      screenWidth,
      screenHeight,
    };
  }, [screenWidth, screenHeight]);
}
