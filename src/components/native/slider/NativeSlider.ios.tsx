import React from 'react';
import { Background, Capsule, Host, Slider as SwiftUISlider } from '@expo/ui/swift-ui';
import {
  accessibilityIdentifier,
  disabled as disabledModifier,
  foregroundStyle,
  frame,
  scaleEffect,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import type { NativeSliderProps } from './NativeSlider';

// The system track's thickness; SwiftUI can't colour its unfilled part, so a capsule behind it does
const TRACK_HEIGHT = 6;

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
}: NativeSliderProps) => (
  <Host matchContents={{ vertical: true }} style={{ width }}>
    <Background>
      <Background.Content>
        <Capsule modifiers={[foregroundStyle(colors.inactive), frame({ height: TRACK_HEIGHT })]} />
      </Background.Content>
      <SwiftUISlider
        value={value}
        min={min}
        max={max}
        step={step}
        onValueChange={onValueChange}
        onEditingChanged={(isEditing) => (isEditing ? onSlidingStart?.() : onSlidingEnd())}
        modifiers={[
          tint(colors.active),
          // The host's right-to-left layout direction doesn't reach SwiftUI's slider; a mirror does, and SwiftUI maps
          // the drag through it
          ...(rtl ? [scaleEffect({ x: -1, y: 1 })] : []),
          accessibilityIdentifier(testID),
          ...(disabled ? [disabledModifier(true)] : []),
        ]}
      />
    </Background>
  </Host>
);
