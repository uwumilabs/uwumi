import { AppState } from 'react-native';
import { MediaType } from '@/constants/types';
import {
  continueWatchingEpisodeTitle,
  continueWatchingHref,
  continueWatchingStatus,
  continueWatchingTitle,
  leftToContinue,
} from '@/features/history/hooks/useHistory';
import { appShortcutsModule, type AppShortcut } from '@/modules/app-shortcuts/appShortcuts';
import { watchNextModule, type WatchNextItem } from '@/modules/watch-next/watchNext';
import { useContinueWatchingStore } from '@/stores/useContinueWatchingStore';
import { useWatchProgressStore } from '@/stores/useWatchProgressStore';
import { isMovieType } from '@/utils/media';
import { appLink, DOWNLOADS_LINK, searchHref, SETTINGS_SCREENS } from '@/utils/routes';
import { isTV } from '@/utils/tv';

// Launchers show four: the two latest shows, then Search and Downloads
const CONTINUE_SHORTCUTS = 2;
// About as many as a TV home row shows from one app
const WATCH_NEXT_ITEMS = 10;

/** Every media type's Continue watching, newest first */
const continuing = () => {
  const { progresses } = useWatchProgressStore.getState();
  return useContinueWatchingStore.getState().entries.flatMap((entry) => {
    const progress = progresses[entry.uniqueId];
    const finished = !!progress?.isCompleted;
    const title = continueWatchingTitle(entry);
    return title && leftToContinue(entry, finished) ? [{ entry, title, progress, finished }] : [];
  });
};

type Continuing = ReturnType<typeof continuing>[number];

const shortcuts = (): AppShortcut[] => [
  ...continuing()
    .slice(0, CONTINUE_SHORTCUTS)
    .map(({ entry, title, finished }) => ({
      id: `continue-${entry.key}`,
      title,
      subtitle: continueWatchingStatus(entry, finished).join(' · ') || undefined,
      icon: 'play' as const,
      link: appLink(continueWatchingHref(entry, finished)),
    })),
  { id: 'search', title: 'Search', icon: 'search', link: appLink(searchHref(MediaType.ANIME)) },
  { id: 'downloads', title: SETTINGS_SCREENS.downloads.title, icon: 'download', link: DOWNLOADS_LINK },
];

const wholeNumber = (value?: string) => (value && Number.isInteger(Number(value)) ? Number(value) : undefined);
const millis = (seconds?: number) => (seconds ? Math.round(seconds * 1000) : undefined);

// A finished episode offers the next one, which the show's page starts
const watchNextItem = ({ entry, title, progress, finished }: Continuing): WatchNextItem => {
  const movie = isMovieType(entry.watchParams.type);
  const show = {
    key: entry.key,
    contentId: entry.uniqueId,
    movie,
    title,
    poster: entry.showImage,
    link: appLink(continueWatchingHref(entry, finished)),
    lastWatchedAt: entry.updatedAt,
  };
  if (finished) return { ...show, kind: 'next' };
  const { seasonNumber, episodeNumber } = entry.watchParams;
  return {
    ...show,
    kind: 'continue',
    positionMs: millis(progress?.currentTime),
    durationMs: millis(progress?.duration),
    ...(!movie && {
      episodeTitle: continueWatchingEpisodeTitle(entry),
      seasonNumber: wholeNumber(seasonNumber),
      episodeNumber: wholeNumber(episodeNumber),
    }),
  };
};

const watchNextItems = () => continuing().slice(0, WATCH_NEXT_ITEMS).map(watchNextItem);

/**
 * Sends what `build` makes from Continue watching whenever it changes, at most every `delayMs` (progress is saved
 * every 5 s while playing), and at once as the app goes to the background, so the launcher shows where it was left
 */
const follow = <T>(build: () => T, send: (value: T) => Promise<void>, delayMs: number) => {
  let sent = '';
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = () => {
    clearTimeout(timer);
    timer = undefined;
    const value = build();
    const signature = JSON.stringify(value);
    if (signature === sent) return;
    send(value).then(
      () => {
        sent = signature;
      },
      (error) => console.warn('Continue watching outside the app failed:', error),
    );
  };
  const schedule = () => {
    timer ??= setTimeout(flush, delayMs);
  };
  useContinueWatchingStore.subscribe(schedule);
  useWatchProgressStore.subscribe(schedule);
  AppState.addEventListener('change', (status) => {
    if (status !== 'active') flush();
  });
  flush();
};

let started = false;

/** Continue watching outside the app: Android TV's Watch Next row, and the phone launcher's shortcuts */
export const startContinueWatchingElsewhere = () => {
  if (started) return;
  started = true;
  const watchNext = watchNextModule;
  const launcher = appShortcutsModule;
  if (isTV) {
    if (watchNext) follow(watchNextItems, (items) => watchNext.sync(items), 30_000);
  } else if (launcher) {
    follow(shortcuts, (items) => launcher.setShortcuts(items), 5_000);
  }
};
