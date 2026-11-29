import React from 'react';
import { View } from 'react-native';
import { Host, Toggle } from '@expo/ui/swift-ui';
import {
  accessibilityIdentifier,
  animation,
  Animation,
  background,
  disabled as disabledModifier,
  labelsHidden,
  padding,
  shapes,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import type { SwitchProps } from './Switch';

/**
 * The app's colours on a SwiftUI toggle: the accent when on, and when off a capsule of the theme's default colour behind
 * the system's track. The modifiers are the same either way (the capsule just turns clear), so a flip doesn't rebuild
 * the toggle or move it, and a value that arrives from JS (a row tap) animates like a tap on the switch.
 */
export const toggleModifiers = (theme: ReturnType<typeof useCurrentTheme>, isOn: boolean) => [
  labelsHidden(),
  tint(theme.accent),
  // iOS draws the off track about 2 pt past the toggle's frame on the trailing side; the capsule covers it too
  padding({ trailing: 2 }),
  // Clear while on, or it shows at the accent track's edge
  background(isOn ? 'transparent' : theme.default, shapes.capsule()),
  animation(Animation.default, isOn),
];

export const Switch: React.FC<SwitchProps> = ({ value, onValueChange, disabled, testID }) => {
  const theme = useCurrentTheme();
  return (
    <View pointerEvents={onValueChange ? 'auto' : 'none'}>
      <Host matchContents ignoreSafeArea="container">
        <Toggle
          isOn={value}
          onIsOnChange={onValueChange}
          modifiers={[
            ...toggleModifiers(theme, value),
            disabledModifier(!!disabled),
            ...(testID ? [accessibilityIdentifier(testID)] : []),
          ]}
        />
      </Host>
    </View>
  );
};
