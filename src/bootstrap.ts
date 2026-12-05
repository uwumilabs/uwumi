import { LogBox } from 'react-native';
import { applyTheme, followDeviceTheme, useThemeStore } from '@/stores/useThemeStore';
import { useDownloadStore } from '@/features/downloads/stores/useDownloadStore';
import { clearCacheOnLaunch } from '@/features/data/cache';
import { startEpisodeAlerts } from '@/features/favorites/episodeAlerts';
import { runAutoBackupIfDue } from '@/features/data/backup';
import { watchNetwork } from '@/lib/network';
import { checkExtensionUpdates } from '@/features/extensions/autoUpdate';
import { startDns } from '@/features/network/dns';

// What the app does as it starts, once per JS load. The root layout imports it after the stylesheet, which the theme
// needs, and Fast Refresh can run it again, so each part is safe to repeat.
LogBox.ignoreLogs(['StatusBar backgroundColor is not supported with edge-to-edge enabled']);
// Before anything asks for an address
startDns();
applyTheme(useThemeStore.getState().themeName, useThemeStore.getState().mode);
followDeviceTheme();
useDownloadStore.getState().initialize();
clearCacheOnLaunch();
startEpisodeAlerts();
runAutoBackupIfDue();
watchNetwork();
void checkExtensionUpdates();
