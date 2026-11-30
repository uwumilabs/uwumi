import React from 'react';
import { View } from 'react-native';
import { Host, Toggle } from '@expo/ui/swift-ui';
import {
  accessibilityIdentifier,
  animation,
  Animation,
  disabled as disabledModifier,
  labelsHidden,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import type { SwitchProps } from './Switch';

/**
 * The app's accent on a SwiftUI toggle when on; off, the system's own grey track, which reads as off (a tinted one
 * read as on). A value that arrives from JS (a row tap) animates like a tap on the switch.
 */
export const toggleModifiers = (theme: ReturnType<typeof useCurrentTheme>, isOn: boolean) => [
  labelsHidden(),
  tint(theme.accent),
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
