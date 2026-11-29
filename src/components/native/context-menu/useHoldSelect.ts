import { useEffect, useRef, useState } from 'react';
import { TVEventHandler, type EventSubscription } from 'react-native';

/**
 * Hold OK on a focused TV card. Android TV turns OK into a click, so a Pressable never sees a long press; react-native-tvos
 * reports the hold as a remote `longSelect` instead, which this listens for while the card has focus. The click that
 * still follows on release is swallowed. `returnFocus` puts the focus back on the card once its menu closes.
 */
export const useHoldSelect = (onPress: () => void, onHold: () => void) => {
  const subscription = useRef<EventSubscription | null>(null);
  // A hold acted on, whose release may still click the card
  const held = useRef(false);
  const [refocus, setRefocus] = useState(false);

  useEffect(() => () => subscription.current?.remove(), []);

  return {
    hasTVPreferredFocus: refocus,
    returnFocus: () => setRefocus(true),
    onPress: () => {
      if (held.current) held.current = false;
      else onPress();
    },
    onFocus: () => {
      held.current = false;
      setRefocus(false);
      subscription.current?.remove();
      subscription.current = TVEventHandler.addListener(({ eventType }) => {
        if (eventType !== 'longSelect' || held.current) return;
        held.current = true;
        onHold();
      });
    },
    onBlur: () => {
      subscription.current?.remove();
      subscription.current = null;
    },
  };
};
