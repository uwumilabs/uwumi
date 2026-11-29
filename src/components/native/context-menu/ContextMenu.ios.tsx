import React from 'react';
import { Link } from 'expo-router';
import type { ContextMenuProps } from './MenuDialog';

export type { CardPressProps, MenuAction } from './MenuDialog';

/** UIKit's context menu: a long press lifts the card and lists the actions; a tap follows `href` */
export const ContextMenu = ({ href, actions, children }: ContextMenuProps) => (
  <Link href={href} asChild>
    <Link.Trigger>{children({})}</Link.Trigger>
    <Link.Menu>
      {actions.map((action) => (
        <Link.MenuAction
          key={action.label}
          icon={action.icon}
          destructive={action.destructive}
          onPress={action.onPress}>
          {action.label}
        </Link.MenuAction>
      ))}
    </Link.Menu>
  </Link>
);
