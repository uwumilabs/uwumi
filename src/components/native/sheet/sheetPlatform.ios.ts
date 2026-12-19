import type { ComponentProps } from 'react';
import type { DimensionValue } from 'react-native';
import type { BottomSheet, RNHostView } from '@expo/ui';
import { frame } from '@expo/ui/swift-ui/modifiers';
import type { SheetLayout } from './sheetPlatform';

const TOP_ALIGNED = [frame({ maxHeight: Infinity, alignment: 'top' })];

// SwiftUI centres the content of a sheet taller than it (snap points), and draws the handle over the content. The
// background stays iOS's own (glass on iOS 26): a presentation background colour replaces it
export const sheetPlatformProps = ({
  fitsContent,
}: SheetLayout): Pick<ComponentProps<typeof BottomSheet>, 'contentPadding' | 'modifiers' | 'containerColor'> => ({
  modifiers: fitsContent ? undefined : TOP_ALIGNED,
  contentPadding: { top: 16 },
});

// iOS sizes a sheet to its content and keeps it above the keyboard, and draws only a sheet short of full height as glass
export const TALL_SHEET: (string | number)[] | undefined = undefined;

// UIKit decides an iPhone sheet's width (SheetWidthLimit only asks for one), so the content takes the sheet's width
// rather than a fixed one that could overflow it
export const sheetContentLayout = (
  _maxWidth: number,
): { matchContents: ComponentProps<typeof RNHostView>['matchContents']; width: DimensionValue } => ({
  matchContents: { vertical: true },
  width: '100%',
});
