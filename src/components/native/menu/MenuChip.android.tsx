import React, { useState } from 'react';
import { Keyboard } from 'react-native';
import { AssistChip, DropdownMenu, DropdownMenuItem, Host, Text } from '@expo/ui/jetpack-compose';
import { testID as testTag } from '@expo/ui/jetpack-compose/modifiers';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { isTV } from '@/utils/tv';
import { chipLabel, MenuChipDialog, type MenuChipProps } from './MenuChipDialog';

export type { MenuChipProps } from './MenuChipDialog';

/** Material's assist chip opening a dropdown menu; TV keeps the app's button and dialog, which show focus */
export const MenuChip = <T,>(props: MenuChipProps<T>) =>
  isTV ? <MenuChipDialog {...props} /> : <ComposeMenuChip {...props} />;

const ComposeMenuChip = <T,>({ options, value, onChange, testID }: MenuChipProps<T>) => {
  const theme = useCurrentTheme();
  const [open, setOpen] = useState(false);
  return (
    <Host matchContents>
      <DropdownMenu expanded={open} onDismissRequest={() => setOpen(false)} color={theme.overlay}>
        <DropdownMenu.Trigger>
          <AssistChip
            onClick={() => {
              // The popup takes the window's focus, and closing it would hand it back to a text field with its keyboard
              Keyboard.dismiss();
              setOpen(true);
            }}
            colors={{ containerColor: theme.segment, labelColor: theme.foreground }}
            border={{ width: 0 }}
            modifiers={testID ? [testTag(testID)] : undefined}>
            <AssistChip.Label>
              <Text>{chipLabel(options, value)}</Text>
            </AssistChip.Label>
          </AssistChip>
        </DropdownMenu.Trigger>
        <DropdownMenu.Items>
          {options.map((option) => (
            <DropdownMenuItem
              key={String(option.value)}
              modifiers={testID ? [testTag(`${testID}-option`)] : undefined}
              elementColors={{ textColor: option.value === value ? theme.accent : theme.foreground }}
              onClick={() => {
                setOpen(false);
                onChange(option.value);
              }}>
              <DropdownMenuItem.Text>
                <Text>{option.label}</Text>
              </DropdownMenuItem.Text>
            </DropdownMenuItem>
          ))}
        </DropdownMenu.Items>
      </DropdownMenu>
    </Host>
  );
};
