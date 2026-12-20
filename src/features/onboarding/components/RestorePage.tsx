import React, { useState } from 'react';
import { Text } from 'react-native';
import { IoniconsIcon } from '@/components/ui/Icons';
import { missingExtensions, pickBackup, restoreBackup, type Backup } from '@/features/data/backup';
import { missingRepositories } from '@/stores/useExtensionStore';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { OnboardingPage, SetupCard, SetupRow, type Flow } from './OnboardingPage';

type Step = 'pick' | 'confirm' | 'busy' | 'done' | 'failed';
type Result = Awaited<ReturnType<typeof restoreBackup>>;

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const count = (value: number, one: string, many: string) => `${value.toLocaleString()} ${value === 1 ? one : many}`;

/**
 * Restore a backup: pick the file, see what it brings back (every repository named, as a backup can carry someone
 * else's), restore. Done, the repository and extension pages drop out: the backup brought both.
 */
export const RestorePage = ({ flow, onRestored }: { flow: Flow; onRestored: () => void }) => {
  const theme = useCurrentTheme();
  const [step, setStepState] = useState<Step>('pick');
  const [backup, setBackup] = useState<Backup | null>(null);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState('');
  const [result, setResult] = useState<Result | null>(null);

  const setStep = (next: Step) => {
    setStepState(next);
    flow.setScene({ restore: next });
  };

  const choose = async () => {
    try {
      const picked = await pickBackup();
      if (!picked) return;
      setBackup(picked);
      setStep('confirm');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
      setStep('failed');
    }
  };

  const restore = async () => {
    if (!backup) return;
    setStep('busy');
    const restored = await restoreBackup(backup, (done, total) => setProgress(`Extensions · ${done} of ${total}`));
    setResult(restored);
    setStep('done');
    onRestored();
  };

  const tick = <IoniconsIcon name="checkmark" size={20} color={theme.success} />;

  if (step === 'confirm' && backup) {
    const repositories = missingRepositories(backup.repositories);
    const extensions = missingExtensions(backup).length;
    const library = backup.library;
    return (
      <OnboardingPage
        testID="onboarding-restore-confirm"
        title="Restore this backup?"
        body={`Saved ${dateFormat.format(new Date(backup.createdAt))}. It replaces this phone's library and settings.`}
        primary={{ testID: 'onboarding-restore', label: 'Restore', onPress: restore }}
        secondary={{ testID: 'onboarding-restore-other', label: 'Choose another file', onPress: choose }}>
        <SetupCard>
          <SetupRow
            icon={tick}
            label="Watch history"
            value={count(library?.continueWatching?.length ?? 0, 'show', 'shows')}
          />
          <SetupRow icon={tick} label="Favorites" value={count(library?.favorites?.length ?? 0, 'title', 'titles')} />
          <SetupRow
            icon={tick}
            label="Settings"
            value="Player, reader, look"
            last={!repositories.length && !extensions}
          />
          {extensions > 0 && (
            <SetupRow
              icon={tick}
              label="Extensions"
              value={count(extensions, 'to install', 'to install')}
              last={!repositories.length}
            />
          )}
          {repositories.length > 0 && (
            <SetupRow
              icon={tick}
              label="Repositories"
              value={repositories.map(({ name, url }) => name ?? url.replace(/^https?:\/\//, '')).join(', ')}
              last
            />
          )}
        </SetupCard>
        {repositories.length > 0 && (
          <Text className="text-[13px] leading-[19px] text-subtle">
            Repositories come back with their keys and are trusted again. Restore only a backup you made.
          </Text>
        )}
      </OnboardingPage>
    );
  }

  if (step === 'busy') {
    return (
      <OnboardingPage
        testID="onboarding-restoring"
        title="Restoring…"
        body="Putting back your library and settings, then installing your extensions. Keep uwumi open."
        primary={{
          testID: 'onboarding-restoring-wait',
          label: progress || 'Restoring…',
          onPress: () => {},
          busy: true,
        }}
      />
    );
  }

  if (step === 'done' && result) {
    const failed = result.failedExtensions.length;
    return (
      <OnboardingPage
        testID="onboarding-restored"
        title="Welcome back"
        body={[
          `${count(result.favorites, 'favorite', 'favorites')} and your history are back`,
          result.extensions ? `, with ${count(result.extensions, 'extension', 'extensions')} installed` : '',
          failed
            ? `. ${count(failed, "extension couldn't", "extensions couldn't")} install: try again in Settings › Extensions.`
            : '.',
        ].join('')}
        primary={{ testID: 'onboarding-restored-continue', label: 'Continue', onPress: flow.next }}
      />
    );
  }

  if (step === 'failed') {
    return (
      <OnboardingPage
        testID="onboarding-restore-failed"
        title={error || "That file didn't restore"}
        body="Pick the file uwumi saved: its name starts with uwumi_ and ends in .json. Nothing on this phone changed."
        primary={{ testID: 'onboarding-restore-retry', label: 'Choose another file', onPress: choose }}
      />
    );
  }

  return (
    <OnboardingPage
      testID="onboarding-restore-pick"
      title="Restore a backup"
      body="Moving to a new phone, or between the Play Store and GitHub versions of uwumi? A backup brings your history, favorites, settings and repositories with you."
      primary={{ testID: 'onboarding-restore-choose', label: 'Choose backup file', onPress: choose }}>
      <SetupCard>
        <SetupRow
          icon={<IoniconsIcon name="information-circle-outline" size={20} color={theme.accent} />}
          label="Coming from the other version? Back up there first: Settings › Data and storage › Create backup."
          last
        />
      </SetupCard>
    </OnboardingPage>
  );
};
