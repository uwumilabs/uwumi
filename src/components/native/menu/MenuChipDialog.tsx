import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ChoiceDialog, choiceLabel, type ChoiceOption } from '@/components/ui/ChoiceDialog';

export interface MenuChipProps<T> {
  /** The dialog's title on TV */
  title: string;
  options: ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** `chip` (default): a filled chip. `link`: just the chosen option and an arrow, as text (the info page's source) */
  look?: 'chip' | 'link';
  testID?: string;
}

/** A chip showing the chosen option ("Any year ▾"); a tap lists the options */
export const chipLabel = <T,>(options: ChoiceOption<T>[], value: T) =>
  `${choiceLabel(options, value) ?? String(value)} ▾`;

/** The chip as the app's button, its options in the app's dialog: TV's, where native menus show focus only faintly */
export const MenuChipDialog = <T,>({ title, options, value, onChange, look = 'chip', testID }: MenuChipProps<T>) => {
  const [open, setOpen] = useState(false);
  // Closing the dialog drops the D-pad focus at the top of the screen; it goes back to the chip instead
  const [refocus, setRefocus] = useState(false);
  return (
    <>
      <Button
        testID={testID}
        size="sm"
        variant={look === 'link' ? 'ghost' : 'outline'}
        hasTVPreferredFocus={refocus}
        onFocus={() => setRefocus(false)}
        onPress={() => setOpen(true)}>
        <Button.Label>{chipLabel(options, value)}</Button.Label>
      </Button>
      <ChoiceDialog
        open={open}
        onOpenChange={(isOpen) => {
          setOpen(isOpen);
          if (!isOpen) setRefocus(true);
        }}
        title={title}
        options={options}
        value={value}
        onChange={onChange}
      />
    </>
  );
};
