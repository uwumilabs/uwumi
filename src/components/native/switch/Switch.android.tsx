import React from 'react';
import { View } from 'react-native';
import { Host, Switch as ComposeSwitch } from '@expo/ui/jetpack-compose';
import { testID as testTag } from '@expo/ui/jetpack-compose/modifiers';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import type { SwitchProps } from './Switch';
import { useMaterialHost } from '@/components/native/materialHost';

/**
 * Material 3's switch in the app's colours: an accent track and accent-foreground thumb when on; off, a dark outlined
 * track with a grey thumb, which reads as off (a filled track read as on). Also used by the native list's toggle rows.
 */
export const switchColors = (theme: ReturnType<typeof useCurrentTheme>) => ({
  checkedTrackColor: theme.accent,
  checkedThumbColor: theme.accentForeground,
  checkedBorderColor: theme.accent,
  uncheckedTrackColor: theme.fieldBackground,
  uncheckedThumbColor: theme.subtle,
  uncheckedBorderColor: theme.border,
});

export const Switch: React.FC<SwitchProps> = ({ value, onValueChange, disabled, testID }) => {
  const theme = useCurrentTheme();
  const materialHost = useMaterialHost();
  // Without a handler Compose leaves it unclickable, so it takes no focus either, and taps reach the row
  return (
    <View pointerEvents={onValueChange ? 'auto' : 'none'}>
      <Host {...materialHost} matchContents>
        <ComposeSwitch
          value={value}
          enabled={!disabled}
          onCheckedChange={onValueChange}
          colors={switchColors(theme)}
          modifiers={testID ? [testTag(testID)] : undefined}
        />
      </Host>
    </View>
  );
};
