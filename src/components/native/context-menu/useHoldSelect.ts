import { useEffect, useRef, useState } from 'react';
import { TVEventHandler, type EventSubscription } from 'react-native';
import { useIsFocused } from 'expo-router';

/**
 * Hold OK on a focused TV card. Android TV turns OK into a click, so a Pressable never sees a long press; react-native-tvos
 * reports the hold as a remote `longSelect` instead, which this listens for while the card has focus. The click that
 * still follows on release is swallowed. `returnFocus` puts the focus back on the card once its menu closes. A screen
 * under the stack keeps its card's focus and listener, so a hold only counts while the card's screen is shown.
 */
export const useHoldSelect = (onPress: () => void, onHold: (returnFocus: () => void) => void) => {
  const shown = useIsFocused();
  const shownRef = useRef(shown);
  const subscription = useRef<EventSubscription | null>(null);
  // A hold acted on, whose release may still click the card
  const held = useRef(false);
  const [refocus, setRefocus] = useState(false);
  const returnFocus = () => setRefocus(true);

  useEffect(() => {
    shownRef.current = shown;
  }, [shown]);
  useEffect(() => () => subscription.current?.remove(), []);

  return {
    hasTVPreferredFocus: refocus,
    returnFocus,
    onPress: () => {
      if (held.current) held.current = false;
      else onPress();
    },
    onFocus: () => {
      held.current = false;
      setRefocus(false);
      subscription.current?.remove();
      subscription.current = TVEventHandler.addListener(({ eventType }) => {
        if (eventType !== 'longSelect' || held.current || !shownRef.current) return;
        held.current = true;
        onHold(returnFocus);
      });
    },
    onBlur: () => {
      subscription.current?.remove();
      subscription.current = null;
    },
  };
};
