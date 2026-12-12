import { LogBox } from 'react-native';
import { applyTheme, followDeviceTheme, useThemeStore } from '@/stores/useThemeStore';
import { useDownloadStore } from '@/features/downloads/stores/useDownloadStore';
import { clearCacheOnLaunch } from '@/features/data/cache';
import { startEpisodeAlerts } from '@/features/favorites/episodeAlerts';
import { runAutoBackupIfDue } from '@/features/data/backup';
import { watchNetwork } from '@/lib/network';
import { checkExtensionUpdates } from '@/features/extensions/autoUpdate';
import { startDns } from '@/features/network/dns';
import { captureIssues, IGNORED_LOGS } from '@/stores/useErrorLogStore';

// What the app does as it starts, once per JS load. The root layout imports it after the stylesheet, which the theme
// needs, and Fast Refresh can run it again, so each part is safe to repeat.
LogBox.ignoreLogs(IGNORED_LOGS);

// Each on its own: a throw here would stop the root layout from loading, leaving an app that never starts and so can't
// fetch the OTA update that would fix it
const launch = (...steps: (() => unknown)[]) => {
  for (const step of steps) {
    try {
      step();
    } catch (error) {
      console.error('A launch step failed:', error);
    }
  }
};

launch(
  // First, so what the other steps log lands in Settings › Developer
  captureIssues,
  // Before anything asks for an address
  startDns,
  () => applyTheme(useThemeStore.getState().themeName, useThemeStore.getState().mode),
  followDeviceTheme,
  () => useDownloadStore.getState().initialize(),
  clearCacheOnLaunch,
  startEpisodeAlerts,
  runAutoBackupIfDue,
  watchNetwork,
  checkExtensionUpdates,
);
