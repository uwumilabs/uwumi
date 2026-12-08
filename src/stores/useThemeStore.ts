import { create } from 'zustand';
import { Appearance } from 'react-native';
import { Uniwind } from 'uniwind';
import { storage } from '@/lib/MMKV';
import { themes, ThemeName } from '@/themes/theme';

const themeNames = Object.keys(themes) as ThemeName[];

/** A theme's family, without its light or dark: `cloudflare-dark` → `cloudflare` */
export const themeBase = (name: string) => name.replace(/-(light|dark)$/i, '');

// Names where a family's own words don't read as one
const FAMILY_LABELS: Record<string, string> = { 'teal-turquoise': 'Teal & Turquoise', 'yin-yang': 'Yin & Yang' };

/** A theme family's name on screen: "Cotton Candy" for cotton-candy */
export const themeLabel = (name: string) => {
  const base = themeBase(name);
  return (
    FAMILY_LABELS[base] ??
    base.replace(/(^|-)(\w)/g, (_, dash: string, letter: string) => (dash ? ' ' : '') + letter.toUpperCase())
  );
};

export const isDarkTheme = (name: string) => name.endsWith('-dark');

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/**
 * Whether a theme's page is dark, which the status bar, native views and the platform follow. Not the same as
 * `isDarkTheme`: Doom's and Matrix's light themes have dark pages
 */
export const hasDarkPage = (name: ThemeName) => luminance(themes[name].background) < 0.2;

/** Light or dark: `system` follows the device's own setting, as it changes */
export type ThemeMode = 'system' | 'light' | 'dark';

export const THEME_MODES: { label: string; value: ThemeMode }[] = [
  { label: 'System', value: 'system' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];

interface ThemeState {
  /** The theme in use: the picked family in the mode's light or dark */
  themeName: ThemeName;
  mode: ThemeMode;
  /** A family (from its light or dark theme), kept in the current mode */
  setTheme: (theme: ThemeName) => void;
  setMode: (mode: ThemeMode) => void;
}

/** The family's theme for light or dark, or the first theme that is */
const themeIn = (family: string, dark: boolean): ThemeName => {
  const preferred = `${family}-${dark ? 'dark' : 'light'}` as ThemeName;
  if (themeNames.includes(preferred)) return preferred;
  return themeNames.find((name) => isDarkTheme(name) === dark) ?? themeNames[0];
};

/** The device's light or dark; only true while the app isn't overriding it (`applyTheme` in System) */
const deviceIsDark = () => Appearance.getColorScheme() !== 'light';

/**
 * Applies a theme to the styles and to the platform: native menus, dialogs, the keyboard and the tab bar follow
 * the app's light or dark rather than the system's, except in System, where both follow the device.
 */
export const applyTheme = (theme: ThemeName, mode: ThemeMode) => {
  Uniwind.setTheme(theme);
  Appearance.setColorScheme(mode === 'system' ? 'unspecified' : hasDarkPage(theme) ? 'dark' : 'light');
};

const savedTheme = (): ThemeName | undefined => {
  const saved = storage.getString('theme');
  return saved && themeNames.includes(saved as ThemeName) ? (saved as ThemeName) : undefined;
};

// Saved before System existed, the theme's own light or dark is the mode
const getInitialMode = (): ThemeMode => {
  const saved = storage.getString('themeMode');
  if (saved === 'system' || saved === 'light' || saved === 'dark') return saved;
  const theme = savedTheme();
  return theme ? (isDarkTheme(theme) ? 'dark' : 'light') : 'dark';
};

const resolve = (family: string, mode: ThemeMode) =>
  themeIn(family, mode === 'system' ? deviceIsDark() : mode === 'dark');

export const useThemeStore = create<ThemeState>((set, get) => {
  const apply = (family: string, mode: ThemeMode) => {
    // Lifted first in System, so the device's own light or dark can be read
    if (mode === 'system') Appearance.setColorScheme('unspecified');
    const theme = resolve(family, mode);
    applyTheme(theme, mode);
    storage.set('theme', theme);
    storage.set('themeMode', mode);
    set({ themeName: theme, mode });
  };
  const mode = getInitialMode();
  return {
    themeName: resolve(themeBase(savedTheme() ?? themeNames.find(isDarkTheme) ?? themeNames[0]), mode),
    mode,
    setTheme: (theme) => {
      if (themeNames.includes(theme)) apply(themeBase(theme), get().mode);
    },
    setMode: (next) => apply(themeBase(get().themeName), next),
  };
});

let followingDevice = false;

/** In System, the theme turns light or dark with the device; safe to call again (Fast Refresh) */
export const followDeviceTheme = () => {
  if (followingDevice) return;
  followingDevice = true;
  Appearance.addChangeListener(({ colorScheme }) => {
    const { mode, themeName } = useThemeStore.getState();
    if (mode !== 'system') return;
    const theme = themeIn(themeBase(themeName), colorScheme !== 'light');
    if (theme === themeName) return;
    Uniwind.setTheme(theme);
    storage.set('theme', theme);
    useThemeStore.setState({ themeName: theme });
  });
};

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
