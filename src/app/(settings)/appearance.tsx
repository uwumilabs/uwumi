import React, { memo, useCallback, useMemo } from 'react';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import {
  isDarkTheme,
  themeBase,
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

interface AccentCardProps {
  themeName: ThemeName;
  currentTheme: ThemeName;
  pureBlackBackground: boolean;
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

const AccentCard = memo(({ themeName, currentTheme, pureBlackBackground, onPress }: AccentCardProps) => {
  const theme = themes[themeName];
  const isSelected = currentTheme.startsWith(themeBase(themeName));
  const cardStyle = useMemo<StyleProp<ViewStyle>>(
    () => ({
      height: 150,
      width: 100,
      borderRadius: 10,
      borderColor: isSelected ? theme?.accent : theme?.separator,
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
        accessibilityLabel={`${themeBase(themeName)} accent`}
        accessibilityState={{ selected: isSelected }}
        focusBorderColor={theme?.accent}
        focusBorderRadius={12}
        focusScale={1}
        containerStyle={{ padding: 2 }}
        hasTVPreferredFocus={isSelected}>
        <View style={cardStyle}>
          <HUYStack className="flex-1">
            <HUYStack className="flex-1 justify-between">
              <HUYStack className="gap-4 p-2">
                <HUXStack className="h-5 gap-4">
                  <View className="w-12 rounded-3xl bg-foreground" />
                  {isSelected && (
                    <Circle size={15} backgroundColor={theme?.accent}>
                      <IoniconsIcon name="checkmark" size={14} className="text-accent-foreground" />
                    </Circle>
                  )}
                </HUXStack>
                <View className="w-1/2 h-12 rounded-xl bg-muted">
                  <HUXStack className="m-2">
                    <View className="h-3 w-full rounded-md" style={{ backgroundColor: theme?.accent }} />
                  </HUXStack>
                </View>
              </HUYStack>
              <View className="h-5 items-center justify-center" style={{ backgroundColor: theme?.default }}>
                <HUXStack className="px-2 gap-4">
                  <Circle size={15} backgroundColor={theme?.accent} />
                  <View
                    className="flex-1 rounded-lg"
                    style={{ backgroundColor: pureBlackBackground ? theme?.muted : theme?.surface }}
                  />
                </HUXStack>
              </View>
            </HUYStack>
          </HUYStack>
        </View>
      </TVFocusWrapper>
      <Text className="text-accent font-medium text-center capitalize">{themeBase(themeName)}</Text>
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

  const handleAccentChange = useCallback((themeName: ThemeName) => setTheme(themeName), [setTheme]);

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
          onPress={() => handleAccentChange(target)}
        />
      );
    },
    [currentTheme, pureBlackBackground, handleAccentChange, themeNames],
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
      <NativeList variant="flat">
        <NativeList.Item
          testID="appearance-pure-black"
          title="Pure black dark background"
          toggle={{ value: pureBlackBackground, onValueChange: setPureBlackBackground }}
        />
      </NativeList>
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
    <NativeList variant="flat">
      <ChoiceRow
        testID="appearance-title-language"
        title="Title language"
        options={TITLE_LANGUAGE_OPTIONS}
        value={titleLanguage}
        onChange={setTitleLanguage}
        description={choiceLabel(TITLE_LANGUAGE_OPTIONS, titleLanguage)}
      />
    </NativeList>
  );
};

const Appearance = () => {
  return (
    <ThemedView testID="appearance-screen">
      <ChoiceRowHost>
        <ThemeSelector />
        <AccentSelector />
        <PureBlackSwitch />
        <TitleLanguageRow />
      </ChoiceRowHost>
    </ThemedView>
  );
};

export default memo(Appearance);
