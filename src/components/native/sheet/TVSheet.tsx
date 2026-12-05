import React from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { Easing, Keyframe } from 'react-native-reanimated';
import { DialogContent } from '@/components/ui/DialogContent';
import { Dialog } from '@/components/ui/heroui';
import type { BottomSheetProps } from './BottomSheet';

const PANEL_WIDTH = 420;
const PANEL_MARGIN = 16;

const SLIDE_IN = new Keyframe({
  0: { transform: [{ translateX: PANEL_WIDTH + PANEL_MARGIN }] },
  100: { transform: [{ translateX: 0 }], easing: Easing.out(Easing.cubic) },
}).duration(220);
const SLIDE_OUT = new Keyframe({
  0: { transform: [{ translateX: 0 }] },
  100: { transform: [{ translateX: PANEL_WIDTH + PANEL_MARGIN }], easing: Easing.in(Easing.cubic) },
}).duration(160);

/**
 * TV: a sheet is a panel down the right of the screen. It's the app's dialog, in the screen's own window, so the D-pad
 * stays inside it and focus leaves no ring behind on the screen (a native sheet is a window of its own). Snap points
 * don't apply: the panel is always the screen's height
 */
export const TVSheet = ({
  open,
  onOpenChange,
  children,
  scrollable = true,
  contentContainerProps,
  testID = 'bottom-sheet',
}: BottomSheetProps) => {
  const { height } = useWindowDimensions();
  return (
    <Dialog isOpen={open} onOpenChange={onOpenChange}>
      <Dialog.Portal className="p-0">
        <Dialog.Overlay className="bg-black/50" />
        <DialogContent
          testID={testID}
          isSwipeable={false}
          animation={{ entering: SLIDE_IN, exiting: SLIDE_OUT }}
          className="bg-overlay p-0"
          style={{
            width: PANEL_WIDTH,
            height: height - PANEL_MARGIN * 2,
            margin: PANEL_MARGIN,
            alignSelf: 'flex-end',
          }}>
          {scrollable ? (
            // The padding sits inside the scroll view, as it clips: a focus ring at the top would be cut off
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingVertical: 16 }}
              {...(contentContainerProps as any)}>
              {children}
            </ScrollView>
          ) : (
            <View {...contentContainerProps} style={[{ paddingVertical: 16 }, contentContainerProps?.style]}>
              {children}
            </View>
          )}
        </DialogContent>
      </Dialog.Portal>
    </Dialog>
  );
};
