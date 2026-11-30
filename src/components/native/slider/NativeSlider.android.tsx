import React, { useRef } from 'react';
import { Host, Slider as ComposeSlider } from '@expo/ui/jetpack-compose';
import { testID as testTag } from '@expo/ui/jetpack-compose/modifiers';
import type { NativeSliderProps } from './NativeSlider';
import { useMaterialHost } from '@/components/native/materialHost';

export const NativeSlider = ({
  value,
  min,
  max,
  width,
  colors,
  testID,
  step,
  rtl,
  disabled,
  onValueChange,
  onSlidingStart,
  onSlidingEnd,
}: NativeSliderProps) => {
  const isSliding = useRef(false);
  const materialHost = useMaterialHost();
  // Compose counts the stops between the ends
  const steps = step ? Math.max(0, Math.round((max - min) / step) - 1) : 0;

  return (
    <Host
      {...materialHost}
      matchContents={{ vertical: true }}
      layoutDirection={rtl ? 'rightToLeft' : undefined}
      style={{ width }}>
      <ComposeSlider
        value={value}
        min={min}
        max={max}
        steps={steps}
        enabled={!disabled}
        colors={{
          thumbColor: colors.thumb,
          activeTrackColor: colors.active,
          inactiveTrackColor: colors.inactive,
          // Material marks every stop with a dot; a chapter's pages would cover the track in them
          activeTickColor: 'transparent',
          inactiveTickColor: 'transparent',
        }}
        modifiers={[testTag(testID)]}
        onValueChange={(v) => {
          // Compose only reports when a drag ends, so the first change of a drag marks its start.
          if (!isSliding.current) {
            isSliding.current = true;
            onSlidingStart?.();
          }
          onValueChange(v);
        }}
        onValueChangeFinished={() => {
          isSliding.current = false;
          onSlidingEnd();
        }}
      />
    </Host>
  );
};
