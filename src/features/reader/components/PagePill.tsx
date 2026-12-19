import React from 'react';
import { Text } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReaderStore } from '@/features/reader/stores/useReaderStore';
import { fadeIn, fadeOut } from '@/utils/motion';

/** The reader's "page / total" pill, once a page is on screen; the menu's bar says it while it shows */
export const PagePill = () => {
  const insets = useSafeAreaInsets();
  const page = useReaderStore((state) => (state.menu || state.card ? 0 : state.page));
  const count = useReaderStore((state) => state.count);
  if (!page) return null;
  return (
    <Animated.View
      pointerEvents="none"
      entering={fadeIn}
      exiting={fadeOut}
      className="absolute inset-x-0 items-center"
      style={{ bottom: insets.bottom + 12 }}>
      <Text
        className="rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white"
        style={{ fontVariant: ['tabular-nums'] }}>{`${page} / ${count}`}</Text>
    </Animated.View>
  );
};
