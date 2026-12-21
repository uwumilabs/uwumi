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
  chooseBackupFolder,
  needsBackupFolder,
  RECOMMENDED_BACKUP_DAYS,
  supportsBackupFolder,
} from '@/features/data/backup';
import { DnsTestStatus } from '@/features/network/components/DnsTestStatus';
import { useDnsTest } from '@/features/network/hooks/useDnsTest';
import { networkSummary, serverAddress, serverUrl } from '@/features/network/servers';
import { useExternalSubtitleStore } from '@/stores/useExternalSubtitleStore';
import { useNetworkStore } from '@/stores/useNetworkStore';
import { useOnboardingStore } from '@/stores/useOnboardingStore';
import { TITLE_LANGUAGE_OPTIONS, usePreferencesStore, type TitleLanguage } from '@/stores/usePreferencesStore';
import { deviceSubtitleLanguage } from '@/utils/subtitles';
import { OnboardingPage, type Flow } from './OnboardingPage';

const TITLE_TABS = TITLE_LANGUAGE_OPTIONS.map(({ label, value }) => ({ key: value, label }));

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
            tabs={TITLE_TABS}
            value={titleLanguage}
            onChange={(key) => setTitleLanguage(key as TitleLanguage)}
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

/** Automatic backups, Weekly picked as the page opens, and where a folder can be chosen, the one they go to */
export const BackupPage = ({ flow }: { flow: Flow }) => {
  const backupFolderUri = usePreferencesStore((state) => state.backupFolderUri);
  const [days, setDays] = useState(RECOMMENDED_BACKUP_DAYS);
  const folder = supportsBackupFolder();

  const save = async () => {
    // Without a folder automatic backups wait, so one is asked for; closing the picker doesn't hold setup up
    if (needsBackupFolder({ autoBackupDays: days, backupFolderUri })) await chooseBackupFolder();
    usePreferencesStore.getState().setAutoBackupDays(days);
    useOnboardingStore.getState().setBackupCardAnswered(true);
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
            description={value === RECOMMENDED_BACKUP_DAYS ? 'Recommended' : undefined}
            selected={days === value}
            onPress={() => {
              setDays(value);
              flow.setScene({ backup: value });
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
            onPress={() => void chooseBackupFolder()}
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
        label: `Use ${networkSummary(CLOUDFLARE)}`,
        onPress: () => {
          useNetworkStore.getState().update({ dns: CLOUDFLARE.dns, scope: 'meta' });
          flow.next();
        },
      }}
      secondary={{ testID: 'onboarding-network-skip', label: 'Not now', onPress: flow.next }}>
      <NativeList variant="card">
        <NativeList.Item
          testID="onboarding-network-server"
          title="Encrypted DNS"
          description={`${networkSummary(CLOUDFLARE)} · ${serverAddress(CLOUDFLARE)}`}
        />
        <NativeList.Item
          testID="onboarding-network-test"
          title="Test"
          description={`Reach TMDB through ${networkSummary(CLOUDFLARE)}`}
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
