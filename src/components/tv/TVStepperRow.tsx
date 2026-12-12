import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, TVEventHandler, type EventSubscription } from 'react-native';
import TVFocusWrapper from './TVFocusWrapper';

/**
 * TV: a row the remote steps through, Left and Right moving between its options as TV settings do, with no dialog; OK
 * steps forward too. The arrows show while it has the focus. Put rows in a `TVFocusGuideView` that traps Left and
 * Right, so those keys step the value rather than moving the focus out.
 */
export const TVStepperRow = ({
  testID,
  title,
  value,
  onStep,
  first,
  ref,
}: {
  testID: string;
  title: string;
  value: string;
  onStep: (by: 1 | -1) => void;
  first?: boolean;
  ref?: React.Ref<React.ComponentRef<typeof Pressable>>;
}) => {
  const [focused, setFocused] = useState(false);
  const subscription = useRef<EventSubscription | null>(null);
  useEffect(() => () => subscription.current?.remove(), []);
  return (
    <TVFocusWrapper
      ref={ref}
      testID={testID}
      hasTVPreferredFocus={first}
      focusScale={1}
      focusBorderRadius={14}
      accessibilityLabel={`${title}, ${value}`}
      onFocus={() => {
        setFocused(true);
        subscription.current?.remove();
        subscription.current = TVEventHandler.addListener(({ eventType }) => {
          if (eventType === 'left') onStep(-1);
          if (eventType === 'right') onStep(1);
        });
      }}
      onBlur={() => {
        setFocused(false);
        subscription.current?.remove();
        subscription.current = null;
      }}
      onPress={() => onStep(1)}
      className={`h-14 flex-row items-center justify-between rounded-[14px] px-5 ${focused ? 'bg-surface' : ''}`}>
      <Text className="text-lg text-foreground">{title}</Text>
      <Text className={`text-lg ${focused ? 'font-bold text-foreground' : 'text-muted'}`}>
        {focused ? `‹  ${value}  ›` : value}
      </Text>
    </TVFocusWrapper>
  );
};

/** The option `by` steps from `current`, stopping at either end */
export const stepOption = <T,>(options: readonly T[], current: T, by: 1 | -1) => {
  const index = options.indexOf(current);
  return options[Math.min(Math.max(index + by, 0), options.length - 1)];
};
