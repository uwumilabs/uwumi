import React, { useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import type { SliderProps } from 'react-native-video-toolkit';
import { NativeSlider } from '@/components/native/slider/NativeSlider';
import { SeekPreview } from './SeekPreview';

// Where the native track starts and ends inside the slider: Compose's track begins after half its thumb
const TRACK_INSET = Platform.OS === 'android' ? 10 : 2;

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
  const max = maximumValue > minimumValue ? maximumValue : minimumValue + 1;
  const isProgress = variant === 'progress';

  const slider = (
    <NativeSlider
      value={value}
      min={minimumValue}
      max={max}
      width={isProgress ? '100%' : (width ?? '100%')}
      colors={colors}
      testID={isProgress ? 'watch-seek-bar' : 'watch-volume'}
      onValueChange={(v) => {
        lastValue.current = v;
        if (isProgress) setDragTime(v);
        onValueChange(v);
      }}
      onSlidingStart={onSlidingStart}
      onSlidingEnd={() => {
        setDragTime(null);
        onSlidingComplete?.(lastValue.current);
      }}
    />
  );

  if (!isProgress) return slider;
  // The remote scrubs on TV without dragging the thumb
  const previewTime = dragTime ?? (scrubbing ? (scrubTime ?? value) : null);
  const span = max - minimumValue;
  return (
    <View style={{ width: width ?? '100%' }}>
      <SeekPreview time={previewTime} duration={max} />
      {slider}
      {maximumValue > minimumValue && segments?.length ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: TRACK_INSET, right: TRACK_INSET, top: 0, bottom: 0 }}>
          {segments.map(({ start, end }) => (
            <View
              key={`${start}-${end}`}
              style={{
                position: 'absolute',
                left: `${((start - minimumValue) / span) * 100}%`,
                width: `${((end - start) / span) * 100}%`,
                top: '50%',
                height: 4,
                marginTop: -2,
                borderRadius: 2,
                backgroundColor: colors?.segment ?? 'rgba(255, 255, 255, 0.55)',
              }}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
};
