import { useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

/**
 * Props for an Android TV scroll view whose rows take the focus. Android scrolls a focused view in only as far as the
 * view itself, so its ring stays cut at the edge: a fading edge is room it leaves, and it fades a cut edge. Only while
 * the content overflows, as Android also fades one that overflows by a rounding pixel.
 */
export const useFadingEdge = (length: number) => {
  const [heights, setHeights] = useState({ view: 0, content: 0 });
  return {
    onLayout: (event: LayoutChangeEvent) => {
      const view = event.nativeEvent.layout.height;
      setHeights((current) => ({ ...current, view }));
    },
    onContentSizeChange: (_width: number, content: number) => setHeights((current) => ({ ...current, content })),
    fadingEdgeLength: heights.content > heights.view + 2 ? length : 0,
  };
};
