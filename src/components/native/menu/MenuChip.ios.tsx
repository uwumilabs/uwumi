import React from 'react';
import { Host, Menu, Picker, Text } from '@expo/ui/swift-ui';
import {
  accessibilityIdentifier,
  buttonStyle,
  controlSize,
  menuIndicator,
  pickerStyle,
  tag,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { chipLabel, type MenuChipProps } from './MenuChipDialog';

export type { MenuChipProps } from './MenuChipDialog';

/** A bordered SwiftUI menu button; its menu checks the chosen option */
export const MenuChip = <T,>({ options, value, onChange, look = 'chip', testID }: MenuChipProps<T>) => {
  const theme = useCurrentTheme();
  return (
    <Host matchContents ignoreSafeArea="container">
      <Menu
        label={chipLabel(options, value)}
        modifiers={[
          buttonStyle(look === 'link' ? 'borderless' : 'bordered'),
          controlSize('small'),
          menuIndicator('hidden'),
          tint(look === 'link' ? theme.muted : theme.foreground),
          ...(testID ? [accessibilityIdentifier(testID)] : []),
        ]}>
        <Picker
          selection={options.findIndex((option) => option.value === value)}
          onSelectionChange={(index: number) => {
            const option = options[index];
            if (option) onChange(option.value);
          }}
          modifiers={[pickerStyle('inline')]}>
          {options.map((option, index) => (
            <Text key={index} modifiers={[tag(index)]}>
              {option.label}
            </Text>
          ))}
        </Picker>
      </Menu>
    </Host>
  );
};
