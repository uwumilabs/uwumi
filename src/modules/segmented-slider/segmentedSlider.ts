import type React from 'react';
import type { ProcessedColorValue, ViewProps } from 'react-native';
import { requireNativeView, requireOptionalNativeModule } from 'expo';

export interface SegmentedSliderProps extends ViewProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Values where the track is cut, such as where an intro begins and ends */
  cuts?: number[];
  activeColor: ProcessedColorValue | null | undefined;
  inactiveColor: ProcessedColorValue | null | undefined;
  rtl?: boolean;
  disabled?: boolean;
  /** The slider's own accessibility identifier, which e2e tests select */
  identifier: string;
  onValueChange: (event: { nativeEvent: { value: number } }) => void;
  onSlidingStart?: () => void;
  onSlidingEnd: () => void;
}

/** SegmentedSliderModule.swift beside this file. iOS only, and missing from iOS builds made before it. */
export const segmentedSliderAvailable = requireOptionalNativeModule('SegmentedSliderModule') != null;

export const SegmentedSlider: React.ComponentType<SegmentedSliderProps> = segmentedSliderAvailable
  ? requireNativeView('SegmentedSliderModule')
  : () => null;
