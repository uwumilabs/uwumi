import { storage } from '@/lib/MMKV';

export const TMDB_API_KEY = process.env.EXPO_PUBLIC_TMDB_API_KEY;

/** The Example screen's switch: a dev build that acts as a Play build. Read once, as the app starts */
export const DEV_PLAY_BUILD_KEY = 'dev.playBuild';
const DEV_PLAY_BUILD = __DEV__ && storage.getBoolean(DEV_PLAY_BUILD_KEY) === true;

// Each checks the variable itself first, so the bundler folds it and drops what the other build doesn't use
/** A Google Play build (`EXPO_PUBLIC_DISTRIBUTION=play`): no extension repository built in, no updates from GitHub */
export const IS_PLAY_BUILD = process.env.EXPO_PUBLIC_DISTRIBUTION === 'play' || DEV_PLAY_BUILD;
/** uwumi's own repository, which GitHub installs from before repositories migrate to; Play builds have none */
export const OFFICIAL_REPOSITORY_URL =
  process.env.EXPO_PUBLIC_DISTRIBUTION === 'play' || DEV_PLAY_BUILD
    ? undefined
    : 'https://raw.githubusercontent.com/uwumilabs/react-native-consumet/refs/heads/main/src/extension-registry.json';

const GITHUB_REPO = 'uwumilabs/uwumi';
const GITHUB_REPOSITORY = `https://github.com/${GITHUB_REPO}`;
// app.json's scheme: the app's own links (`uwumi://watch/anime?…`)
export const APP_SCHEME = 'uwumi';
// The dash; app.json's Android intent filter repeats its host
export const DASH_HOST = 'uwumi.vercel.app';
const DASH_URL = `https://${DASH_HOST}`;

export const EXTERNAL_LINKS = {
  GITHUB_LATEST_RELEASE_API: `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`,
  GITHUB_REPOSITORY,
  GITHUB_LATEST_RELEASE: `${GITHUB_REPOSITORY}/releases/latest`,
  GITHUB_NEW_ISSUE: `${GITHUB_REPOSITORY}/issues/new`,
  DISCORD_SERVER: 'https://discord.gg/n7xVPxbG4R',
  PROJECT_WEBSITE: DASH_URL,
  PRIVACY_POLICY: `${DASH_URL}/privacy`,
  REPOSITORY_GUIDE: `${DASH_URL}/help/repositories`,
  ANNOUNCEMENTS: `${DASH_URL}/announcements.json`,
  PLAY_LISTING: 'https://play.google.com/store/apps/details?id=com.x2004durgesh.uwumi',
  // Shared links open here: in the app where Android verified it (dash/public/.well-known), else on the dash's page
  SHARE_LINK_BASE: DASH_URL,
} as const;

/** OpenSubtitles' language ids, by name */
export const SUB_LANGUAGE = {
  Abkhazian: 'abk',
  Afrikaans: 'afr',
  Albanian: 'alb',
  Amharic: 'amh',
  Arabic: 'ara',
  Aragonese: 'arg',
  Armenian: 'arm',
  Assamese: 'asm',
  Asturian: 'ast',
  Azerbaijani: 'aze',
  Basque: 'baq',
  Belarusian: 'bel',
  Bengali: 'ben',
  Bosnian: 'bos',
  Breton: 'bre',
  Bulgarian: 'bul',
  Burmese: 'bur',
  Catalan: 'cat',
  'Chinese (Cantonese)': 'zhc',
  'Chinese (simplified)': 'chi',
  'Chinese (traditional)': 'zht',
  'Chinese bilingual': 'zhe',
  Croatian: 'hrv',
  Czech: 'cze',
  Danish: 'dan',
  Dari: 'prs',
  Dutch: 'dut',
  English: 'eng',
  Esperanto: 'epo',
  Estonian: 'est',
  Extremaduran: 'ext',
  Finnish: 'fin',
  French: 'fre',
  Gaelic: 'gla',
  Galician: 'glg',
  Georgian: 'geo',
  German: 'ger',
  Greek: 'ell',
  Hebrew: 'heb',
  Hindi: 'hin',
  Hungarian: 'hun',
  Icelandic: 'ice',
  Igbo: 'ibo',
  Indonesian: 'ind',
  Interlingua: 'ina',
  Irish: 'gle',
  Italian: 'ita',
  Japanese: 'jpn',
  Kannada: 'kan',
  Kazakh: 'kaz',
  Khmer: 'khm',
  Korean: 'kor',
  Kurdish: 'kur',
  Kyrgyz: 'kir',
  Latvian: 'lav',
  Lithuanian: 'lit',
  Luxembourgish: 'ltz',
  Macedonian: 'mac',
  Malay: 'may',
  Malayalam: 'mal',
  Manipuri: 'mni',
  Marathi: 'mar',
  Mongolian: 'mon',
  Montenegrin: 'mne',
  Navajo: 'nav',
  Nepali: 'nep',
  'Northern Sami': 'sme',
  Norwegian: 'nor',
  Occitan: 'oci',
  Odia: 'ori',
  Persian: 'per',
  Polish: 'pol',
  Portuguese: 'por',
  'Portuguese (BR)': 'pob',
  'Portuguese (MZ)': 'pom',
  Pushto: 'pus',
  Romanian: 'rum',
  Russian: 'rus',
  Santali: 'sat',
  Serbian: 'scc',
  Sindhi: 'snd',
  Sinhalese: 'sin',
  Slovak: 'slo',
  Slovenian: 'slv',
  Somali: 'som',
  'Sorbian languages': 'wen',
  'South Azerbaijani': 'azb',
  Spanish: 'spa',
  'Spanish (EU)': 'spn',
  'Spanish (LA)': 'spl',
  Swahili: 'swa',
  Swedish: 'swe',
  Syriac: 'syr',
  Tagalog: 'tgl',
  Tamil: 'tam',
  Tatar: 'tat',
  Telugu: 'tel',
  Tetum: 'tet',
  Thai: 'tha',
  'Toki Pona': 'tok',
  Turkish: 'tur',
  Turkmen: 'tuk',
  Ukrainian: 'ukr',
  Urdu: 'urd',
  Uzbek: 'uzb',
  Vietnamese: 'vie',
  Welsh: 'wel',
} as const;

export const SUBTITLE_LANGUAGES = Object.entries(SUB_LANGUAGE)
  .map(([name, code]) => ({ name, code }))
  .sort((a, b) => a.name.localeCompare(b.name));
