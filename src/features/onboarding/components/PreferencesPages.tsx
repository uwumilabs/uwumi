import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { List as NativeList } from '@/components/native/list/List';
import { choiceLabel, type ChoiceOption } from '@/components/ui/ChoiceDialog';
import { ChoiceRow, ChoiceRowHost } from '@/components/ui/ChoiceRow';
import { TabRow } from '@/components/ui/HorizontalTabs';
import { SUBTITLE_LANGUAGES } from '@/constants/config';
import {
  AUTO_BACKUP_OPTIONS,
  backupFolderLabel,
  isPickerCancelled,
  needsBackupFolder,
  pickBackupFolder,
  supportsBackupFolder,
} from '@/features/data/backup';
import { DnsTestStatus } from '@/features/network/components/DnsTestStatus';
import { useDnsTest } from '@/features/network/hooks/useDnsTest';
import { serverAddress, serverUrl } from '@/features/network/servers';
import { useExternalSubtitleStore } from '@/stores/useExternalSubtitleStore';
import { useNetworkStore } from '@/stores/useNetworkStore';
import { usePreferencesStore, type TitleLanguage } from '@/stores/usePreferencesStore';
import { deviceSubtitleLanguage } from '@/utils/subtitles';
import { isTV } from '@/utils/tv';
import { OnboardingPage, type Flow } from './OnboardingPage';

// The illustration above shows a title in the language picked
const TITLES: { key: TitleLanguage; label: string }[] = [
  { key: 'english', label: 'English' },
  { key: 'romaji', label: 'Romaji' },
  { key: 'native', label: 'Native' },
];

const OFF = 'off';
const SUBTITLE_OPTIONS: ChoiceOption<string>[] = [
  { label: 'Off', value: OFF },
  ...SUBTITLE_LANGUAGES.map(({ name, code }) => ({ label: name, value: code })),
];

/** Title language, with the same title shown in it, and the language subtitles are looked up in */
export const PreferencesPage = ({ flow }: { flow: Flow }) => {
  const titleLanguage = usePreferencesStore((state) => state.titleLanguage);
  const setTitleLanguage = usePreferencesStore((state) => state.setTitleLanguage);
  const saved = useExternalSubtitleStore((state) => state.language);
  const setLanguage = useExternalSubtitleStore((state) => state.setLanguage);
  // Shown picked before it's saved; Continue keeps it
  const [device] = useState(deviceSubtitleLanguage);
  const language = saved ?? device;

  return (
    <ChoiceRowHost>
      <OnboardingPage
        testID="onboarding-preferences"
        title="Your preferences"
        body="Both can change later in Settings."
        primary={{
          testID: 'onboarding-preferences-continue',
          label: 'Continue',
          onPress: () => {
            if (!saved) setLanguage(device);
            flow.next();
          },
        }}>
        <View className="gap-2">
          <Text className="text-[13px] font-medium text-accent">Titles in</Text>
          <TabRow
            look="pill"
            testID="onboarding-title-language"
            tabs={TITLES}
            value={titleLanguage}
            onChange={(key) => {
              setTitleLanguage(key as TitleLanguage);
              flow.setScene({ titles: key as TitleLanguage });
            }}
          />
        </View>
        <View className="gap-2">
          <Text className="text-[13px] font-medium text-accent">Subtitles</Text>
          <NativeList variant="card">
            <ChoiceRow
              testID="onboarding-subtitle-language"
              title="Language"
              options={SUBTITLE_OPTIONS}
              value={language}
              onChange={(value) => setLanguage(value === OFF ? null : value)}
              description={choiceLabel(SUBTITLE_OPTIONS, language)}
            />
          </NativeList>
          <Text className="text-[13px] leading-[19px] text-subtle">
            From your phone&apos;s language. Used to find subtitles for films and shows, including downloads whose own
            subtitles are pictures that can&apos;t be saved.
          </Text>
        </View>
      </OnboardingPage>
    </ChoiceRowHost>
  );
};

/** Automatic backups, Weekly picked as the page opens, and on Android the folder they go to */
export const BackupPage = ({ flow }: { flow: Flow }) => {
  const backupFolderUri = usePreferencesStore((state) => state.backupFolderUri);
  const [days, setDays] = useState(7);
  const folder = supportsBackupFolder() && !isTV;

  const chooseFolder = async () => {
    try {
      await pickBackupFolder();
      return true;
    } catch (error) {
      if (!isPickerCancelled(error)) console.warn('Backup folder picker failed:', error);
      return false;
    }
  };

  const save = async () => {
    // Without a folder Android's automatic backups wait, so one is asked for now
    if (folder && needsBackupFolder({ autoBackupDays: days, backupFolderUri })) await chooseFolder();
    usePreferencesStore.getState().setAutoBackupDays(days);
    flow.next();
  };

  return (
    <OnboardingPage
      testID="onboarding-backup"
      title="Keep it safe"
      body="Your history and favorites live only on this phone. Back them up on their own, every so often."
      primary={{ testID: 'onboarding-backup-continue', label: 'Continue', onPress: () => void save() }}>
      <NativeList variant="card">
        {AUTO_BACKUP_OPTIONS.map(({ label, value }) => (
          <NativeList.Item
            key={value}
            testID="onboarding-backup-option"
            title={label}
            description={value === 7 ? 'Recommended' : undefined}
            selected={days === value}
            onPress={() => {
              setDays(value);
              flow.setScene({ backup: value ? label : 'Off' });
            }}
          />
        ))}
      </NativeList>
      {folder && (
        <NativeList variant="card">
          <NativeList.Item
            testID="onboarding-backup-folder"
            icon="folder-outline"
            title="Backup folder"
            description={backupFolderLabel(backupFolderUri) ?? 'Not chosen yet'}
            onPress={() => void chooseFolder()}
          />
        </NativeList>
      )}
    </OnboardingPage>
  );
};

const CLOUDFLARE = { dns: 'cloudflare', custom: null } as const;

/** Only when a check at the start found TMDB blocked: film and show pages won't load here without encrypted DNS */
export const NetworkPage = ({ flow }: { flow: Flow }) => {
  const [test, runTest] = useDnsTest(serverUrl(CLOUDFLARE));
  return (
    <OnboardingPage
      testID="onboarding-network"
      title="Film and show pages are blocked here"
      body="Your network blocks TMDB, where uwumi gets film and show details. Encrypted DNS finds it another way."
      primary={{
        testID: 'onboarding-network-use',
        label: 'Use Cloudflare',
        onPress: () => {
          useNetworkStore.getState().update({ dns: 'cloudflare', scope: 'meta' });
          flow.next();
        },
      }}
      secondary={{ testID: 'onboarding-network-skip', label: 'Not now', onPress: flow.next }}>
      <NativeList variant="card">
        <NativeList.Item testID="onboarding-network-server" title="Encrypted DNS" description="Cloudflare · 1.1.1.1" />
        <NativeList.Item
          testID="onboarding-network-test"
          title="Test"
          description="Reach TMDB through Cloudflare"
          chevron={false}
          trailingLoading={test.state === 'checking'}
          onPress={() => void runTest()}
        />
      </NativeList>
      {test.state !== 'idle' && <DnsTestStatus test={test} name={serverAddress(CLOUDFLARE)} system={false} />}
      <Text className="text-[13px] leading-[19px] text-subtle">
        Only film and show info goes through it; everything else uses your network as usual. Change it in Settings ›
        Network.
      </Text>
    </OnboardingPage>
  );
};
