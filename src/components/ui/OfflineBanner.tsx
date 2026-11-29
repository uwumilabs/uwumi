import React from 'react';
import { Text } from 'react-native';
import Animated from 'react-native-reanimated';
import { useIsOnline } from '@/lib/network';
import { IoniconsIcon } from './Icons';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';

const HEIGHT = 32;

/**
 * A full-width strip saying the device is offline and what still works. It sits in the layout at the top of the content
 * it explains, and opens and closes with a height transition.
 */
export const OfflineBanner = ({ message = "You're offline · showing what's saved" }: { message?: string }) => {
  const online = useIsOnline();
  const theme = useCurrentTheme();
  return (
    <Animated.View
      testID={online ? undefined : 'offline-banner'}
      accessibilityLiveRegion="polite"
      accessibilityElementsHidden={online}
      importantForAccessibility={online ? 'no-hide-descendants' : 'auto'}
      className="w-full flex-row items-center justify-center gap-2 overflow-hidden bg-overlay"
      style={{
        height: online ? 0 : HEIGHT,
        opacity: online ? 0 : 1,
        transitionProperty: ['height', 'opacity'],
        transitionDuration: 200,
      }}>
      <IoniconsIcon name="cloud-offline-outline" size={15} color={theme.foreground} />
      <Text className="text-[13px] text-foreground">{message}</Text>
    </Animated.View>
  );
};
