import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/heroui';
import { IoniconsIcon } from '@/components/ui/Icons';
import { TabRow } from '@/components/ui/HorizontalTabs';
import { showUndoToast } from '@/components/ui/UndoToast';
import {
  AUTO_BACKUP_OPTIONS,
  backupFolderLabel,
  chooseBackupFolder,
  needsBackupFolder,
  runAutoBackupIfDue,
  supportsBackupFolder,
} from '@/features/data/backup';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useContinueWatchingStore } from '@/stores/useContinueWatchingStore';
import { useFavoriteStore } from '@/stores/useFavoriteStore';
import { useMangaProgressStore } from '@/stores/useMangaProgressStore';
import { useOnboardingStore } from '@/stores/useOnboardingStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useWatchProgressStore } from '@/stores/useWatchProgressStore';
import { fadeOut } from '@/utils/motion';

const FREQUENCIES = AUTO_BACKUP_OPTIONS.filter(({ value }) => value > 0).map(({ label, value }) => ({
  key: String(value),
  label,
}));

const lifeLine = (history: boolean, favorites: number) => {
  const theirs = `${favorites} ${favorites === 1 ? 'favorite' : 'favorites'}`;
  if (history && favorites) return `Your history and ${theirs} live only on this phone.`;
  if (favorites) return `Your ${theirs} ${favorites === 1 ? 'lives' : 'live'} only on this phone.`;
  return 'Your history lives only on this phone.';
};

/**
 * Home, once: automatic backups offered to people who have a history or favorites and have them off. Answered either
 * way it doesn't come back (Settings › Data and storage keeps the option); setup asks the same itself.
 */
export const AutoBackupCard = () => {
  const theme = useCurrentTheme();
  const { toast } = useToast();
  const answered = useOnboardingStore((state) => state.backupCardAnswered);
  const autoBackupDays = usePreferencesStore((state) => state.autoBackupDays);
  const backupFolderUri = usePreferencesStore((state) => state.backupFolderUri);
  const favorites = useFavoriteStore((state) => state.favorites.length);
  const watched = useContinueWatchingStore((state) => state.entries.length > 0);
  const progress = useWatchProgressStore((state) => Object.keys(state.progresses).length > 0);
  const read = useMangaProgressStore((state) =>
    Object.values(state.progress).some((entry) => entry.title && !entry.hidden),
  );
  const [days, setDays] = useState(7);
  const history = watched || progress || read;
  const folder = supportsBackupFolder();

  if (answered || autoBackupDays > 0 || (!history && !favorites)) return null;

  const answer = () => useOnboardingStore.getState().setBackupCardAnswered(true);

  const turnOn = async () => {
    // Where backups go to a chosen folder, they wait without one: it's asked for first, and closing the picker keeps the
    // card up
    if (needsBackupFolder({ autoBackupDays: days, backupFolderUri }) && !(await chooseBackupFolder())) return;
    usePreferencesStore.getState().setAutoBackupDays(days);
    answer();
    void runAutoBackupIfDue();
    const often = FREQUENCIES.find(({ key }) => key === String(days))?.label.toLowerCase() ?? '';
    // The folder's own name: its whole path doesn't fit the toast's one line
    const where =
      backupFolderLabel(usePreferencesStore.getState().backupFolderUri)?.split('/').pop() ?? "uwumi's folder";
    showUndoToast(toast, `Backing up ${often} to ${where}`, () => {
      usePreferencesStore.getState().setAutoBackupDays(0);
      useOnboardingStore.getState().setBackupCardAnswered(false);
    });
  };

  return (
    <Animated.View testID="home-backup-card" exiting={fadeOut} className="mx-3 gap-4 rounded-3xl bg-surface p-4">
      <View className="flex-row gap-3">
        <IoniconsIcon name="shield-checkmark-outline" size={24} color={theme.accent} />
        <View className="flex-1 gap-1">
          <Text className="text-[17px] font-semibold text-foreground">Back up automatically?</Text>
          <Text className="text-sm leading-5 text-muted">{lifeLine(history, favorites)}</Text>
        </View>
        <Pressable
          testID="home-backup-card-close"
          accessibilityRole="button"
          accessibilityLabel="Close"
          hitSlop={8}
          onPress={answer}>
          <IoniconsIcon name="close" size={22} color={theme.muted} />
        </Pressable>
      </View>
      <TabRow
        testID="home-backup-card-frequency"
        look="pill"
        tabs={FREQUENCIES}
        value={String(days)}
        onChange={(key) => setDays(Number(key))}
      />
      {folder && (
        <View className="flex-row items-center gap-3 rounded-2xl bg-surface-secondary py-2 pl-4 pr-1">
          <IoniconsIcon name="folder-outline" size={20} color={theme.accent} />
          <View className="flex-1">
            <Text className="text-[15px] text-foreground">Backup folder</Text>
            <Text className="text-xs text-muted" numberOfLines={1}>
              {backupFolderLabel(backupFolderUri) ?? 'Not chosen yet'}
            </Text>
          </View>
          <Button testID="home-backup-card-folder" variant="ghost" size="sm" onPress={() => void chooseBackupFolder()}>
            <Button.Label className="text-accent">Choose</Button.Label>
          </Button>
        </View>
      )}
      <View className="flex-row justify-end gap-2">
        <Button testID="home-backup-card-not-now" variant="ghost" onPress={answer}>
          <Button.Label className="text-accent">Not now</Button.Label>
        </Button>
        <Button testID="home-backup-card-turn-on" onPress={() => void turnOn()}>
          <Button.Label>Turn on</Button.Label>
        </Button>
      </View>
    </Animated.View>
  );
};
