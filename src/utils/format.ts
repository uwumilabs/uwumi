export const formatTime = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  return `${m}:${s.toString().padStart(2, '0')}`;
};

export const hexToRGB = (hex: string, alpha?: number): string => {
  const cleanHex = hex.replace('#', '');
  const fullHex =
    cleanHex.length === 3
      ? cleanHex
          .split('')
          .map((char) => char + char)
          .join('')
      : cleanHex;
  const r = parseInt(fullHex.substring(0, 2), 16);
  const g = parseInt(fullHex.substring(2, 4), 16);
  const b = parseInt(fullHex.substring(4, 6), 16);
  return alpha !== undefined ? `rgba(${r}, ${g}, ${b}, ${alpha})` : `rgb(${r}, ${g}, ${b})`;
};

// Decimal units (1 GB = 1000 MB), as Android's and iOS's storage screens count them
export const formatBytes = (bytes: number, decimals = 2) => {
  if (bytes <= 0) return '0 B';
  const k = 1000;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(decimals))} ${sizes[i]}`;
};

/** Providers return the description as HTML (or, for some manga, keyed by language). */
export const descriptionText = (description: unknown): string => {
  const raw =
    typeof description === 'string'
      ? description
      : description && typeof description === 'object'
        ? String((description as Record<string, unknown>).en ?? Object.values(description)[0] ?? '')
        : '';
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

const monthFormat = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short' });
const dayFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

/** A date with only the parts that are known, as AniList gives them: "Mar 4, 2028", "Mar 2028" or "2028" */
export const partialDate = (date?: { year?: number | null; month?: number | null; day?: number | null } | null) => {
  if (!date?.year) return undefined;
  if (!date.month) return String(date.year);
  return (date.day ? dayFormat : monthFormat).format(new Date(date.year, date.month - 1, date.day ?? 1));
};

/** A full date as TMDB gives it ("2026-07-17"), on that day wherever the device is; nothing for a bare year */
export const calendarDate = (value: unknown) => {
  const [, year, month, day] = String(value ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/) ?? [];
  return year ? partialDate({ year: Number(year), month: Number(month), day: Number(day) }) : undefined;
};

const pad = (value: number) => String(value).padStart(2, '0');

/** `2026-12-26` on this device's clock */
export const localDay = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** `14:05:09`, its parts joined by `separator` */
export const localClock = (date: Date, separator: string) =>
  [date.getHours(), date.getMinutes(), date.getSeconds()].map(pad).join(separator);

/** "1 extension", "3 extensions": a count with its noun */
export const countOf = (count: number, one: string, many = `${one}s`) =>
  `${count.toLocaleString()} ${count === 1 ? one : many}`;

export const withoutScheme = (url: string) => url.replace(/^https?:\/\//, '');
