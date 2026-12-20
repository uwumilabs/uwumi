import { SUB_LANGUAGE } from '@/constants/config';
import type { SubtitleTrack } from '@/constants/types';

type SubtitleFormat = NonNullable<SubtitleTrack['format']>;

// The files a viewer can add. iOS's player reads only WebVTT, so a picked SubRip file is converted (srtToVtt)
const SUBTITLE_EXTENSIONS: SubtitleFormat[] = ['srt', 'vtt'];

/** For a hint */
export const SUBTITLE_FILE_TYPES = SUBTITLE_EXTENSIONS.map((extension) => `.${extension}`).join(' or ');

/**
 * A subtitle file's format from its name or URL. Providers often leave it out of the URL; then it's unset, and the
 * player tells from the file.
 */
export const subtitleFormat = (name: string): SubtitleFormat | undefined => {
  const extension = name.split(/[?#]/)[0].split('/').pop()?.split('.').pop()?.toLowerCase();
  return SUBTITLE_EXTENSIONS.find((format) => format === extension);
};

export const isSubtitleFile = (name: string) => subtitleFormat(name) !== undefined;

/** SubRip as WebVTT: a header, and timestamps with a full stop and two-digit hours */
export const srtToVtt = (srt: string) =>
  `WEBVTT\n\n${srt
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .replace(
      /(\d+):(\d{2}):(\d{2}),(\d{3})/g,
      (_, hours: string, minutes: string, seconds: string, ms: string) =>
        `${hours.padStart(2, '0')}:${minutes}:${seconds}.${ms}`,
    )}`;

// OpenSubtitles' own ids for regional variants, which aren't ISO 639-2
const ISO_FOR_OPENSUBTITLES_ID: Record<string, string> = {
  pob: 'por',
  pom: 'por',
  spn: 'spa',
  spl: 'spa',
  scc: 'srp',
  zhc: 'chi',
  zht: 'chi',
  zhe: 'chi',
};

// Longest first, so "Portuguese (BR)" isn't taken for "Portuguese"
const LANGUAGE_NAMES = (Object.keys(SUB_LANGUAGE) as (keyof typeof SUB_LANGUAGE)[]).sort((a, b) => b.length - a.length);

// Languages by their own names, as some providers label tracks (PrimeMirror: "हिन्दी", "தமிழ்" with no code). Without a
// code a download's track is "und", which players list as "Unknown", since MP4 keeps no track titles
const NATIVE_LANGUAGE_NAMES: [string, string][] = (
  [
    ['हिन्दी', 'hin'],
    ['हिंदी', 'hin'],
    ['தமிழ்', 'tam'],
    ['తెలుగు', 'tel'],
    ['മലയാളം', 'mal'],
    ['ಕನ್ನಡ', 'kan'],
    ['বাংলা', 'ben'],
    ['मराठी', 'mar'],
    ['ગુજરાતી', 'guj'],
    ['ਪੰਜਾਬੀ', 'pan'],
    ['ଓଡ଼ିଆ', 'ori'],
    ['اردو', 'urd'],
    ['नेपाली', 'nep'],
    ['සිංහල', 'sin'],
    ['español', 'spa'],
    ['castellano', 'spa'],
    ['français', 'fre'],
    ['deutsch', 'ger'],
    ['italiano', 'ita'],
    ['português', 'por'],
    ['nederlands', 'dut'],
    ['polski', 'pol'],
    ['русский', 'rus'],
    ['українська', 'ukr'],
    ['türkçe', 'tur'],
    ['العربية', 'ara'],
    ['עברית', 'heb'],
    ['فارسی', 'per'],
    ['ελληνικά', 'ell'],
    ['čeština', 'cze'],
    ['slovenčina', 'slo'],
    ['magyar', 'hun'],
    ['română', 'rum'],
    ['български', 'bul'],
    ['hrvatski', 'hrv'],
    ['srpski', 'srp'],
    ['српски', 'srp'],
    ['svenska', 'swe'],
    ['norsk', 'nor'],
    ['dansk', 'dan'],
    ['suomi', 'fin'],
    ['日本語', 'jpn'],
    ['한국어', 'kor'],
    ['中文', 'chi'],
    ['简体中文', 'chi'],
    ['繁體中文', 'chi'],
    ['繁体中文', 'chi'],
    ['粵語', 'chi'],
    ['ไทย', 'tha'],
    ['tiếng việt', 'vie'],
    ['bahasa indonesia', 'ind'],
    ['bahasa melayu', 'may'],
    ['filipino', 'fil'],
    ['ភាសាខ្មែរ', 'khm'],
    ['မြန်မာ', 'bur'],
    ['kiswahili', 'swa'],
  ] as [string, string][]
).sort(([a], [b]) => b.length - a.length);

/**
 * A subtitle's language as an ISO 639-2 code (`eng`), from an OpenSubtitles language id or a provider's name, in English
 * ("English", "Portuguese - Brazilian Portuguese") or in the language itself ("हिन्दी"). MP4 needs these codes, and the
 * player matches languages across tracks and episodes by code. A 2-letter code passes through as it is.
 */
export const subtitleLanguageCode = (lang?: string): string | undefined => {
  const text = lang?.trim().toLowerCase();
  if (!text) return undefined;
  if (/^[a-z]{2}$/.test(text)) return text;
  if (/^[a-z]{3}$/.test(text)) return ISO_FOR_OPENSUBTITLES_ID[text] ?? text;
  const name = LANGUAGE_NAMES.find((key) => text.startsWith(key.toLowerCase()));
  if (name) return ISO_FOR_OPENSUBTITLES_ID[SUB_LANGUAGE[name]] ?? SUB_LANGUAGE[name];
  return NATIVE_LANGUAGE_NAMES.find(([native]) => text.startsWith(native))?.[1];
};

/** A provider's seek-preview sprite list (thumbnails.vtt), which comes with the subtitles but isn't one */
export const isThumbnailTrack = (track: { kind?: string; lang?: string }) =>
  track.kind === 'thumbnails' || track.lang === 'thumbnails';

// The device's language (ISO 639-1) as OpenSubtitles' id, for the ones it has under these codes
const OPENSUBTITLES_ID: Record<string, string> = {
  en: 'eng',
  es: 'spa',
  fr: 'fre',
  de: 'ger',
  it: 'ita',
  pt: 'por',
  ru: 'rus',
  ja: 'jpn',
  ko: 'kor',
  zh: 'chi',
  hi: 'hin',
  ar: 'ara',
  tr: 'tur',
  id: 'ind',
  vi: 'vie',
  th: 'tha',
  pl: 'pol',
  nl: 'dut',
  ta: 'tam',
  te: 'tel',
  bn: 'ben',
  ml: 'mal',
  mr: 'mar',
  kn: 'kan',
  ur: 'urd',
  ms: 'may',
  fa: 'per',
  he: 'heb',
  uk: 'ukr',
  sv: 'swe',
  no: 'nor',
  nb: 'nor',
  da: 'dan',
  fi: 'fin',
  el: 'ell',
  cs: 'cze',
  hu: 'hun',
  ro: 'rum',
  bg: 'bul',
  hr: 'hrv',
  tl: 'tgl',
};

/** The subtitle language to offer first: the device's, as an OpenSubtitles id, else English */
export const deviceSubtitleLanguage = () => {
  const language = Intl.DateTimeFormat().resolvedOptions().locale.split('-')[0].toLowerCase();
  return OPENSUBTITLES_ID[language] ?? 'eng';
};
