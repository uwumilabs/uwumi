import React from 'react';
import { Host, Menu, Picker, Text } from '@expo/ui/swift-ui';
import {
  accessibilityIdentifier,
  buttonStyle,
  contentShape,
  controlSize,
  font,
  menuIndicator,
  padding,
  pickerStyle,
  shapes,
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
        label={
          look === 'link' ? (
            // Android's text button: 13 sp, padded to a 48 pt target. Padding the label is what grows the tap area
            <Text
              modifiers={[
                font({ size: 13 }),
                padding({ horizontal: 12, vertical: 15 }),
                contentShape(shapes.rectangle()),
              ]}>
              {chipLabel(options, value)}
            </Text>
          ) : (
            chipLabel(options, value)
          )
        }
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
