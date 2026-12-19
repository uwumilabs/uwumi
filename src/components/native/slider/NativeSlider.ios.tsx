import React from 'react';
import { processColor, View } from 'react-native';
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
import { SegmentedSlider, segmentedSliderAvailable } from '@/modules/segmented-slider/segmentedSlider';

// UISlider's own height
const SLIDER_HEIGHT = 34;
// The system track's thickness; SwiftUI can't colour its unfilled part, so a capsule behind it does
const TRACK_HEIGHT = 6;
// Where SwiftUI's track starts and ends inside its slider, and its segment marks, lighter than the unplayed track
const TRACK_INSET = 2;
const SEGMENT_MARK = 'rgba(255, 255, 255, 0.55)';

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
  segments,
  onValueChange,
  onSlidingStart,
  onSlidingEnd,
}: NativeSliderProps) => {
  if (segmentedSliderAvailable) {
    return (
      <SegmentedSlider
        style={{ width, height: SLIDER_HEIGHT }}
        value={value}
        min={min}
        max={max}
        step={step}
        cuts={segments?.flatMap(({ start, end }) => [start, end]) ?? []}
        activeColor={processColor(colors.active)}
        inactiveColor={processColor(colors.inactive)}
        rtl={rtl}
        disabled={disabled}
        identifier={testID}
        onValueChange={(event) => onValueChange(event.nativeEvent.value)}
        onSlidingStart={() => onSlidingStart?.()}
        onSlidingEnd={() => onSlidingEnd()}
      />
    );
  }
  // Builds from before SegmentedSliderModule: SwiftUI's slider, with the segments marked over its track. It stays in
  // its wrapper as the segments come and go, so a drag isn't cut short by a remount
  const span = max - min;
  return (
    <View style={{ width }}>
      <Host matchContents={{ vertical: true }} ignoreSafeArea="container" style={{ width: '100%' }}>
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
      {segments?.length ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: TRACK_INSET, right: TRACK_INSET, top: 0, bottom: 0 }}>
          {segments.map(({ start, end }) => (
            <View
              key={`${start}-${end}`}
              style={{
                position: 'absolute',
                left: `${((start - min) / span) * 100}%`,
                width: `${((end - start) / span) * 100}%`,
                top: '50%',
                height: 4,
                marginTop: -2,
                borderRadius: 2,
                backgroundColor: SEGMENT_MARK,
              }}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
};
