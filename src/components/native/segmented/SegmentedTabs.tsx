import React from 'react';
import FocusableTrigger from '@/components/ui/FocusableTrigger';
import { Tabs } from '@/components/ui/heroui';
import type { ChoiceOption } from '@/components/ui/ChoiceDialog';

export interface SegmentedProps<T> {
  options: ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
  testID?: string;
}

/**
 * heroui's tabs as a segmented control, drawn like iOS's: a dark track with a grey pill that slides to the chosen
 * segment. Android's (Material's outlined segments with a check mark don't match the app's look), and TV's, where its
 * triggers show the D-pad focus.
 */
export const SegmentedTabs = <T,>({ options, value, onChange, testID }: SegmentedProps<T>) => {
  // Tabs key their triggers by string; an unset option ("All") becomes "undefined"
  const keyOf = (option: T) => String(option);
  return (
    <Tabs
      testID={testID}
      value={keyOf(value)}
      onValueChange={(key) => {
        const option = options.find((candidate) => keyOf(candidate.value) === key);
        if (option) onChange(option.value);
      }}
      variant="primary"
      className="w-full">
      <Tabs.List className="w-full rounded-full bg-surface p-0.5">
        <Tabs.Indicator className="rounded-full bg-foreground/25" />
        {options.map((option) => (
          <FocusableTrigger
            key={keyOf(option.value)}
            testID={testID && `${testID}-option`}
            value={keyOf(option.value)}
            className="flex-1 py-1.5">
            <Tabs.Label className="text-center text-[13px] font-semibold">{option.label}</Tabs.Label>
          </FocusableTrigger>
        ))}
      </Tabs.List>
    </Tabs>
  );
};
