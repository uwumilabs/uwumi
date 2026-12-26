import { useQuery } from '@tanstack/react-query';
import { EXTERNAL_LINKS } from '@/constants/config';
import { fetchJson } from '@/lib/http';

const BUILDS = ['play', 'github'] as const;
const PLATFORMS = ['android', 'tv', 'ios'] as const;

type AnnouncementBuild = (typeof BUILDS)[number];
type AnnouncementPlatform = (typeof PLATFORMS)[number];

/** One post in the website's `announcements.json` (dash/public); src/features/announcements/README.md has the format */
export interface Announcement {
  id: string;
  /** The day it shows from, yyyy-mm-dd */
  date: string;
  title: string;
  body: string;
  level: 'info' | 'warning';
  link?: { label: string; url: string };
  /** Who it's for; unset is everyone */
  builds?: AnnouncementBuild[];
  platforms?: AnnouncementPlatform[];
  /** App versions, both ends included */
  versions?: { min?: string; max?: string };
  /** The last day it shows, yyyy-mm-dd */
  until?: string;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const VERSION = /^\d+(\.\d+)*(-[0-9A-Za-z.-]+)?$/;
// Posts are re-read on this schedule while the app is open, so one posted (or one whose day comes) shows within it
const REFRESH_MS = 30 * 60 * 1000;

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;

// Targeting the app can't read (a typo, a string where a list goes) narrows a post rather than widening it, so one
// meant for GitHub builds can't reach the Play build by mistake
const pick = <T extends string>(value: unknown, known: readonly T[]) =>
  value === undefined
    ? undefined
    : Array.isArray(value)
      ? value.filter((item): item is T => known.includes(item as T))
      : [];

const fits = (value: unknown, pattern: RegExp) =>
  value === undefined || (typeof value === 'string' && pattern.test(value));

/** A post as the file has it, or null when it's malformed: one bad entry doesn't hide the rest */
const readAnnouncement = (entry: unknown): Announcement | null => {
  if (typeof entry !== 'object' || entry === null) return null;
  const post = entry as Record<string, unknown>;
  if (!isText(post.id) || !isText(post.title) || !isText(post.body)) return null;
  if (typeof post.date !== 'string' || !DAY.test(post.date)) return null;
  const link = post.link as { label?: unknown; url?: unknown } | undefined;
  const versions = post.versions ?? {};
  if (typeof versions !== 'object' || Array.isArray(versions)) return null;
  const { min, max } = versions as { min?: unknown; max?: unknown };
  if (!fits(min, VERSION) || !fits(max, VERSION) || !fits(post.until, DAY)) return null;
  return {
    id: post.id,
    date: post.date,
    title: post.title.trim(),
    body: post.body.trim(),
    level: post.level === 'warning' ? 'warning' : 'info',
    link:
      link && isText(link.label) && typeof link.url === 'string' && link.url.startsWith('https://')
        ? { label: link.label, url: link.url }
        : undefined,
    builds: pick(post.builds, BUILDS),
    platforms: pick(post.platforms, PLATFORMS),
    versions: { min: min as string | undefined, max: max as string | undefined },
    until: post.until as string | undefined,
  };
};

const fetchAnnouncements = async () => {
  const file = await fetchJson<{ announcements?: unknown }>(EXTERNAL_LINKS.ANNOUNCEMENTS, {
    headers: { 'Cache-Control': 'no-cache' },
  });
  const entries = Array.isArray(file?.announcements) ? file.announcements : [];
  return entries.map(readAnnouncement).filter((post): post is Announcement => post !== null);
};

/** Every post on the website, for every install; `useShownAnnouncements` keeps this install's */
export const useAnnouncements = () =>
  useQuery({
    queryKey: ['announcements'],
    queryFn: fetchAnnouncements,
    staleTime: REFRESH_MS,
    refetchInterval: REFRESH_MS,
  });
