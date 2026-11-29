import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { DropdownMenu, DropdownMenuItem, Host, Icon, Text } from '@expo/ui/jetpack-compose';
import { testID as testTag } from '@expo/ui/jetpack-compose/modifiers';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { haptics } from '@/lib/haptics';
import { isTV } from '@/utils/tv';
import { MenuDialog, type ContextMenuProps } from './MenuDialog';
import { MENU_ICONS } from './menuIcons';
import { useHoldSelect } from './useHoldSelect';

export type { CardPressProps, MenuAction } from './MenuDialog';

/**
 * Material's menu, opened by a long press below the card. Its Compose host mounts only while it's open, so a row of
 * cards doesn't carry one each. TV opens the app's dialog on Hold OK instead, as Compose shows D-pad focus only as a
 * faint ripple.
 */
export const ContextMenu = ({ href, actions, title, testID, children }: ContextMenuProps) => {
  const theme = useCurrentTheme();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const press = () => router.push(href);
  const { returnFocus, ...holdSelect } = useHoldSelect(press, () => setOpen(true));

  if (isTV) {
    return (
      <>
        {children(holdSelect)}
        <MenuDialog
          open={open}
          onClose={() => {
            close();
            returnFocus();
          }}
          title={title}
          actions={actions}
          testID={testID}
        />
      </>
    );
  }

  return (
    <View>
      {children({
        onPress: press,
        onLongPress: () => {
          haptics.medium();
          setOpen(true);
        },
      })}
      {open && (
        // A zero-size anchor at the card's bottom-left corner: the menu drops from there, or rises when there's no room
        <Host matchContents style={{ position: 'absolute', left: 0, bottom: 0 }}>
          <DropdownMenu expanded onDismissRequest={close} color={theme.overlay}>
            <DropdownMenu.Items>
              {actions.map((action) => (
                <DropdownMenuItem
                  key={action.label}
                  modifiers={testID ? [testTag(`${testID}-action`)] : undefined}
                  elementColors={{ textColor: action.destructive ? theme.danger : theme.foreground }}
                  onClick={() => {
                    close();
                    action.onPress();
                  }}>
                  <DropdownMenuItem.LeadingIcon>
                    <Icon
                      source={MENU_ICONS[action.icon].android}
                      size={22}
                      tint={action.destructive ? theme.danger : theme.muted}
                    />
                  </DropdownMenuItem.LeadingIcon>
                  <DropdownMenuItem.Text>
                    <Text style={{ fontSize: 16 }}>{action.label}</Text>
                  </DropdownMenuItem.Text>
                </DropdownMenuItem>
              ))}
            </DropdownMenu.Items>
          </DropdownMenu>
        </Host>
      )}
    </View>
  );
};
