import React, { useState } from 'react';
import { Stack } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useAnimatedReaction } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useShownTitle } from '@/api/infoQueries';
import { useInfoActions } from '@/features/info/hooks/useInfoActions';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { INFO_HERO_HEIGHT } from './InfoHeader';
import type { InfoTopBarProps } from './InfoTopBar';

/**
 * The native header, see-through over the artwork. Once the artwork has scrolled under it the header turns solid and
 * shows the title, as Android's top app bar does, so the page's pinned tabs sit below a bar rather than below the
 * rows scrolling behind it. Share and favorite are its toolbar buttons.
 */
export const InfoTopBar = ({ scroll, children }: InfoTopBarProps) => {
  const { share, favorite } = useInfoActions();
  const { title } = useShownTitle();
  const theme = useCurrentTheme();
  const headerHeight = useHeaderHeight();
  const [solid, setSolid] = useState(false);

  const solidAt = INFO_HERO_HEIGHT - headerHeight;
  useAnimatedReaction(
    () => scroll.y.get() > solidAt,
    (now, before) => {
      if (now !== before) scheduleOnRN(setSolid, now);
    },
  );

  return (
    <>
      <Stack.Screen
        options={{
          title: solid ? (title ?? '') : '',
          headerStyle: { backgroundColor: solid ? theme.screenBackground : 'transparent' },
        }}
      />
      <Stack.Toolbar placement="right">
        {share && (
          <Stack.Toolbar.Button icon="square.and.arrow.up" accessibilityLabel={share.label} onPress={share.onPress} />
        )}
        <Stack.Toolbar.Button
          icon={favorite.active ? 'heart.fill' : 'heart'}
          tintColor={favorite.tint}
          accessibilityLabel={favorite.label}
          onPress={favorite.onPress}
        />
      </Stack.Toolbar>
      {children}
    </>
  );
};
