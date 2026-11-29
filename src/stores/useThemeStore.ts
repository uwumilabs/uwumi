import { create } from 'zustand';
import { Appearance } from 'react-native';
import { Uniwind } from 'uniwind';
import { storage } from '@/lib/MMKV';
import { themes, ThemeName } from '@/themes/theme';

const themeNames = Object.keys(themes) as ThemeName[];

/** A theme's family, without its light or dark: `cloudflare-dark` → `cloudflare` */
export const themeBase = (name: string) => name.replace(/-(light|dark)$/i, '');

export const isDarkTheme = (name: string) => name.endsWith('-dark');

interface ThemeState {
  themeName: ThemeName;
  setTheme: (theme: ThemeName) => void;
  /** The same family's other mode, or the first theme in that mode */
  toggleTheme: () => void;
}

/**
 * Applies a theme to the styles and to the platform: native menus, dialogs, the keyboard and the tab bar follow
 * the app's light or dark rather than the system's.
 */
export const applyTheme = (theme: ThemeName) => {
  Uniwind.setTheme(theme);
  Appearance.setColorScheme(isDarkTheme(theme) ? 'dark' : 'light');
};

const getInitialTheme = (): ThemeName => {
  const saved = storage.getString('theme');
  if (saved && themeNames.includes(saved as ThemeName)) return saved as ThemeName;
  return themeNames.find(isDarkTheme) ?? themeNames[0];
};

export const useThemeStore = create<ThemeState>((set, get) => {
  const setTheme = (theme: ThemeName) => {
    if (!themeNames.includes(theme)) return;
    applyTheme(theme);
    storage.set('theme', theme);
    set({ themeName: theme });
  };
  return {
    themeName: getInitialTheme(),
    setTheme,
    toggleTheme: () => {
      const current = get().themeName;
      const toDark = !isDarkTheme(current);
      const preferred = `${themeBase(current)}-${toDark ? 'dark' : 'light'}` as ThemeName;
      const next = themeNames.includes(preferred) ? preferred : themeNames.find((t) => isDarkTheme(t) === toDark);
      if (next) setTheme(next);
    },
  };
});

interface PureBlackState {
  pureBlackBackground: boolean;
  setPureBlackBackground: (value: boolean) => void;
}

export const usePureBlackBackground = create<PureBlackState>((set) => ({
  pureBlackBackground: storage.getString('pureBlack') === 'true',
  setPureBlackBackground: (value: boolean) => {
    storage.set('pureBlack', value.toString());
    set({ pureBlackBackground: value });
  },
}));
