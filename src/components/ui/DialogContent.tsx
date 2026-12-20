import React, { useLayoutEffect } from 'react';
import { Dialog } from './heroui';
import { restoreFocus, saveFocus } from '@/modules/focus-memory/focusMemory';
import { FocusGuide, focusOnMount, isTV } from '@/utils/tv';

/**
 * A dialog's panel. On TV it holds the D-pad inside: heroui's dialog sits in a portal over the screen, and the focus
 * engine would otherwise move on to the controls behind it. The guide takes the focus as the dialog opens: it keeps
 * the view a child gave it to (`focusOnMount`, a frame earlier), else gives it to the first focusable. It shrinks to a
 * panel given a height, so a scroll view inside scrolls rather than runs past it.
 */
export const DialogContent = ({ children, ...props }: React.ComponentProps<typeof Dialog.Content>) => (
  <Dialog.Content {...props}>
    {isTV ? (
      <FocusGuide
        ref={focusOnMount}
        autoFocus
        trapFocusUp
        trapFocusDown
        trapFocusLeft
        trapFocusRight
        // Grows too, so a panel of a fixed height (TVSheet) can lay its content out to fill it; a dialog sized by its
        // content has no room to grow into
        style={{ flexGrow: 1, flexShrink: 1 }}>
        <ReturnFocus />
        {children}
      </FocusGuide>
    ) : (
      children
    )}
  </Dialog.Content>
);

/**
 * TV: the view that had the focus gets it back as the dialog closes, as it would from a window of its own. Mounted with
 * the panel, which heroui mounts only while open; a layout effect, so the focus is kept before the panel takes it.
 */
const ReturnFocus = () => {
  useLayoutEffect(() => {
    saveFocus();
    return restoreFocus;
  }, []);
  return null;
};
