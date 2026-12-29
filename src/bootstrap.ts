import { Dimensions, LogBox } from 'react-native';
import RNOrientationDirector, { Orientation } from 'react-native-orientation-director';
import { isTV } from '@/utils/tv';
import { isLargeScreen } from '@/utils/layout';
import { applyTheme, followDeviceTheme, useThemeStore } from '@/stores/useThemeStore';
import { useDownloadStore } from '@/features/downloads/stores/useDownloadStore';
import { clearCacheOnLaunch } from '@/features/data/cache';
import { startEpisodeAlerts } from '@/features/favorites/episodeAlerts';
import { startContinueWatchingElsewhere } from '@/features/history/continueWatchingElsewhere';
import { runAutoBackupIfDue } from '@/features/data/backup';
import { watchNetwork } from '@/lib/network';
import { checkExtensionUpdates } from '@/features/extensions/autoUpdate';
import { startDns } from '@/features/network/dns';
import { startTor } from '@/features/network/stores/useTorStore';
import { captureIssues, IGNORED_LOGS } from '@/stores/useErrorLogStore';

// What the app does as it starts, once per JS load. The root layout imports it after the stylesheet, which the theme
// needs, and Fast Refresh can run it again, so each part is safe to repeat.
LogBox.ignoreLogs(IGNORED_LOGS);

// TV is landscape; a tablet turns the way it's held, as it does after a video (the toolkit unlocks it); phones stay
// upright. Once per JS runtime: Fast Refresh runs this file again, and a second lock turned an open player to portrait
const lockLaunchOrientation = () => {
  const runtime = globalThis as { launchOrientationSet?: boolean };
  if (runtime.launchOrientationSet) return;
  runtime.launchOrientationSet = true;
  const { width, height } = Dimensions.get('window');
  if (isTV) RNOrientationDirector.lockTo(Orientation.landscape);
  else if (isLargeScreen(width, height)) RNOrientationDirector.unlock();
  else RNOrientationDirector.lockTo(Orientation.portrait);
};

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
  startTor,
  () => applyTheme(useThemeStore.getState().themeName, useThemeStore.getState().mode),
  followDeviceTheme,
  () => useDownloadStore.getState().initialize(),
  clearCacheOnLaunch,
  startEpisodeAlerts,
  startContinueWatchingElsewhere,
  runAutoBackupIfDue,
  watchNetwork,
  checkExtensionUpdates,
  lockLaunchOrientation,
);
