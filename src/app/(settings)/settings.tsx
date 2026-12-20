import React, { useState } from 'react';
import { SETTINGS_SCREENS, type SettingsScreen } from '@/utils/routes';
import { Platform, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { List as NativeList } from '@/components/native/list/List';
import { Separator } from '@/components/native/separator/Separator';
import { ChoiceRow, ChoiceRowHost } from '@/components/ui/ChoiceRow';
import { ThemedView } from '@/components/ui/ui-primitives';
import { setEpisodeAlerts } from '@/features/favorites/episodeAlerts';
import { useExtensionCounts } from '@/stores/useExtensionStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useNetworkStore } from '@/stores/useNetworkStore';
import { runSetupAgain } from '@/stores/useOnboardingStore';
import { dnsAvailable } from '@/lib/dns';
import { networkSummary } from '@/features/network/servers';
import { themeLabel, THEME_MODES, useThemeStore, type ThemeMode } from '@/stores/useThemeStore';
import { isTV } from '@/utils/tv';
import { SettingsTV, type SettingsPane } from '@/features/settings/components/SettingsTV';
import { SettingsPaneContext } from '@/features/settings/settingsPane';
import { showsTwoPanes, SIDE_PANE_WIDTH } from '@/utils/layout';
import { useShownWindowDimensions } from '@/hooks/useShownWindowDimensions';
import Appearance from './appearance';
import Player from './player';
import Reader from './reader';
import Extensions from './extensions';
import DataAndStorage from './data';
import Network from './network';
import About from './about';
import Developer from './developer';
import Example from './example';

const IOS = Platform.OS === 'ios' && !isTV;

type Pane = Omit<SettingsPane, 'key' | 'title'> & { screen: SettingsScreen };

/** The screens that show beside the rows: TV's rows, in order, and a wide window's right pane */
const PANES: Pane[] = [
  { screen: 'appearance', icon: 'color-palette-outline', Content: Appearance },
  { screen: 'player', icon: 'play-circle-outline', description: 'Speed, subtitles, skip intro', Content: Player },
  { screen: 'reader', icon: 'book-outline', description: 'Reading mode, background, page number', Content: Reader },
  { screen: 'extensions', icon: 'extension-puzzle-outline', Content: Extensions },
  { screen: 'data', icon: 'server-outline', description: 'Backup, cache, storage', Content: DataAndStorage },
  ...(dnsAvailable ? [{ screen: 'network', icon: 'globe-outline', Content: Network } as const] : []),
  { screen: 'about', icon: 'information-circle-outline', description: 'Version, updates, community', Content: About },
  { screen: 'developer', icon: 'code-slash-outline', description: 'Errors and warnings', Content: Developer },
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
  const episodeNotifications = usePreferencesStore((state) => state.episodeNotifications);
  const sources = useExtensionCounts();
  const dns = useNetworkStore((state) => state.dns);
  const customDns = useNetworkStore((state) => state.custom);
  const network = networkSummary({ dns, custom: customDns });
  const family = themeLabel(themeName);
  const modeLabel = THEME_MODES.find(({ value }) => value === mode)?.label ?? '';
  const icon = <T,>(name: T) => (IOS ? undefined : name);
  const summary = (text: string) => (IOS ? undefined : text);

  // A wide window shows the screen a row opens beside the rows, the first one to start with
  const twoPanes = showsTwoPanes(useShownWindowDimensions().width);
  const [shown, setShown] = useState<SettingsScreen>(PANES[0].screen);
  const go = (screen: SettingsScreen) => () =>
    twoPanes ? setShown(screen) : router.push(SETTINGS_SCREENS[screen].href);

  if (isTV) {
    const extensions = `${sources.installed} installed${sources.updates ? ` · ${plural(sources.updates, 'update')}` : ''}`;
    const descriptions: Partial<Record<SettingsScreen, string>> = {
      appearance: `${modeLabel} · ${family} theme`,
      extensions,
      network,
    };
    return (
      <SettingsTV
        panes={PANES.map(({ screen, ...pane }) => ({
          ...pane,
          key: screen,
          title: SETTINGS_SCREENS[screen].title,
          description: descriptions[screen] ?? pane.description,
        }))}
      />
    );
  }

  const rows = (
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
          testID="settings-row-setup"
          icon={icon('sparkles-outline' as const)}
          title="Run setup again"
          description={summary('Repositories, extensions, preferences, backups')}
          onPress={runSetupAgain}
        />
        <NativeList.Item
          testID="settings-row-about"
          icon={icon('information-circle-outline' as const)}
          title={SETTINGS_SCREENS.about.title}
          description={summary('Version, updates, community')}
          onPress={go('about')}
        />
        <NativeList.Item
          testID="settings-row-developer"
          icon={icon('code-slash-outline' as const)}
          title={SETTINGS_SCREENS.developer.title}
          description={summary('Errors and warnings')}
          onPress={go('developer')}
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
  );
  const Pane = twoPanes ? PANES.find(({ screen }) => screen === shown)?.Content : undefined;

  return (
    <ThemedView testID="settings-screen">
      <ChoiceRowHost>
        {Pane ? (
          <View className="flex-1 flex-row">
            <View style={{ width: SIDE_PANE_WIDTH }}>{rows}</View>
            <View className="flex-1 border-l border-border">
              <Text className="px-4 pb-1 pt-4 text-[22px] font-bold text-foreground">
                {SETTINGS_SCREENS[shown].title}
              </Text>
              <SettingsPaneContext value>
                <Pane key={shown} />
              </SettingsPaneContext>
            </View>
          </View>
        ) : (
          rows
        )}
      </ChoiceRowHost>
    </ThemedView>
  );
};

export default Settings;
