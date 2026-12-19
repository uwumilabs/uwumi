import React, { memo, useCallback, useMemo, useState } from 'react';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { AMOLED_SURFACE, useCurrentTheme } from '@/hooks/useCurrentTheme';
import {
  isDarkTheme,
  themeBase,
  themeLabel,
  useThemeStore,
  usePureBlackBackground,
  THEME_MODES,
  type ThemeMode,
} from '@/stores/useThemeStore';
import { isTV } from '@/utils/tv';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { ThemedView, HUYStack, HUXStack } from '@/components/ui/ui-primitives';
import { IoniconsIcon } from '@/components/ui/Icons';
import { TabRow } from '@/components/ui/HorizontalTabs';
import { Switch } from '@/components/native/switch/Switch';
import { StyleProp, ViewStyle, View, Text, FlatList } from 'react-native';
import { themes, ThemeName } from '@/themes/theme';
import { ChoiceRow, ChoiceRowHost } from '@/components/ui/ChoiceRow';
import { choiceLabel, type ChoiceOption } from '@/components/ui/ChoiceDialog';
import { List as NativeList } from '@/components/native/list/List';
import { usePreferencesStore, type TitleLanguage } from '@/stores/usePreferencesStore';
import { useInSettingsPane } from '@/features/settings/settingsPane';
import { isFresh, motionStyles } from '@/utils/motion';

interface AccentCardProps {
  themeName: ThemeName;
  currentTheme: ThemeName;
  pureBlackBackground: boolean;
  /** When an accent was last picked (ms) */
  pickedAt: number;
  onPress: () => void;
}

const Circle = memo(
  ({ size, children, backgroundColor }: { size: number; children?: React.ReactNode; backgroundColor?: string }) => {
    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: backgroundColor || 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {children}
      </View>
    );
  },
);
Circle.displayName = 'Circle';

// Pops in on the card just picked, not on cards the list mounts later as it scrolls
const PickedMark = ({ theme, pickedAt }: { theme: (typeof themes)[ThemeName]; pickedAt: number }) => {
  const [pop] = useState(() => isFresh(pickedAt));
  const reducedMotion = useReducedMotion();
  const mark = (
    <Circle size={15} backgroundColor={theme.accent}>
      <IoniconsIcon name="checkmark" size={12} color={theme.accentForeground} />
    </Circle>
  );
  return pop && !reducedMotion ? <Animated.View style={motionStyles.popIn}>{mark}</Animated.View> : mark;
};

const ThemeSelector = () => {
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);
  return (
    <View className="px-4 pt-4">
      <TabRow
        testID="appearance-theme-mode"
        look="pill"
        tabs={THEME_MODES.map(({ label, value }) => ({ key: value, label }))}
        value={mode}
        onChange={(value) => setMode(value as ThemeMode)}
      />
    </View>
  );
};

const AccentCard = memo(({ themeName, currentTheme, pureBlackBackground, pickedAt, onPress }: AccentCardProps) => {
  const theme = themes[themeName];
  const isSelected = currentTheme.startsWith(themeBase(themeName));
  // In TV Settings' pane, the focus stays on the rows until it moves in
  const inPane = useInSettingsPane();
  const cardStyle = useMemo<StyleProp<ViewStyle>>(
    () => ({
      height: 150,
      width: 100,
      borderRadius: 10,
      borderColor: isSelected ? theme?.accent : theme?.border,
      backgroundColor: pureBlackBackground ? '#000' : theme?.background,
      borderWidth: 2,
      overflow: 'hidden',
    }),
    [isSelected, theme, pureBlackBackground],
  );

  return (
    <HUYStack key={themeName} testID="appearance-accent">
      <TVFocusWrapper
        onPress={onPress}
        accessibilityRole="radio"
        accessibilityLabel={`${themeLabel(themeName)} accent`}
        accessibilityState={{ selected: isSelected }}
        focusBorderColor={theme?.accent}
        focusBorderRadius={12}
        focusScale={1}
        containerStyle={{ padding: 2 }}
        hasTVPreferredFocus={isSelected && !inPane}>
        {/* A preview of the theme, in its own colours: app bar, a cover with its downloaded and unread
            badges, the nav bar */}
        <View style={cardStyle}>
          <HUXStack className="h-8 items-center justify-between px-2">
            <View className="h-3.5 w-3/5 rounded-md" style={{ backgroundColor: theme.foreground }} />
            {isSelected && <PickedMark theme={theme} pickedAt={pickedAt} />}
          </HUXStack>
          <View className="ml-2 w-1/2 rounded-md" style={{ aspectRatio: 2 / 3, backgroundColor: theme.border }}>
            <HUXStack className="m-1 h-3 w-6 overflow-hidden rounded-[4px]">
              <View className="flex-1" style={{ backgroundColor: theme.success }} />
              <View className="flex-1" style={{ backgroundColor: theme.accent }} />
            </HUXStack>
          </View>
          <View className="flex-1 justify-end">
            <HUXStack
              className="h-6 items-center gap-2 px-2"
              style={{ backgroundColor: pureBlackBackground ? AMOLED_SURFACE : theme.surface }}>
              <Circle size={13} backgroundColor={theme.accent} />
              <View className="h-3 flex-1 rounded-md" style={{ backgroundColor: theme.foreground, opacity: 0.6 }} />
            </HUXStack>
          </View>
        </View>
      </TVFocusWrapper>
      <Text className="text-accent font-medium text-center">{themeLabel(themeName)}</Text>
    </HUYStack>
  );
});
AccentCard.displayName = 'AccentCard';

const AccentSelector = memo(() => {
  const currentTheme = useThemeStore((state) => state.themeName);
  const setTheme = useThemeStore((state) => state.setTheme);
  const pureBlackBackground = useCurrentTheme().isPureBlack;

  const themeNames = useMemo(() => Object.keys(themes) as ThemeName[], []);

  const baseNames = useMemo(() => {
    const bases = new Set<string>();
    themeNames.forEach((name) => bases.add(themeBase(name)));
    return Array.from(bases);
  }, [themeNames]);

  const [pickedAt, setPickedAt] = useState(0);
  const handleAccentChange = useCallback(
    (themeName: ThemeName) => {
      setPickedAt(Date.now());
      setTheme(themeName);
    },
    [setTheme],
  );

  const renderAccentItem = useCallback(
    ({ item: baseName }: { item: string }) => {
      const light = `${baseName}-light` as ThemeName;
      const dark = `${baseName}-dark` as ThemeName;
      const preferred = isDarkTheme(currentTheme) ? dark : light;
      const fallback = themeNames.find((t) => t.startsWith(baseName)) as ThemeName;
      const target = themeNames.includes(preferred) ? preferred : fallback;

      return (
        <AccentCard
          themeName={target}
          currentTheme={currentTheme}
          pureBlackBackground={pureBlackBackground}
          pickedAt={pickedAt}
          onPress={() => handleAccentChange(target)}
        />
      );
    },
    [currentTheme, pureBlackBackground, pickedAt, handleAccentChange, themeNames],
  );

  const keyExtractor = useCallback((item: any) => item, []);

  return (
    <View>
      <FlatList
        horizontal
        data={baseNames}
        contentContainerStyle={{ padding: 8, gap: 16 }}
        showsHorizontalScrollIndicator={false}
        renderItem={renderAccentItem}
        keyExtractor={keyExtractor}
        initialNumToRender={4}
        maxToRenderPerBatch={6}
        windowSize={3}
      />
    </View>
  );
});
AccentSelector.displayName = 'AccentSelector';

const PureBlackSwitch = memo(() => {
  const currentTheme = useThemeStore((state) => state.themeName);
  const pureBlackBackground = usePureBlackBackground((state) => state.pureBlackBackground);
  const setPureBlackBackground = usePureBlackBackground((state) => state.setPureBlackBackground);

  if (!isDarkTheme(currentTheme)) return null;
  if (!isTV)
    return (
      <NativeList.Item
        testID="appearance-pure-black"
        icon="contrast-outline"
        title="Pure black dark background"
        description={'Black instead of dark grey, for OLED screens'}
        toggle={{ value: pureBlackBackground, onValueChange: setPureBlackBackground }}
      />
    );

  // On TV the whole row is one focus stop with the app's ring: Compose rows show D-pad focus only faintly
  return (
    <TVFocusWrapper
      testID="appearance-pure-black"
      onPress={() => setPureBlackBackground(!pureBlackBackground)}
      focusScale={1}
      containerStyle={{ marginHorizontal: 8 }}>
      <HUXStack className="items-center justify-between gap-3 px-2 py-3">
        <Text className="text-[16px] font-medium text-foreground">Pure black dark background</Text>
        <Switch testID="appearance-pure-black-switch" value={pureBlackBackground} />
      </HUXStack>
    </TVFocusWrapper>
  );
});
PureBlackSwitch.displayName = 'PureBlackSwitch';

const TITLE_LANGUAGE_OPTIONS: ChoiceOption<TitleLanguage>[] = [
  { label: 'English', value: 'english' },
  { label: 'Romaji', value: 'romaji' },
  { label: 'Native', value: 'native' },
];

const TitleLanguageRow = () => {
  const titleLanguage = usePreferencesStore((state) => state.titleLanguage);
  const setTitleLanguage = usePreferencesStore((state) => state.setTitleLanguage);
  return (
    <ChoiceRow
      testID="appearance-title-language"
      icon="language-outline"
      title="Title language"
      options={TITLE_LANGUAGE_OPTIONS}
      value={titleLanguage}
      onChange={setTitleLanguage}
      description={choiceLabel(TITLE_LANGUAGE_OPTIONS, titleLanguage)}
    />
  );
};

const Appearance = () => {
  return (
    <ThemedView testID="appearance-screen">
      <ChoiceRowHost>
        <ThemeSelector />
        <AccentSelector />
        {/* On TV the pure black row is the app's own focusable, which can't sit inside a native list */}
        {isTV && <PureBlackSwitch />}
        <NativeList variant="flat">
          {!isTV && <PureBlackSwitch />}
          <TitleLanguageRow />
        </NativeList>
      </ChoiceRowHost>
    </ThemedView>
  );
};

export default memo(Appearance);
