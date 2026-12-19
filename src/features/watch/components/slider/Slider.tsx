import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import type { SliderProps } from 'react-native-video-toolkit';
import { NativeSlider } from '@/components/native/slider/NativeSlider';
import { SeekPreview } from './SeekPreview';

export const Slider = ({
  variant,
  value,
  minimumValue,
  maximumValue,
  onValueChange,
  onSlidingStart,
  onSlidingComplete,
  width,
  colors,
  segments,
  scrubbing,
  scrubTime,
}: SliderProps) => {
  const lastValue = useRef(value);
  // Where the thumb is while it's dragged, for the seek preview
  const [dragTime, setDragTime] = useState<number | null>(null);
  // Duration is 0 until the video loads; keep the native `min...max` range non-empty.
  const loaded = maximumValue > minimumValue;
  const max = loaded ? maximumValue : minimumValue + 1;
  const isProgress = variant === 'progress';

  const slider = (
    <NativeSlider
      value={value}
      min={minimumValue}
      max={max}
      width={isProgress ? '100%' : (width ?? '100%')}
      colors={colors}
      segments={loaded ? segments : undefined}
      testID={isProgress ? 'watch-seek-bar' : 'watch-volume'}
      onValueChange={(v) => {
        lastValue.current = v;
        if (isProgress) setDragTime(v);
        onValueChange(v);
      }}
      onSlidingStart={() => {
        // A touch that ends without moving the thumb seeks to where it is, not to an earlier drag's end
        lastValue.current = value;
        onSlidingStart?.();
      }}
      onSlidingEnd={() => {
        setDragTime(null);
        onSlidingComplete?.(lastValue.current);
      }}
    />
  );

  if (!isProgress) return slider;
  // The remote scrubs on TV without dragging the thumb
  const previewTime = dragTime ?? (scrubbing ? (scrubTime ?? value) : null);
  return (
    <View style={{ width: width ?? '100%' }}>
      <SeekPreview time={previewTime} duration={max} />
      {slider}
    </View>
  );
};
