import { requireOptionalNativeModule, type EventEmitter } from 'expo';
import { useEffect } from 'react';
import { Linking } from 'react-native';

export interface AppShortcut {
  id: string;
  title: string;
  subtitle?: string;
  icon: 'search' | 'download' | 'play';
  /** The app's own link it opens (`appLink`) */
  link: string;
}

type AppShortcutsModule = EventEmitter<{ onShortcut: (event: { link: string }) => void }> & {
  setShortcuts: (shortcuts: AppShortcut[]) => Promise<void>;
  /** iOS only: the shortcut that launched the app, once */
  takeLaunchShortcut?: () => Promise<string | null>;
};

/**
 * The launcher's long-press shortcuts (AppShortcutsModule beside this file). Missing from builds made before it,
 * which an OTA bundle can still run on.
 */
export const appShortcutsModule = requireOptionalNativeModule<AppShortcutsModule>('AppShortcutsModule');

/**
 * iOS hands a tapped shortcut's link to JS, which opens it as any link of the app's. Android's shortcuts open their
 * links themselves.
 */
export const useAppShortcutLinks = () => {
  // A native event, outside React
  useEffect(() => {
    if (!appShortcutsModule?.takeLaunchShortcut) return;
    const subscription = appShortcutsModule.addListener('onShortcut', ({ link }) => void Linking.openURL(link));
    void appShortcutsModule.takeLaunchShortcut().then((launch) => {
      if (launch) void Linking.openURL(launch);
    });
    return () => subscription.remove();
  }, []);
};
