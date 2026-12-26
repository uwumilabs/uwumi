import React from 'react';
import { SETTINGS_SCREENS, type SettingsScreen } from '@/utils/routes';
import { Platform, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { List as NativeList } from '@/components/native/list/List';
import { Separator } from '@/components/native/separator/Separator';
import { ThemedView } from '@/components/ui/ui-primitives';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useShownAnnouncements } from '@/features/announcements/hooks/useShownAnnouncements';
import { useExtensionCounts } from '@/stores/useExtensionStore';
import { useRemainingDownloadsCount } from '@/features/downloads/stores/useDownloadStore';
import { PerfProfiler } from '@/perf/perfHarness';

const LOGO = require('../../../../assets/images/icon.png');
const IOS = Platform.OS === 'ios';

/** iOS: a card per group with a gap between; elsewhere flat rows between separators */
const Group = ({ children, first }: { children: React.ReactNode; first?: boolean }) =>
  IOS ? (
    <View className="px-4 pt-6">
      <NativeList>{children}</NativeList>
    </View>
  ) : (
    <>
      {!first && <Separator />}
      <NativeList variant="flat">{children}</NativeList>
    </>
  );

/** The counts More's rows show, by row; the More tab shows their sum */
export const useMoreBadges = () => {
  const announcements = useShownAnnouncements().unread.length;
  const { updates: settings } = useExtensionCounts();
  return { announcements, settings };
};

// Your things, Announcements, then one row for the settings; the settings themselves live only in Settings
const More = () => {
  const router = useRouter();
  const incognito = usePreferencesStore((state) => state.incognito);
  const setIncognito = usePreferencesStore((state) => state.setIncognito);
  const downloadedOnly = usePreferencesStore((state) => state.downloadedOnly);
  const setDownloadedOnly = usePreferencesStore((state) => state.setDownloadedOnly);
  const remainingDownloads = useRemainingDownloadsCount();
  const badges = useMoreBadges();

  const go = (screen: SettingsScreen) => () => router.push(SETTINGS_SCREENS[screen].href);

  return (
    <PerfProfiler id="more tab">
      <ThemedView testID="more-screen">
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
          <View className="items-center py-10">
            <Image source={LOGO} style={{ width: 72, height: 72, borderRadius: 20 }} />
          </View>
          <Group first>
            <NativeList.Item
              testID="more-row-incognito"
              icon="glasses-outline"
              title="Incognito"
              description={IOS ? undefined : 'Pauses watch history'}
              toggle={{ value: incognito, onValueChange: setIncognito }}
            />
            <NativeList.Item
              testID="more-row-downloaded-only"
              icon="cloud-offline-outline"
              title="Downloaded only"
              description={IOS ? undefined : 'Filters favorites and history'}
              toggle={{ value: downloadedOnly, onValueChange: setDownloadedOnly }}
            />
          </Group>
          <Group>
            <NativeList.Item
              testID="more-row-history"
              icon="time-outline"
              title={SETTINGS_SCREENS.history.title}
              onPress={go('history')}
            />
            <NativeList.Item
              testID="more-row-favorites"
              icon="heart-outline"
              title={SETTINGS_SCREENS.favorites.title}
              onPress={go('favorites')}
            />
            <NativeList.Item
              testID="more-row-downloads"
              icon="download-outline"
              title={SETTINGS_SCREENS.downloads.title}
              trailing={remainingDownloads > 0 ? `${remainingDownloads} downloading` : undefined}
              onPress={go('downloads')}
            />
            <NativeList.Item
              testID="more-row-statistics"
              icon="stats-chart-outline"
              title={SETTINGS_SCREENS.statistics.title}
              onPress={go('statistics')}
            />
          </Group>
          <Group>
            <NativeList.Item
              testID="more-row-announcements"
              icon="megaphone-outline"
              title={SETTINGS_SCREENS.announcements.title}
              badge={badges.announcements}
              onPress={go('announcements')}
            />
            <NativeList.Item
              testID="more-row-settings"
              icon="settings-outline"
              title={SETTINGS_SCREENS.settings.title}
              badge={badges.settings}
              onPress={go('settings')}
            />
          </Group>
        </ScrollView>
      </ThemedView>
    </PerfProfiler>
  );
};

export default More;
