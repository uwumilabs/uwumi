import type { ComponentProps } from 'react';
import type { DimensionValue } from 'react-native';
import type { BottomSheet, RNHostView } from '@expo/ui';

export interface SheetLayout {
  /** No snap points: the sheet is as tall as its content */
  fitsContent: boolean;
  background: string;
}

/**
 * Snap points for a sheet with a text field or more than half a screen of content: Compose opens a sheet half-expanded,
 * where the keyboard covers the field and the rest sits under the navigation bar, so it takes the full height
 */
export const TALL_SHEET: (string | number)[] | undefined = ['100%'];

/** Compose's sheet keeps its content at the top and gives the handle a row of its own */
export const sheetPlatformProps = ({
  background,
}: SheetLayout): Pick<ComponentProps<typeof BottomSheet>, 'contentPadding' | 'modifiers' | 'containerColor'> => ({
  contentPadding: 0,
  containerColor: background,
});

/** Compose sizes its sheet to the content (up to Material's max width), so the content sets its own width */
export const sheetContentLayout = (
  maxWidth: number,
): { matchContents: ComponentProps<typeof RNHostView>['matchContents']; width: DimensionValue } => ({
  matchContents: true,
  width: maxWidth,
});
