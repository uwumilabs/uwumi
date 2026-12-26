// Shared by List.android/ios; it can't live in List.tsx, which those files would resolve back to themselves
import React from 'react';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import type { IoniconProps } from '@/components/ui/Icons';

export interface ListItemProps {
  title: string;
  /** For e2e tests: on the row; its `action` button gets `<testID>-action` */
  testID?: string;
  description?: string;
  icon?: IoniconProps['name'];
  /**
   * A count (0 shows nothing) or a word before the chevron, such as source updates, in the theme's danger colours: iOS
   * Settings' badge shape, Material's Badge on Android
   */
  badge?: string | number;
  /** Value at the end of the row, drawn natively. Pressable rows show a chevron when it's left out. */
  trailing?: string;
  /** A spinner in place of `trailing`, e.g. while checking */
  trailingLoading?: boolean;
  /** `danger` colours `trailing` red, e.g. for an error; muted otherwise */
  trailingTone?: 'muted' | 'danger';
  onPress?: () => void;
  /** Pressable rows show a chevron, as their tap opens something; false for a row whose tap acts in place */
  chevron?: boolean;
  disabled?: boolean;
  /** A separate button at the end of the row, like "remove". On TV it is its own focus stop. */
  action?: { icon: IoniconProps['name']; label: string; onPress: () => void };
  /** An info button at the end of the row that explains it in a bubble beside the button. On TV it is its own focus stop. */
  info?: { title: string; text: string };
  /** A switch at the end of the row; on Android the whole row flips it */
  toggle?: { value: boolean; onValueChange: (value: boolean) => void };
  /**
   * iOS only: a pick-one setting. The row opens a native menu of the options with the current one ticked, and shows
   * the current label at its end, as iOS Settings does. Other platforms ignore it (ChoiceRow opens a dialog there).
   */
  choice?: { options: { label: string; value: unknown }[]; value: unknown; onChange: (value: unknown) => void };
  /** A pick-one row in a list of them: ticked while it's the chosen one, and no chevron, since a tap picks it */
  selected?: boolean;
}

export interface ListProps {
  /** `List.Item`s; null/false entries and fragments are fine */
  children: React.ReactNode;
  /** `flat`: edge-to-edge rows with accent icons, no card or dividers */
  variant?: 'card' | 'flat';
}

/** Whether the enclosing list is `flat`, for items to pick their icon colour */
export const FlatListContext = React.createContext(false);

type TrailingProps = Pick<ListItemProps, 'trailingLoading' | 'trailingTone'> & {
  text?: string;
  chevron: boolean;
};

/** The end of a row from the platform's views: a spinner while loading, else the `trailing` text, else a chevron */
export const createTrailing = (render: {
  spinner: (color: string) => React.ReactElement;
  text: (text: string, color: string) => React.ReactElement;
  chevron: (color: string) => React.ReactElement;
}) =>
  function Trailing({ text, trailingLoading, trailingTone, chevron }: TrailingProps) {
    const theme = useCurrentTheme();
    if (trailingLoading) return render.spinner(theme.muted);
    if (text) return render.text(text, trailingTone === 'danger' ? theme.danger : theme.muted);
    if (chevron) return render.chevron(theme.muted);
    return null;
  };
