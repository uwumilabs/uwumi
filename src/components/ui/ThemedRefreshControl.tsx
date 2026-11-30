import React from 'react';
import { RefreshControl, type RefreshControlProps } from 'react-native';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';

/** Pull to refresh in the theme's colours: unset, Android draws a black arrow on a white disc and iOS the system grey */
export const ThemedRefreshControl = (props: RefreshControlProps) => {
  const theme = useCurrentTheme();
  return (
    <RefreshControl
      tintColor={theme.muted}
      colors={[theme.accent]}
      progressBackgroundColor={theme.overlay}
      {...props}
    />
  );
};
