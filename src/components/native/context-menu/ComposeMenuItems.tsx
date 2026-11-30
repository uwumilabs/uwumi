// Compose only: imported by .android files
import React from 'react';
import { DropdownMenuItem, Icon, Text } from '@expo/ui/jetpack-compose';
import { testID as testTag } from '@expo/ui/jetpack-compose/modifiers';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import type { MenuAction } from './MenuDialog';
import { MENU_ICONS } from './menuIcons';

/** A Material menu's items, each with its Material Symbol; picking one closes the menu first */
export const ComposeMenuItems = ({
  actions,
  onClose,
  testID,
}: {
  actions: MenuAction[];
  onClose: () => void;
  testID?: string;
}) => {
  const theme = useCurrentTheme();
  return actions.map((action) => (
    <DropdownMenuItem
      key={action.label}
      modifiers={testID ? [testTag(`${testID}-action`)] : undefined}
      elementColors={{ textColor: action.destructive ? theme.danger : theme.foreground }}
      onClick={() => {
        onClose();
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
  ));
};
