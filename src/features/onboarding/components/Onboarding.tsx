import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  interpolateColor,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isCompatibleEntry } from 'react-native-consumet/core';
import { Button } from '@/components/ui/Button';
import { IoniconsIcon } from '@/components/ui/Icons';
import { choiceLabel } from '@/components/ui/ChoiceDialog';
import { AUTO_BACKUP_OPTIONS } from '@/features/data/backup';
import { isRecommended, offeredExtensions } from '@/features/extensions/extensions';
import { useBackHandler } from '@/hooks/useBackHandler';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useShownWindowDimensions } from '@/hooks/useShownWindowDimensions';
import { useExtensionStore } from '@/stores/useExtensionStore';
import { useNetworkStore } from '@/stores/useNetworkStore';
import { useOnboardingStore } from '@/stores/useOnboardingStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { ENTER_EASING } from '@/utils/motion';
import { ExtensionsPage } from './ExtensionsPage';
import { ART_ASPECT, OnboardingArt, type SceneId, type SceneStates } from './OnboardingArt';
import { OnboardingPage, PageLayoutContext, SetupCard, SetupRow, type Flow } from './OnboardingPage';
import { BackupPage, NetworkPage, PreferencesPage } from './PreferencesPages';
import { RepositoryPage } from './RepositoryPage';
import { RestorePage } from './RestorePage';
import { useTmdbBlocked } from '@/features/onboarding/hooks/useTmdbBlocked';

const HEADER = 56;
const TITLE_LABELS = { english: 'English', romaji: 'Romaji', native: 'Native' };

/** How many extensions the extensions page starts with ticked, for its illustration before anything is touched */
export const useRecommendedCount = () => {
  const registry = useExtensionStore((state) => state.registry);
  const extensions = registry.extensions.filter(isCompatibleEntry);
  return (['anime', 'manga', 'movies'] as const)
    .flatMap((category) => offeredExtensions(extensions, category))
    .filter(isRecommended).length;
};

const Dot = ({ index, position }: { index: number; position: SharedValue<number> }) => {
  const theme = useCurrentTheme();
  const style = useAnimatedStyle(() => {
    const near = interpolate(Math.abs(position.get() - index), [0, 1], [1, 0], Extrapolation.CLAMP);
    return { width: 6 + 14 * near, backgroundColor: interpolateColor(near, [0, 1], [theme.border, theme.accent]) };
  });
  return <Animated.View style={[{ height: 6, borderRadius: 3 }, style]} />;
};

/** The first page; TV has no restore (many boxes can't pick a file), so its second button skips setup */
export const WelcomePage = ({ flow, tv = false }: { flow: Flow; tv?: boolean }) => (
  <OnboardingPage
    testID="onboarding-welcome"
    title="Anime, manga, films and shows, in one place"
    body="uwumi finds what to watch on AniList and TMDB, and plays it through extensions you choose."
    primary={{ testID: 'onboarding-start', label: 'Get started', onPress: () => flow.goTo('repository') }}
    secondary={
      tv
        ? { testID: 'onboarding-skip-setup', label: 'Skip', onPress: flow.finish }
        : { testID: 'onboarding-have-backup', label: 'I have a backup', onPress: () => flow.goTo('restore') }
    }
  />
);

export const DonePage = ({ flow }: { flow: Flow }) => {
  const theme = useCurrentTheme();
  const installed = useExtensionStore((state) => Object.keys(state.installed).length);
  const repositories = useExtensionStore((state) => state.repositories.length);
  const autoBackupDays = usePreferencesStore((state) => state.autoBackupDays);
  const titleLanguage = usePreferencesStore((state) => state.titleLanguage);
  const tick = <IoniconsIcon name="checkmark" size={20} color={theme.success} />;
  const backups = choiceLabel(AUTO_BACKUP_OPTIONS, autoBackupDays);
  return (
    <OnboardingPage
      testID="onboarding-done"
      title="You're all set"
      body={
        repositories ? "Here's what's ready." : 'Add a repository any time in Settings › Extensions to start playing.'
      }
      primary={{ testID: 'onboarding-finish', label: 'Start watching', onPress: flow.finish }}>
      <SetupCard>
        {installed > 0 && (
          <SetupRow icon={tick} label={`${installed} ${installed === 1 ? 'extension' : 'extensions'} installed`} />
        )}
        {autoBackupDays > 0 && <SetupRow icon={tick} label={`Backups ${backups?.toLowerCase() ?? 'on'}`} />}
        <SetupRow icon={tick} label={`Titles in ${TITLE_LABELS[titleLanguage]}`} last />
      </SetupCard>
    </OnboardingPage>
  );
};

/**
 * First-launch setup on phones: one page at a time in a horizontal pager, under one illustration that the swipe
 * scrubs. Every page can be skipped, and the app works without finishing it.
 */
export const Onboarding = () => {
  const theme = useCurrentTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useShownWindowDimensions();
  const reducedMotion = useReducedMotion();
  const position = useSharedValue(reducedMotion ? 0 : -0.5);
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const blocked = useTmdbBlocked();
  const recommended = useRecommendedCount();
  const dns = useNetworkStore((state) => state.dns);
  const [restored, setRestored] = useState(false);
  const [showNetwork, setShowNetwork] = useState(false);
  const [networkDecided, setNetworkDecided] = useState(false);
  const [index, setIndex] = useState(0);
  const [scene, setScene] = useState<SceneStates>({});
  const [pageHeight, setPageHeight] = useState(0);

  const pages: SceneId[] = [
    'welcome',
    'restore',
    ...(restored ? [] : (['repository', 'extensions'] as const)),
    'preferences',
    'backup',
    ...(showNetwork ? (['network'] as const) : []),
    'done',
  ];
  // The network page joins only if the check answers before the person is past Keep it safe
  if (blocked && !networkDecided) {
    setNetworkDecided(true);
    if (index <= pages.indexOf('backup')) setShowNetwork(true);
  }

  // The welcome scene builds in as setup first lays out, which is as the launch animation leaves (the root layout lets
  // it go once setup shows), so one runs into the other
  const intro = () => {
    if (position.get() < 0) position.set(withDelay(150, withTiming(0, { duration: 900, easing: ENTER_EASING })));
  };

  const onScroll = useAnimatedScrollHandler((event) => {
    if (width) position.set(event.contentOffset.x / width);
  });
  useAnimatedReaction(
    () => Math.round(position.get()),
    (now, before) => {
      if (now !== before && now >= 0) scheduleOnRN(setIndex, now);
    },
  );

  const scrollTo = (target: number) => scrollRef.current?.scrollTo({ x: target * width, animated: !reducedMotion });
  const flow: Flow = {
    next: () => scrollTo(Math.min(index + 1, pages.length - 1)),
    goTo: (step) => {
      const target = pages.indexOf(step);
      scrollTo(target >= 0 ? target : Math.min(index + 1, pages.length - 1));
    },
    setScene: (states) => setScene((current) => ({ ...current, ...states })),
    // The root stack swaps setup for the app as the store says it's done
    finish: () => useOnboardingStore.getState().finish(),
  };

  // Back steps through the pages. On the first it goes back to the app when setup was opened again from Settings;
  // otherwise Android's own Back leaves the app, as setup is all there is
  const replaying = useOnboardingStore((state) => state.replaying);
  useBackHandler(index > 0 || replaying, () => {
    if (index > 0) scrollTo(index - 1);
    else flow.finish();
    return true;
  });

  const page = (step: SceneId) => {
    switch (step) {
      case 'welcome':
        return <WelcomePage flow={flow} />;
      case 'restore':
        return <RestorePage flow={flow} onRestored={() => setRestored(true)} />;
      case 'repository':
        return <RepositoryPage flow={flow} />;
      case 'extensions':
        return <ExtensionsPage flow={flow} />;
      case 'preferences':
        return <PreferencesPage flow={flow} />;
      case 'backup':
        return <BackupPage flow={flow} />;
      case 'network':
        return <NetworkPage flow={flow} />;
      case 'done':
        return <DonePage flow={flow} />;
    }
  };

  // The illustration takes the width it can, up to 30% of the height on a short screen
  const artWidth = Math.min(width - 48, 380, (height * 0.3) / ART_ASPECT);
  const artHeight = artWidth * ART_ASPECT;
  const top = insets.top + HEADER + artHeight + 20;
  const states: SceneStates = {
    ...scene,
    extensions: scene.extensions ?? { picked: recommended, installed: 0 },
    network: dns === 'system' ? 'blocked' : 'working',
  };
  const current = pages[index];

  return (
    <View testID="onboarding-screen" onLayout={intro} style={{ flex: 1, backgroundColor: theme.screenBackground }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <PageLayoutContext.Provider value={{ top, width, tv: false }}>
          <Animated.ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            bounces={false}
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            scrollEventThrottle={16}
            onScroll={onScroll}
            onLayout={(event) => setPageHeight(event.nativeEvent.layout.height)}
            style={{ flex: 1 }}>
            {pages.map((step) => (
              <View key={step} style={{ width, height: pageHeight }}>
                {page(step)}
              </View>
            ))}
          </Animated.ScrollView>
        </PageLayoutContext.Provider>
      </KeyboardAvoidingView>

      <View
        pointerEvents="none"
        style={{ position: 'absolute', top: insets.top + HEADER, left: (width - artWidth) / 2 }}>
        <OnboardingArt scenes={pages} current={index} position={position} width={artWidth} states={states} />
      </View>

      <View
        style={{ position: 'absolute', top: insets.top, left: 4, right: 4, height: HEADER }}
        className="flex-row items-center justify-between">
        <View className="w-24">
          {index > 0 && (
            <Pressable
              testID="onboarding-back"
              accessibilityRole="button"
              accessibilityLabel="Back"
              className="size-12 items-center justify-center"
              onPress={() => scrollTo(index - 1)}>
              <IoniconsIcon name="arrow-back" size={24} color={theme.foreground} />
            </Pressable>
          )}
        </View>
        <View
          className="flex-row items-center gap-1.5"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants">
          {pages.map((step, dot) => (
            <Dot key={step} index={dot} position={position} />
          ))}
        </View>
        <View className="w-24 items-end">
          {current !== 'done' && (
            <Button
              testID="onboarding-skip"
              variant="ghost"
              size="sm"
              onPress={current === 'welcome' ? flow.finish : flow.next}>
              <Button.Label className="text-accent">Skip</Button.Label>
            </Button>
          )}
        </View>
      </View>
      <Text accessibilityLiveRegion="polite" className="absolute h-0 w-0 opacity-0">
        {`Step ${index + 1} of ${pages.length}`}
      </Text>
    </View>
  );
};
