import type React from 'react';

export interface SliderSegment {
  start: number;
  end: number;
}

export interface NativeSliderProps {
  value: number;
  min: number;
  max: number;
  width: number | '100%';
  colors: { thumb: string; active: string; inactive: string };
  testID: string;
  /** Snaps to multiples of this from `min`, such as whole pages; continuous when left out */
  step?: number;
  /** Runs from right to left: `min` at the right end */
  rtl?: boolean;
  disabled?: boolean;
  /** Parts to set apart, such as an intro, in `min...max` units: the track is cut where each begins and ends */
  segments?: SliderSegment[];
  onValueChange: (value: number) => void;
  onSlidingStart?: () => void;
  onSlidingEnd: () => void;
}

// Platforms other than Android and iOS have no native slider
export const NativeSlider: React.FC<NativeSliderProps> = () => null;
