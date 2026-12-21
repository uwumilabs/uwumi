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
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { IoniconsIcon } from '@/components/ui/Icons';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useShownWindowDimensions } from '@/hooks/useShownWindowDimensions';
import { ExtensionsPage } from './ExtensionsPage';
import { ART_ASPECT, OnboardingArt, type SceneId } from './OnboardingArt';
import { DonePage, PageLayoutContext, useSetupFlow, useSetupPosition, WelcomePage } from './OnboardingPage';
import { BackupPage, NetworkPage, PreferencesPage } from './PreferencesPages';
import { RepositoryPage } from './RepositoryPage';
import { RestorePage } from './RestorePage';
import { useTmdbBlocked } from '@/features/onboarding/hooks/useTmdbBlocked';

const HEADER = 56;

const Dot = ({ index, position }: { index: number; position: SharedValue<number> }) => {
  const theme = useCurrentTheme();
  const style = useAnimatedStyle(() => {
    const near = interpolate(Math.abs(position.get() - index), [0, 1], [1, 0], Extrapolation.CLAMP);
    return { width: 6 + 14 * near, backgroundColor: interpolateColor(near, [0, 1], [theme.border, theme.accent]) };
  });
  return <Animated.View style={[{ height: 6, borderRadius: 3 }, style]} />;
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
  const { position, intro } = useSetupPosition();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const blocked = useTmdbBlocked();
  const [restored, setRestored] = useState(false);
  const [showNetwork, setShowNetwork] = useState(false);
  const [networkDecided, setNetworkDecided] = useState(false);
  const [index, setIndex] = useState(0);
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
  const { flow, states } = useSetupFlow(pages, index, scrollTo);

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

  const artWidth = Math.min(width - 48, 380, (height * 0.3) / ART_ASPECT);
  const artHeight = artWidth * ART_ASPECT;
  const top = insets.top + HEADER + artHeight + 20;
  const current = pages[index];

  return (
    <View testID="onboarding-screen" onLayout={intro} style={{ flex: 1, backgroundColor: theme.screenBackground }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <PageLayoutContext.Provider value={{ top, width }}>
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
