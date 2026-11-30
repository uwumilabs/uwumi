import React from 'react';
import { Link } from 'expo-router';
import type { ContextMenuProps } from './MenuDialog';
import { MENU_ICONS } from './menuIcons';

export type { CardPressProps, MenuAction } from './MenuDialog';

// UIKit keeps the lifted card until its menu has closed, and expo-router reports no "did close". An action that removes
// the card (Remove, Mark as watched) before then trips Fabric's unmount check (a SIGABRT in debug builds), so actions
// wait for the close animation.
const MENU_CLOSE_MS = 400;

/** UIKit's context menu: a long press lifts the card and lists the actions; a tap follows `href` */
export const ContextMenu = ({ href, actions, children }: ContextMenuProps) => (
  <Link href={href} asChild>
    <Link.Trigger>{children({})}</Link.Trigger>
    <Link.Menu>
      {actions.map((action) => (
        <Link.MenuAction
          key={action.label}
          icon={MENU_ICONS[action.icon].ios}
          destructive={action.destructive}
          onPress={() => setTimeout(action.onPress, MENU_CLOSE_MS)}>
          {action.label}
        </Link.MenuAction>
      ))}
    </Link.Menu>
  </Link>
);
