import React, { memo, useCallback, useState } from 'react';
import { type ViewStyle } from 'react-native';
import { Tabs } from './heroui';
import { isTV, TV_RING_OFFSET, TV_RING_WIDTH } from '@/utils/tv';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';

interface FocusableTriggerProps {
  value: string;
  /** Whether this trigger should receive initial TV focus */
  isFirst?: boolean;
  /** The trigger's corner radius, which the TV focus ring follows */
  focusRadius: number;
  className?: string;
  testID?: string;
  children: React.ReactNode;
}

/** TV-aware Tabs.Trigger with D-pad focus ring */
const FocusableTrigger: React.FC<FocusableTriggerProps> = memo(
  ({ value, isFirst = false, focusRadius, className, testID, children }) => {
    const currentTheme = useCurrentTheme();
    const [isFocused, setIsFocused] = useState(false);

    const handleFocus = useCallback(() => setIsFocused(true), []);
    const handleBlur = useCallback(() => setIsFocused(false), []);

    // The app's ring (`tvFocusRingStyle`), drawn from JS: heroui's trigger isn't a Reanimated view, so `:focus` can't
    const focusStyle: ViewStyle | undefined = isTV
      ? {
          borderRadius: focusRadius,
          outlineWidth: TV_RING_WIDTH,
          outlineOffset: TV_RING_OFFSET,
          outlineColor: isFocused ? currentTheme.foreground : 'transparent',
        }
      : undefined;

    return (
      <Tabs.Trigger
        testID={testID}
        value={value}
        className={className}
        hasTVPreferredFocus={isTV && isFirst ? true : undefined}
        onFocus={isTV ? handleFocus : undefined}
        onBlur={isTV ? handleBlur : undefined}
        style={focusStyle}>
        {children}
      </Tabs.Trigger>
    );
  },
);

FocusableTrigger.displayName = 'FocusableTrigger';

export default FocusableTrigger;
