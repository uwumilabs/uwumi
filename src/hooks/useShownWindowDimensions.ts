import { useCallback, useRef, useSyncExternalStore } from 'react';
import { Dimensions, type DisplayMetrics } from 'react-native';
import { useNavigation } from 'expo-router';

/**
 * The window's size while this screen is shown, for layouts that size themselves by it. A hidden screen keeps the size
 * it was last shown at: the player turns the window to landscape over the screens below it, which then relaid out
 * their rows for nothing. Nothing in the stack can be frozen instead (CLAUDE.md).
 */
export const useShownWindowDimensions = (): DisplayMetrics => {
  const navigation = useNavigation();
  const held = useRef(Dimensions.get('window'));
  // Kept by listeners: the snapshot is read while rendering, where isFocused() can be stale. Before the first event it's
  // asked as the size changes: at a cold start it reads false while subscribing, and a tablet turned by the launch's
  // unlock then kept its old size
  const focused = useRef<boolean | null>(null);
  const subscribe = useCallback(
    (notify: () => void) => {
      const dimensions = Dimensions.addEventListener('change', notify);
      // Catches up with a change made while it was hidden
      const unsubscribeFocus = navigation.addListener('focus', () => {
        focused.current = true;
        notify();
      });
      const unsubscribeBlur = navigation.addListener('blur', () => {
        focused.current = false;
      });
      return () => {
        dimensions.remove();
        unsubscribeFocus();
        unsubscribeBlur();
      };
    },
    [navigation],
  );
  const getSnapshot = () => {
    const current = Dimensions.get('window');
    const changed = current.width !== held.current.width || current.height !== held.current.height;
    if (changed && (focused.current ?? navigation.isFocused())) held.current = current;
    return held.current;
  };
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
};
