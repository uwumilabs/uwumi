import { Platform } from 'react-native';
import { useAnnouncements, type Announcement } from '@/api/announcementQueries';
import { IS_PLAY_BUILD } from '@/constants/config';
import { useAnnouncementStore } from '@/features/announcements/stores/useAnnouncementStore';
import { localDay } from '@/utils/format';
import { isTV } from '@/utils/tv';
import { APP_VERSION, compareVersions } from '@/utils/version';

const BUILD = IS_PLAY_BUILD ? 'play' : 'github';
const PLATFORM = isTV ? 'tv' : Platform.OS === 'ios' ? 'ios' : 'android';

const isForThisInstall = ({ date, until, builds, platforms, versions }: Announcement, day: string) =>
  date <= day &&
  (!until || day <= until) &&
  (!builds || builds.includes(BUILD)) &&
  (!platforms || platforms.includes(PLATFORM)) &&
  (!versions?.min || compareVersions(APP_VERSION, versions.min) >= 0) &&
  (!versions?.max || compareVersions(APP_VERSION, versions.max) <= 0);

/** The posts for this install today, newest first, and the ones not read yet */
export const useShownAnnouncements = () => {
  const query = useAnnouncements();
  const seen = useAnnouncementStore((state) => state.seen);
  // The latest fetch's day rather than the clock's: the React Compiler memoizes this with the posts, so a clock read
  // here would stop at the first render
  const day = localDay(new Date(query.dataUpdatedAt));
  const announcements = (query.data ?? [])
    .filter((post) => isForThisInstall(post, day))
    .sort((a, b) => b.date.localeCompare(a.date));
  const unread = announcements.filter(({ id }) => !seen.includes(id));
  return { announcements, unread, query };
};
