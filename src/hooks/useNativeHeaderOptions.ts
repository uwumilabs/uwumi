import { useMemo } from 'react';
import type { NativeStackNavigationOptions } from 'expo-router';
import { useCurrentTheme } from './useCurrentTheme';

export const useNativeHeaderOptions = (): NativeStackNavigationOptions => {
  const theme = useCurrentTheme();
  const background = theme.screenBackground;

  return useMemo(
    () => ({
      headerStyle: { backgroundColor: background },
      headerTintColor: theme.foreground,
      headerTitleStyle: { color: theme.foreground },
      headerTitleAlign: 'center',
      headerShadowVisible: false,
      headerBackButtonDisplayMode: 'minimal',
      contentStyle: { backgroundColor: background },
    }),
    [background, theme.foreground],
  );
};

/** A header over its page rather than above it (the info page, the reader): see-through, with the page under it */
export const HEADER_OVER_PAGE = {
  headerShown: true,
  headerTransparent: true,
  headerStyle: { backgroundColor: 'transparent' },
  title: '',
} as const satisfies NativeStackNavigationOptions;

/** iOS's frosted glass on a header over its page */
export const GLASS_HEADER = {
  headerStyle: { backgroundColor: 'transparent' },
  headerBlurEffect: 'systemChromeMaterial',
} as const satisfies NativeStackNavigationOptions;
