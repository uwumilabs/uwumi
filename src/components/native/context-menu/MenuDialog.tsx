import React, { type ReactElement } from 'react';
import { Text } from 'react-native';
import type { Href } from 'expo-router';
import { DialogContent } from '@/components/ui/DialogContent';
import { Dialog } from '@/components/ui/heroui';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import type { MenuIcon } from './menuIcons';
import { focusOnMount } from '@/utils/tv';

export interface MenuAction {
  label: string;
  /** Beside the label on phones (TV's dialog lists labels only) */
  icon: MenuIcon;
  destructive?: boolean;
  onPress: () => void;
}

/** What the card's pressable takes; iOS's native menu handles the presses itself */
export interface CardPressProps {
  onPress?: () => void;
  onLongPress?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  /** TV: the card's view, which takes the focus back as its menu closes */
  ref?: (view: unknown) => void;
}

export interface ContextMenuProps {
  /** Where a tap on the card leads */
  href: Href;
  /** Long press (Hold OK on TV) opens these */
  actions: MenuAction[];
  title: string;
  testID?: string;
  children: (press: CardPressProps) => ReactElement;
}

/**
 * The actions as a list of buttons in the app's dialog, the first one focused, for TV, where a native menu shows
 * D-pad focus only faintly.
 */
export const MenuDialog = ({
  open,
  onClose,
  title,
  actions,
  testID,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  actions: MenuAction[];
  testID?: string;
}) => (
  <Dialog isOpen={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
    <Dialog.Portal>
      <Dialog.Overlay className="bg-black/50" />
      <DialogContent className="w-full max-w-[480px] self-center rounded-3xl bg-overlay px-2 py-4" testID={testID}>
        <Dialog.Title className="px-4 pb-2 text-lg font-semibold text-foreground" numberOfLines={1}>
          {title}
        </Dialog.Title>
        {actions.map((action, index) => (
          <TVFocusWrapper
            key={action.label}
            testID={testID && `${testID}-action`}
            ref={index === 0 ? focusOnMount : undefined}
            focusScale={1}
            focusBorderRadius={12}
            accessibilityRole="button"
            onPress={() => {
              onClose();
              action.onPress();
            }}
            className="rounded-[14px] px-4 py-3">
            <Text className={`text-base ${action.destructive ? 'text-danger' : 'text-foreground'}`}>
              {action.label}
            </Text>
          </TVFocusWrapper>
        ))}
      </DialogContent>
    </Dialog.Portal>
  </Dialog>
);
