import React, { useState } from 'react';
import { router } from 'expo-router';
import { haptics } from '@/lib/haptics';
import { MenuDialog, type ContextMenuProps } from './MenuDialog';

export type { CardPressProps, MenuAction } from './MenuDialog';

/** A card with actions on long press: platforms without a native menu show them in a dialog */
export const ContextMenu = ({ href, actions, title, testID, children }: ContextMenuProps) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      {children({
        onPress: () => router.push(href),
        onLongPress: () => {
          haptics.medium();
          setOpen(true);
        },
      })}
      <MenuDialog open={open} onClose={() => setOpen(false)} title={title} actions={actions} testID={testID} />
    </>
  );
};
