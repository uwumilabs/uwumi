import React, { useState } from 'react';
import { View } from 'react-native';
import Animated, { useReducedMotion, withTiming } from 'react-native-reanimated';
import { ReceiveFromPhone } from '@/features/extensions/components/ReceiveFromPhone';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useShownWindowDimensions } from '@/hooks/useShownWindowDimensions';
import { canReceiveFromPhone } from '@/modules/repository-transfer/repositoryTransfer';
import { ENTER_EASING, motionStyles } from '@/utils/motion';
import { ExtensionsPage } from './ExtensionsPage';
import { OnboardingArt, type SceneId } from './OnboardingArt';
import { DonePage, PageLayoutContext, useSetupFlow, useSetupPosition, WelcomePage } from './OnboardingPage';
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
  const { position, intro } = useSetupPosition();
  const [index, setIndex] = useState(0);

  const show = (target: number) => {
    setIndex(target);
    position.set(reducedMotion ? target : withTiming(target, { duration: 600, easing: ENTER_EASING }));
  };
  const { flow, states } = useSetupFlow(PAGES, index, show);

  const step = PAGES[index];
  const artWidth = Math.min(width * 0.36, 640);
  const showsCode = step === 'repository' && canReceiveFromPhone;
  const contentWidth = Math.min(width * 0.46, 900);

  return (
    <View
      testID="onboarding-screen"
      onLayout={intro}
      className="flex-1 flex-row items-center"
      style={{ backgroundColor: theme.screenBackground }}>
      <View className="items-center justify-center" style={{ width: width * 0.46 }} pointerEvents="none">
        {showsCode ? (
          <Animated.View style={reducedMotion ? undefined : motionStyles.fadeIn}>
            <ReceiveFromPhone size={Math.min(artWidth * 0.75, 280)} onReceived={flow.adding.receive} />
          </Animated.View>
        ) : (
          <OnboardingArt scenes={PAGES} current={index} position={position} width={artWidth} states={states} />
        )}
      </View>
      <View style={{ width: contentWidth, maxHeight: height * 0.9 }}>
        <PageLayoutContext.Provider value={{ top: 24, width: contentWidth }}>
          {/* A new page mounts as it's shown, so its first control takes the focus */}
          <React.Fragment key={step}>
            {step === 'welcome' && <WelcomePage flow={flow} />}
            {step === 'repository' && <RepositoryPage flow={flow} />}
            {step === 'extensions' && <ExtensionsPage flow={flow} />}
            {step === 'done' && <DonePage flow={flow} />}
          </React.Fragment>
        </PageLayoutContext.Provider>
      </View>
    </View>
  );
};
