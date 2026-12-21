import { create } from 'zustand';
import { storage } from '@/lib/MMKV';

const INCOGNITO_KEY = 'incognito';
const DOWNLOADED_ONLY_KEY = 'downloadedOnly';
const EPISODE_NOTIFICATIONS_KEY = 'episodeNotifications';
const CLEAR_CACHE_ON_LAUNCH_KEY = 'clearCacheOnLaunch';
const AUTO_UPDATE_EXTENSIONS_KEY = 'autoUpdateExtensions';
const AUTO_BACKUP_DAYS_KEY = 'autoBackupDays';
const BACKUP_FOLDER_KEY = 'backupFolderUri';
const LAST_AUTO_BACKUP_KEY = 'lastAutoBackupAt';
const TITLE_LANGUAGE_KEY = 'titleLanguage';

/** Which of a title's names to show: AniList gives English, romaji and native ones */
export type TitleLanguage = 'english' | 'romaji' | 'native';
export const TITLE_LANGUAGE_OPTIONS: { label: string; value: TitleLanguage }[] = [
  { label: 'English', value: 'english' },
  { label: 'Romaji', value: 'romaji' },
  { label: 'Native', value: 'native' },
];
const savedTitleLanguage = storage.getString(TITLE_LANGUAGE_KEY);

interface PreferencesState {
  /** Pauses watch history: the player saves no progress and records no Continue Watching entry */
  incognito: boolean;
  /** Favorites, Continue Watching and History only show titles with a finished download */
  downloadedOnly: boolean;
  /** A notification when a favorite's next episode airs */
  episodeNotifications: boolean;
  clearCacheOnLaunch: boolean;
  /** Installs extension updates as the registry check finds them */
  autoUpdateExtensions: boolean;
  titleLanguage: TitleLanguage;
  setTitleLanguage: (value: TitleLanguage) => void;
  setIncognito: (value: boolean) => void;
  setDownloadedOnly: (value: boolean) => void;
  setEpisodeNotifications: (value: boolean) => void;
  setClearCacheOnLaunch: (value: boolean) => void;
  setAutoUpdateExtensions: (value: boolean) => void;
  /** Days between automatic backups; 0 turns them off */
  autoBackupDays: number;
  /**
   * The folder backups go to, picked once, outside uwumi's own storage so they survive an uninstall: its URI on
   * Android, a bookmark of it on iOS
   */
  backupFolderUri: string | null;
  lastAutoBackupAt: number;
  setAutoBackupDays: (days: number) => void;
  setBackupFolderUri: (uri: string | null) => void;
  setLastAutoBackupAt: (time: number) => void;
}

export const usePreferencesStore = create<PreferencesState>()((set) => ({
  incognito: storage.getBoolean(INCOGNITO_KEY) ?? false,
  downloadedOnly: storage.getBoolean(DOWNLOADED_ONLY_KEY) ?? false,
  episodeNotifications: storage.getBoolean(EPISODE_NOTIFICATIONS_KEY) ?? true,
  clearCacheOnLaunch: storage.getBoolean(CLEAR_CACHE_ON_LAUNCH_KEY) ?? false,
  autoUpdateExtensions: storage.getBoolean(AUTO_UPDATE_EXTENSIONS_KEY) ?? true,
  titleLanguage: TITLE_LANGUAGE_OPTIONS.find(({ value }) => value === savedTitleLanguage)?.value ?? 'english',
  setTitleLanguage: (value) => {
    storage.set(TITLE_LANGUAGE_KEY, value);
    set({ titleLanguage: value });
  },
  autoBackupDays: storage.getNumber(AUTO_BACKUP_DAYS_KEY) ?? 0,
  backupFolderUri: storage.getString(BACKUP_FOLDER_KEY) ?? null,
  lastAutoBackupAt: storage.getNumber(LAST_AUTO_BACKUP_KEY) ?? 0,
  setIncognito: (value) => {
    storage.set(INCOGNITO_KEY, value);
    set({ incognito: value });
  },
  setDownloadedOnly: (value) => {
    storage.set(DOWNLOADED_ONLY_KEY, value);
    set({ downloadedOnly: value });
  },
  setEpisodeNotifications: (value) => {
    storage.set(EPISODE_NOTIFICATIONS_KEY, value);
    set({ episodeNotifications: value });
  },
  setClearCacheOnLaunch: (value) => {
    storage.set(CLEAR_CACHE_ON_LAUNCH_KEY, value);
    set({ clearCacheOnLaunch: value });
  },
  setAutoUpdateExtensions: (value) => {
    storage.set(AUTO_UPDATE_EXTENSIONS_KEY, value);
    set({ autoUpdateExtensions: value });
  },
  setAutoBackupDays: (days) => {
    storage.set(AUTO_BACKUP_DAYS_KEY, days);
    set({ autoBackupDays: days });
  },
  setBackupFolderUri: (uri) => {
    if (uri) storage.set(BACKUP_FOLDER_KEY, uri);
    else storage.remove(BACKUP_FOLDER_KEY);
    set({ backupFolderUri: uri });
  },
  setLastAutoBackupAt: (time) => {
    storage.set(LAST_AUTO_BACKUP_KEY, time);
    set({ lastAutoBackupAt: time });
  },
}));
