import type { SubtitleStyle as PlayerSubtitleStyle } from 'react-native-video';

interface StyleOption {
  label: string;
  /** For a narrow control (the player panel's pills) */
  short?: string;
  value: string;
  theme: PlayerSubtitleStyle;
}

type SubtitleStyleSection = 'text' | 'background' | 'position';

export const SUBTITLE_STYLE_SECTIONS: { key: SubtitleStyleSection; title: string }[] = [
  { key: 'text', title: 'Text' },
  { key: 'background', title: 'Background' },
  { key: 'position', title: 'Position' },
];

const NO_BACKGROUND = 'none';

// A first option that sets nothing leaves the platform's default: iOS's caption settings, Media3's style on Android.
// Background's Dark is set, as Android's default box is opaque, the same as Solid. iOS draws no background colour
// Colours are alpha first (#AARRGGBB), as react-native-video takes them
const SUBTITLE_CHOICES = {
  subtitleSize: {
    section: 'text',
    title: 'Text size',
    options: [
      { label: 'Auto', value: 'auto', theme: {} },
      { label: 'Small', value: 'small', theme: { fontScale: 0.8 } },
      { label: 'Medium', value: 'medium', theme: { fontScale: 1 } },
      { label: 'Large', value: 'large', theme: { fontScale: 1.25 } },
      { label: 'Extra large', short: 'XL', value: 'xlarge', theme: { fontScale: 1.5 } },
    ],
  },
  subtitleColor: {
    section: 'text',
    title: 'Text colour',
    options: [
      { label: 'White', value: 'white', theme: {} },
      { label: 'Yellow', value: 'yellow', theme: { foregroundColor: '#FFFFEB3B' } },
      { label: 'Cyan', value: 'cyan', theme: { foregroundColor: '#FF4DD0E1' } },
      { label: 'Green', value: 'green', theme: { foregroundColor: '#FF69F0AE' } },
      { label: 'Pink', value: 'pink', theme: { foregroundColor: '#FFFF80AB' } },
    ],
  },
  subtitleBackground: {
    section: 'background',
    title: 'Background',
    options: [
      { label: 'Dark', value: 'dark', theme: { backgroundColor: '#BF000000' } },
      { label: 'Light', value: 'light', theme: { backgroundColor: '#66000000' } },
      { label: 'Solid', value: 'solid', theme: { backgroundColor: '#FF000000' } },
      { label: 'None', value: NO_BACKGROUND, theme: { backgroundColor: '#00000000' } },
    ],
  },
  subtitleEdge: {
    section: 'background',
    title: 'Edge',
    options: [
      { label: 'None', value: 'none', theme: { edgeType: 'none' } },
      // The edge colour is Android's only; iOS draws its own
      { label: 'Outline', value: 'outline', theme: { edgeType: 'outline', edgeColor: '#FF000000' } },
      {
        label: 'Drop shadow',
        short: 'Shadow',
        value: 'shadow',
        theme: { edgeType: 'dropShadow', edgeColor: '#E6000000' },
      },
      { label: 'Raised', value: 'raised', theme: { edgeType: 'raised', edgeColor: '#FF000000' } },
      {
        label: 'Depressed',
        short: 'Sunken',
        value: 'depressed',
        theme: { edgeType: 'depressed', edgeColor: '#FF000000' },
      },
    ],
  },
  subtitleMargin: {
    section: 'position',
    title: 'Distance from bottom',
    options: [
      { label: 'Normal', value: 'normal', theme: {} },
      // A share of the video's height: space added on Android, a fixed position on iOS
      { label: 'Low', value: 'low', theme: { bottomPadding: 0.02 } },
      { label: 'High', value: 'high', theme: { bottomPadding: 0.12 } },
    ],
  },
} satisfies Record<string, { section: SubtitleStyleSection; title: string; options: StyleOption[] }>;

type SubtitleChoiceKey = keyof typeof SUBTITLE_CHOICES;
export type SubtitleStyle = Record<SubtitleChoiceKey, string>;

const CHOICE_KEYS = Object.keys(SUBTITLE_CHOICES) as SubtitleChoiceKey[];

export interface SubtitleStyleRow {
  key: SubtitleChoiceKey;
  section: SubtitleStyleSection;
  title: string;
  options: StyleOption[];
  /** The rows' testIDs end with it: `subtitleSize` → `size` */
  id: string;
}

/** Every setting, in the order the settings screen (by section) and the player menu list them */
export const SUBTITLE_STYLE_ROWS: SubtitleStyleRow[] = CHOICE_KEYS.map((key) => ({
  key,
  id: key.replace('subtitle', '').toLowerCase(),
  ...SUBTITLE_CHOICES[key],
}));

/** A choice's option; an unknown value, such as one from an old backup, is the default */
export const subtitleChoice = (key: SubtitleChoiceKey, value: string): StyleOption => {
  const options: StyleOption[] = SUBTITLE_CHOICES[key].options;
  return options.find((option) => option.value === value) ?? options[0];
};

export const DEFAULT_SUBTITLE_STYLE = Object.fromEntries(
  CHOICE_KEYS.map((key) => [key, SUBTITLE_CHOICES[key].options[0].value]),
) as SubtitleStyle;

/** The style's fields alone, for a selector that compares them shallowly */
export const pickSubtitleStyle = (settings: SubtitleStyle) =>
  Object.fromEntries(CHOICE_KEYS.map((key) => [key, settings[key]])) as SubtitleStyle;

export const isDefaultSubtitleStyle = (style: SubtitleStyle) =>
  CHOICE_KEYS.every((key) => subtitleChoice(key, style[key]) === SUBTITLE_CHOICES[key].options[0]);

/** The toolkit's `theme.subtitles` (react-native-video's `SubtitleStyle`) for a style */
export const subtitlesTheme = (style: SubtitleStyle): PlayerSubtitleStyle =>
  Object.assign({}, ...CHOICE_KEYS.map((key) => subtitleChoice(key, style[key]).theme));

/** "Auto size, white on dark" */
export const subtitleStyleSummary = (style: SubtitleStyle) => {
  const size = subtitleChoice('subtitleSize', style.subtitleSize).label;
  const color = subtitleChoice('subtitleColor', style.subtitleColor).label.toLowerCase();
  const background = subtitleChoice('subtitleBackground', style.subtitleBackground);
  return background.value === NO_BACKGROUND
    ? `${size} size, ${color}, no background`
    : `${size} size, ${color} on ${background.label.toLowerCase()}`;
};

/** A style's settings all match another's, an unknown value counting as the default */
export const isSameSubtitleStyle = (a: SubtitleStyle, b: SubtitleStyle) =>
  CHOICE_KEYS.every((key) => subtitleChoice(key, a[key]) === subtitleChoice(key, b[key]));

/** Common looks one tap away, above the rows in the player's subtitle style panel */
export const SUBTITLE_PRESETS: { key: string; label: string; style: SubtitleStyle; usesBackground?: boolean }[] = [
  { key: 'default', label: 'Default', style: DEFAULT_SUBTITLE_STYLE },
  {
    key: 'large-yellow',
    label: 'Large yellow',
    style: { ...DEFAULT_SUBTITLE_STYLE, subtitleSize: 'large', subtitleColor: 'yellow' },
  },
  {
    key: 'outline',
    label: 'Outline',
    style: { ...DEFAULT_SUBTITLE_STYLE, subtitleBackground: NO_BACKGROUND, subtitleEdge: 'outline' },
  },
  {
    key: 'boxed',
    label: 'Boxed',
    style: { ...DEFAULT_SUBTITLE_STYLE, subtitleBackground: 'solid' },
    usesBackground: true,
  },
];
