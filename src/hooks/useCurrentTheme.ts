import { useMemo } from 'react';
import { themes, type ThemeName } from '@/themes/theme';
import { hasDarkPage, isDarkTheme, usePureBlackBackground, useThemeStore } from '@/stores/useThemeStore';

/** Pure black's bars and sheets: near black, as content scrolls behind them */
export const AMOLED_SURFACE = '#0c0c0c';

const themeColors = (themeName: ThemeName, pureBlack: boolean) => {
  const theme = themes[themeName];
  const isDark = hasDarkPage(themeName);
  const isPureBlack = pureBlack && isDarkTheme(themeName);
  return {
    ...theme,
    isDark,
    isPureBlack,
    screenBackground: isPureBlack ? '#000000' : theme.background,
    sheetBackground: isPureBlack ? AMOLED_SURFACE : theme.background,
    barBackground: isPureBlack ? AMOLED_SURFACE : theme.surface,
    railBackground: isPureBlack ? AMOLED_SURFACE : theme.segment,
  };
};

/** useCurrentTheme's colours as they are now, for code outside React (native calls) */
export const currentTheme = () =>
  themeColors(useThemeStore.getState().themeName, usePureBlackBackground.getState().pureBlackBackground);

/**
 * The theme's colours, and what pure black changes in dark themes: screens go black, sheets, bars and the TV rail
 * near black. `isPureBlack` is for className sites (`bg-black`).
 */
export const useCurrentTheme = () => {
  const themeName = useThemeStore((state) => state.themeName);
  const pureBlack = usePureBlackBackground((state) => state.pureBlackBackground);
  return useMemo(() => themeColors(themeName, pureBlack), [themeName, pureBlack]);
};
