import { useMemo } from 'react';
import type { MaterialColors } from '@expo/ui/jetpack-compose';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';

/**
 * Props for every Compose `Host`: the theme's colours for the Material roles that components read when they're given
 * none (ripples, outlines, disabled states, error), in place of the wallpaper's Material You palette.
 */
export const useMaterialHost = () => {
  const theme = useCurrentTheme();
  return useMemo(
    () => ({
      colorScheme: theme.isDark ? ('dark' as const) : ('light' as const),
      colorOverrides: {
        primary: theme.accent,
        onPrimary: theme.accentForeground,
        onSurface: theme.foreground,
        onSurfaceVariant: theme.muted,
        outline: theme.border,
        outlineVariant: theme.separator,
        error: theme.danger,
        onError: theme.dangerForeground,
      } satisfies Partial<MaterialColors>,
    }),
    [theme],
  );
};
