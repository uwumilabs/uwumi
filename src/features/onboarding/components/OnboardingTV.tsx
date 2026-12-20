import React, { useState } from 'react';
import { View } from 'react-native';
import { useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useBackHandler } from '@/hooks/useBackHandler';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useShownWindowDimensions } from '@/hooks/useShownWindowDimensions';
import { useOnboardingStore } from '@/stores/useOnboardingStore';
import { ENTER_EASING } from '@/utils/motion';
import { ExtensionsPage } from './ExtensionsPage';
import { DonePage, WelcomePage, useRecommendedCount } from './Onboarding';
import { OnboardingArt, type SceneId, type SceneStates } from './OnboardingArt';
import { PageLayoutContext, type Flow } from './OnboardingPage';
import { RepositoryPage } from './RepositoryPage';

// Restore, preferences and backups stay in Settings: many TV boxes can't pick files, and every page costs presses
const PAGES: SceneId[] = ['welcome', 'repository', 'extensions', 'done'];

/**
 * First-launch setup on TV: one page at a time beside the illustration, driven by the remote. With no swipe, a page
 * change plays the old scene unwinding and the new one building.
 */
export const OnboardingTV = () => {
  const theme = useCurrentTheme();
  const { width, height } = useShownWindowDimensions();
  const reducedMotion = useReducedMotion();
  const position = useSharedValue(reducedMotion ? 0 : -0.5);
  const recommended = useRecommendedCount();
  const [index, setIndex] = useState(0);
  const [scene, setScene] = useState<SceneStates>({});

  // The welcome scene builds in as setup first lays out, which is as the launch animation leaves (the root layout lets
  // it go once setup shows), so one runs into the other
  const intro = () => {
    if (position.get() < 0) position.set(withDelay(150, withTiming(0, { duration: 900, easing: ENTER_EASING })));
  };

  const show = (target: number) => {
    setIndex(target);
    position.set(reducedMotion ? target : withTiming(target, { duration: 600, easing: ENTER_EASING }));
  };
  const flow: Flow = {
    next: () => show(Math.min(index + 1, PAGES.length - 1)),
    goTo: (step) => show(Math.max(PAGES.indexOf(step), 0)),
    setScene: (states) => setScene((current) => ({ ...current, ...states })),
    // The root stack swaps setup for the app as the store says it's done
    finish: () => useOnboardingStore.getState().finish(),
  };

  // Back steps through the pages; on the first, Android's own Back leaves the app, as setup is all there is
  useBackHandler(index > 0, () => {
    show(index - 1);
    return true;
  });

  const step = PAGES[index];
  const artWidth = Math.min(width * 0.36, 640);
  const contentWidth = Math.min(width * 0.46, 900);

  return (
    <View
      testID="onboarding-screen"
      onLayout={intro}
      className="flex-1 flex-row items-center"
      style={{ backgroundColor: theme.screenBackground }}>
      <View className="items-center justify-center" style={{ width: width * 0.46 }} pointerEvents="none">
        <OnboardingArt
          scenes={PAGES}
          current={index}
          position={position}
          width={artWidth}
          states={{ ...scene, extensions: scene.extensions ?? { picked: recommended, installed: 0 } }}
        />
      </View>
      <View style={{ width: contentWidth, maxHeight: height * 0.9 }}>
        <PageLayoutContext.Provider value={{ top: 24, width: contentWidth, tv: true }}>
          {/* A new page mounts as it's shown, so its first control takes the focus */}
          <React.Fragment key={step}>
            {step === 'welcome' && <WelcomePage flow={flow} tv />}
            {step === 'repository' && <RepositoryPage flow={flow} />}
            {step === 'extensions' && <ExtensionsPage flow={flow} />}
            {step === 'done' && <DonePage flow={flow} />}
          </React.Fragment>
        </PageLayoutContext.Provider>
      </View>
    </View>
  );
};
