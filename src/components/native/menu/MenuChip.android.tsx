import React, { useState } from 'react';
import { Keyboard } from 'react-native';
import { AssistChip, DropdownMenu, DropdownMenuItem, Host, Text, TextButton } from '@expo/ui/jetpack-compose';
import { testID as testTag } from '@expo/ui/jetpack-compose/modifiers';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { isTV } from '@/utils/tv';
import { chipLabel, MenuChipDialog, type MenuChipProps } from './MenuChipDialog';
import { useMaterialHost } from '@/components/native/materialHost';

export type { MenuChipProps } from './MenuChipDialog';

/** Material's assist chip opening a dropdown menu; TV keeps the app's button and dialog, which show focus */
export const MenuChip = <T,>(props: MenuChipProps<T>) =>
  isTV ? <MenuChipDialog {...props} /> : <ComposeMenuChip {...props} />;

const ComposeMenuChip = <T,>({ options, value, onChange, look = 'chip', testID }: MenuChipProps<T>) => {
  const theme = useCurrentTheme();
  const materialHost = useMaterialHost();
  const [open, setOpen] = useState(false);
  const openMenu = () => {
    // The popup takes the window's focus, and closing it would hand it back to a text field with its keyboard
    Keyboard.dismiss();
    setOpen(true);
  };
  return (
    <Host {...materialHost} matchContents>
      <DropdownMenu expanded={open} onDismissRequest={() => setOpen(false)} color={theme.overlay}>
        <DropdownMenu.Trigger>
          {look === 'link' ? (
            <TextButton onClick={openMenu} modifiers={testID ? [testTag(testID)] : undefined}>
              <Text color={theme.muted} style={{ fontSize: 13 }}>
                {chipLabel(options, value)}
              </Text>
            </TextButton>
          ) : (
            <AssistChip
              onClick={openMenu}
              colors={{ containerColor: theme.segment, labelColor: theme.foreground }}
              border={{ width: 0 }}
              modifiers={testID ? [testTag(testID)] : undefined}>
              <AssistChip.Label>
                <Text>{chipLabel(options, value)}</Text>
              </AssistChip.Label>
            </AssistChip>
          )}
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
