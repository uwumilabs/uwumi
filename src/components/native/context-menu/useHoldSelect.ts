import { useEffect, useRef } from 'react';
import { TVEventHandler, type EventSubscription } from 'react-native';
import { useIsFocused } from 'expo-router';
import { requestTVFocus } from '@/utils/tv';

/**
 * Hold OK on a focused TV card. Android TV turns OK into a click, so a Pressable never sees a long press; react-native-tvos
 * reports the hold as a remote `longSelect` instead, which this listens for while the card has focus. The click that
 * still follows on release is swallowed. `returnFocus` puts the focus back on the card (its `ref`) as its menu closes:
 * the menu is in the screen's window, so closing it would leave the focus on the screen's first control. A screen under
 * the stack keeps its card's focus and listener, so a hold only counts while the card's screen is shown.
 */
export const useHoldSelect = (onPress: () => void, onHold: (returnFocus: () => void) => void) => {
  const shown = useIsFocused();
  const shownRef = useRef(shown);
  const subscription = useRef<EventSubscription | null>(null);
  // A hold acted on, whose release may still click the card
  const held = useRef(false);
  const card = useRef<unknown>(null);

  useEffect(() => {
    shownRef.current = shown;
  }, [shown]);
  useEffect(() => () => subscription.current?.remove(), []);

  return {
    ref: (view: unknown) => {
      card.current = view;
    },
    returnFocus: () => requestTVFocus(card.current),
    onPress: () => {
      if (held.current) held.current = false;
      else onPress();
    },
    onFocus: () => {
      held.current = false;
      subscription.current?.remove();
      subscription.current = TVEventHandler.addListener(({ eventType }) => {
        if (eventType !== 'longSelect' || held.current || !shownRef.current) return;
        held.current = true;
        onHold(() => requestTVFocus(card.current));
      });
    },
    onBlur: () => {
      subscription.current?.remove();
      subscription.current = null;
    },
  };
};
