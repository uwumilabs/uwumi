import React from 'react';
import { Onboarding } from '@/features/onboarding/components/Onboarding';
import { OnboardingTV } from '@/features/onboarding/components/OnboardingTV';
import { isTV } from '@/utils/tv';

export default function OnboardingScreen() {
  return isTV ? <OnboardingTV /> : <Onboarding />;
}
