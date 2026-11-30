import React from 'react';
import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import type { MenuAction } from '@/components/native/context-menu/MenuDialog';
import { MENU_ICONS } from '@/components/native/context-menu/menuIcons';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';

const icon = (name: keyof typeof MENU_ICONS) =>
  Platform.OS === 'ios' ? MENU_ICONS[name].ios : MENU_ICONS[name].android;

/**
 * A ⋯ button at the end of the screen's native header, listing the screen's actions: UIKit's menu on iOS, Material's
 * dropdown on Android. TV shows the actions in the page instead: the header can't take the focus there.
 */
export const HeaderMenu = ({ actions, label = 'More actions' }: { actions: MenuAction[]; label?: string }) => {
  const theme = useCurrentTheme();
  // Android's menu fills with the toolbar's background, which would also fill the ⋯ button without a container colour
  const colors =
    Platform.OS === 'android'
      ? { backgroundColor: theme.overlay, buttonContainerColor: 'transparent', tintColor: theme.foreground }
      : {};
  return (
    <Stack.Toolbar placement="right" {...colors}>
      <Stack.Toolbar.Menu icon={icon('more')} accessibilityLabel={label}>
        {actions.map((action) => (
          <Stack.Toolbar.MenuAction
            key={action.label}
            icon={icon(action.icon)}
            destructive={action.destructive}
            onPress={action.onPress}>
            {action.label}
          </Stack.Toolbar.MenuAction>
        ))}
      </Stack.Toolbar.Menu>
    </Stack.Toolbar>
  );
};
