import React, { createContext, useCallback, useContext, useState } from 'react';
import { Platform } from 'react-native';
import { choiceLabel, type ChoiceOption } from './ChoiceDialog';
import { RadioDialog } from '@/components/native/radio-dialog/RadioDialog';
import { isTV } from '@/utils/tv';
import { List as NativeList, type ListItemProps } from '@/components/native/list/List';

interface Choice<T> {
  title: string;
  options: ChoiceOption<T>[];
  value: T;
  // Method syntax, so a row's Choice<T> can open as a Choice<unknown>
  onChange(value: T): void;
}

const OpenChoiceContext = createContext<((choice: Choice<unknown>) => void) | null>(null);

/**
 * The dialog for the `ChoiceRow`s inside it (Android and TV; iOS rows open a native menu). The rows sit in a native
 * list's host, which can't hold the dialog's views, so it renders here, beside the screen's content.
 */
export const ChoiceRowHost = ({ children }: { children: React.ReactNode }) => {
  const [choice, setChoice] = useState<Choice<unknown> | null>(null);
  const [open, setOpen] = useState(false);
  const openChoice = useCallback((next: Choice<unknown>) => {
    setChoice(next);
    setOpen(true);
  }, []);
  return (
    <OpenChoiceContext.Provider value={openChoice}>
      {children}
      {choice && <RadioDialog open={open} onOpenChange={setOpen} {...choice} />}
    </OpenChoiceContext.Provider>
  );
};

export interface ChoiceRowProps<T> extends Choice<T>, Pick<ListItemProps, 'testID' | 'disabled' | 'info' | 'icon'> {
  /** In place of the picked option's label */
  description?: string;
}

/**
 * A pick-one setting as each platform shows it: on iOS a row opening a native menu of the options; on Android a row
 * showing the picked option that opens Material's radio dialog; on TV the app's dialog
 */
export const ChoiceRow = <T,>({ title, options, value, onChange, description, ...item }: ChoiceRowProps<T>) => {
  const openChoice = useContext(OpenChoiceContext);
  if (!openChoice) throw new Error('ChoiceRow needs a ChoiceRowHost around it');
  if (Platform.OS === 'ios' && !isTV) {
    return (
      <NativeList.Item
        {...item}
        title={title}
        // The row's end already shows the picked option
        description={description === choiceLabel(options, value) ? undefined : description}
        choice={{ options, value, onChange: (picked) => onChange(picked as T) }}
      />
    );
  }
  return (
    <NativeList.Item
      {...item}
      title={title}
      description={description ?? choiceLabel(options, value)}
      onPress={() => openChoice({ title, options, value, onChange })}
    />
  );
};
