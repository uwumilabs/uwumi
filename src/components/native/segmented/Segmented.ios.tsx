import React from 'react';
import { Host, Picker, Text } from '@expo/ui/swift-ui';
import { accessibilityIdentifier, pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';
import type { SegmentedProps } from './SegmentedTabs';

export type { SegmentedProps } from './SegmentedTabs';

/** SwiftUI's segmented picker, as wide as its container */
export const Segmented = <T,>({ options, value, onChange, testID }: SegmentedProps<T>) => (
  <Host matchContents={{ vertical: true }} style={{ width: '100%' }}>
    <Picker
      selection={options.findIndex((option) => option.value === value)}
      onSelectionChange={(index: number) => {
        const option = options[index];
        if (option) onChange(option.value);
      }}
      modifiers={[pickerStyle('segmented'), ...(testID ? [accessibilityIdentifier(testID)] : [])]}>
      {options.map((option, index) => (
        <Text key={index} modifiers={[tag(index)]}>
          {option.label}
        </Text>
      ))}
    </Picker>
  </Host>
);
