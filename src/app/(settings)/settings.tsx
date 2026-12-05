import React from 'react';
import { SETTINGS_SCREENS, type SettingsScreen } from '@/utils/routes';
import { Platform, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { List as NativeList } from '@/components/native/list/List';
import { Separator } from '@/components/native/separator/Separator';
import { ChoiceRow, ChoiceRowHost } from '@/components/ui/ChoiceRow';
import { ThemedView } from '@/components/ui/ui-primitives';
import { setEpisodeAlerts } from '@/features/favorites/episodeAlerts';
import { useExtensionCounts } from '@/stores/useExtensionStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useNetworkStore } from '@/stores/useNetworkStore';
import { dnsAvailable } from '@/lib/dns';
import { networkSummary } from '@/features/network/servers';
import {
  isDarkTheme,
  themeLabel,
  THEME_MODES,
  usePureBlackBackground,
  useThemeStore,
  type ThemeMode,
} from '@/stores/useThemeStore';
import { isTV } from '@/utils/tv';
import { SettingsTV, type SettingsPane } from '@/features/settings/components/SettingsTV';
import Appearance from './appearance';
import Player from './player';
import Reader from './reader';
import Extensions from './extensions';
import DataAndStorage from './data';
import Network from './network';
import About from './about';
import Example from './example';

const IOS = Platform.OS === 'ios' && !isTV;

type TVPane = Omit<SettingsPane, 'key' | 'title'> & { screen: SettingsScreen };

/** TV's rows, in order; each shows its screen's content in the right pane */
const TV_PANES: TVPane[] = [
  { screen: 'appearance', icon: 'color-palette-outline', Content: Appearance },
  { screen: 'player', icon: 'play-circle-outline', description: 'Speed, subtitles, skip intro', Content: Player },
  { screen: 'reader', icon: 'book-outline', description: 'Reading mode, background, page number', Content: Reader },
  { screen: 'extensions', icon: 'extension-puzzle-outline', Content: Extensions },
  { screen: 'data', icon: 'server-outline', description: 'Backup, cache, storage', Content: DataAndStorage },
  ...(dnsAvailable ? [{ screen: 'network', icon: 'globe-outline', Content: Network } as const] : []),
  { screen: 'about', icon: 'information-circle-outline', description: 'Version, updates, community', Content: About },
  ...(__DEV__ ? [{ screen: 'example', icon: 'flask-outline', Content: Example } as const] : []),
];

/** iOS: an inset-grouped card per group; elsewhere Material's flat rows between separators */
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

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * Everything that configures the app; More keeps what's yours. iOS rows are plain, with their value or switch at the
 * end, as iOS Settings is; Android's carry an icon and a summary of what's inside.
 */
const Settings = () => {
  const router = useRouter();
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);
  const themeName = useThemeStore((state) => state.themeName);
  const pureBlack = usePureBlackBackground((state) => state.pureBlackBackground);
  const setPureBlack = usePureBlackBackground((state) => state.setPureBlackBackground);
  const episodeNotifications = usePreferencesStore((state) => state.episodeNotifications);
  const sources = useExtensionCounts();
  const dns = useNetworkStore((state) => state.dns);
  const customDns = useNetworkStore((state) => state.custom);
  const network = networkSummary({ dns, custom: customDns });
  const family = themeLabel(themeName);
  const modeLabel = THEME_MODES.find(({ value }) => value === mode)?.label ?? '';
  const icon = <T,>(name: T) => (IOS ? undefined : name);
  const summary = (text: string) => (IOS ? undefined : text);

  const go = (screen: SettingsScreen) => () => router.push(SETTINGS_SCREENS[screen].href);

  if (isTV) {
    const extensions = `${sources.installed} installed${sources.updates ? ` · ${plural(sources.updates, 'update')}` : ''}`;
    const descriptions: Partial<Record<SettingsScreen, string>> = {
      appearance: `${modeLabel} · ${family} theme`,
      extensions,
      network,
    };
    return (
      <SettingsTV
        panes={TV_PANES.map(({ screen, ...pane }) => ({
          ...pane,
          key: screen,
          title: SETTINGS_SCREENS[screen].title,
          description: descriptions[screen] ?? pane.description,
        }))}
      />
    );
  }

  return (
    <ThemedView testID="settings-screen">
      <ChoiceRowHost>
        <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: 32 }}>
          <Group first>
            <ChoiceRow<ThemeMode>
              testID="settings-row-theme-mode"
              icon={icon('contrast-outline' as const)}
              title="Appearance"
              options={THEME_MODES}
              value={mode}
              onChange={setMode}
              description={summary(`${modeLabel} · ${family} theme`)}
            />
            <NativeList.Item
              testID="settings-row-appearance"
              icon={icon('color-palette-outline' as const)}
              title="Theme"
              trailing={IOS ? family : undefined}
              description={summary('Accent colour, pure black, title language')}
              onPress={go('appearance')}
            />
            {IOS && isDarkTheme(themeName) && (
              <NativeList.Item
                testID="settings-row-pure-black"
                title="Pure black"
                toggle={{ value: pureBlack, onValueChange: setPureBlack }}
              />
            )}
          </Group>
          <Group>
            <NativeList.Item
              testID="settings-row-player"
              icon={icon('play-circle-outline' as const)}
              title={SETTINGS_SCREENS.player.title}
              description={summary('Speed, subtitles, skip intro')}
              onPress={go('player')}
            />
            <NativeList.Item
              testID="settings-row-reader"
              icon={icon('book-outline' as const)}
              title={SETTINGS_SCREENS.reader.title}
              description={summary('Reading mode, background, page number')}
              onPress={go('reader')}
            />
            <NativeList.Item
              testID="settings-row-extensions"
              icon={icon('extension-puzzle-outline' as const)}
              title={SETTINGS_SCREENS.extensions.title}
              badge={IOS && sources.updates ? String(sources.updates) : undefined}
              description={summary(
                `${sources.installed} installed${sources.updates ? ` · ${plural(sources.updates, 'update')}` : ''}`,
              )}
              onPress={go('extensions')}
            />
            {!isTV && (
              <NativeList.Item
                testID="settings-row-episode-notifications"
                icon={icon('notifications-outline' as const)}
                title="Notifications"
                description={summary('New episodes of favorites')}
                toggle={{ value: episodeNotifications, onValueChange: setEpisodeAlerts }}
              />
            )}
          </Group>
          <Group>
            <NativeList.Item
              testID="settings-row-data"
              icon={icon('server-outline' as const)}
              title={SETTINGS_SCREENS.data.title}
              description={summary('Backup, cache, storage')}
              onPress={go('data')}
            />
            {dnsAvailable && (
              <NativeList.Item
                testID="settings-row-network"
                icon={icon('globe-outline' as const)}
                title={SETTINGS_SCREENS.network.title}
                trailing={IOS ? network : undefined}
                description={summary(network)}
                onPress={go('network')}
              />
            )}
            <NativeList.Item
              testID="settings-row-about"
              icon={icon('information-circle-outline' as const)}
              title={SETTINGS_SCREENS.about.title}
              description={summary('Version, updates, community')}
              onPress={go('about')}
            />
            {__DEV__ && (
              <NativeList.Item
                testID="settings-row-example"
                icon={icon('flask-outline' as const)}
                title={SETTINGS_SCREENS.example.title}
                onPress={go('example')}
              />
            )}
          </Group>
        </ScrollView>
      </ChoiceRowHost>
    </ThemedView>
  );
};

export default Settings;
