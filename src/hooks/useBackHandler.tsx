import { useEffect, useEffectEvent } from 'react';
import { BackHandler } from 'react-native';

/**
 * @param {() => boolean} onBackPress - Should return `true` to prevent the default back behavior, or `false` to allow it.
 */

export const useBackHandler = (enabled: boolean, onBackPress: () => boolean) => {
  const onBack = useEffectEvent(onBackPress);

  useEffect(() => {
    if (!enabled) return;
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => onBack());
    return () => backHandler.remove();
  }, [enabled]);
};
