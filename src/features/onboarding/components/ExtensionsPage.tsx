import React from 'react';
import { useToast } from '@/components/ui/heroui';
import { ExtensionPickList } from '@/features/extensions/components/FirstRunSheet';
import { installExtensions, installFailure } from '@/features/extensions/extensions';
import { useOnboardingStore } from '@/stores/useOnboardingStore';
import { OnboardingPage, type Flow } from './OnboardingPage';

/**
 * Pick extensions from the repositories added: the recommended ones ticked. Installing runs on in the background, so
 * the next pages fill the wait; a failure says so in a toast.
 */
export const ExtensionsPage = ({ flow }: { flow: Flow }) => {
  const { toast } = useToast();
  const { listed, chosen } = flow.picks;

  const install = () => {
    useOnboardingStore.getState().markSourcesPicked();
    if (chosen.length) {
      void installExtensions(chosen).then((failed) => {
        if (failed.length) toast.show(installFailure(failed));
      });
    }
    flow.next();
  };

  if (!listed) {
    return (
      <OnboardingPage
        testID="onboarding-extensions-empty"
        title="Pick extensions"
        body="Add a repository first: its extensions show here. You can also add one later in Settings › Extensions."
        primary={{ testID: 'onboarding-extensions-skip', label: 'Continue', onPress: flow.next }}
      />
    );
  }

  return (
    <OnboardingPage
      testID="onboarding-extensions"
      title="Pick extensions"
      body="The ones their repository recommends are ticked. Change them any time in Settings › Extensions."
      primary={{
        testID: 'onboarding-extensions-install',
        label: chosen.length ? `Install ${chosen.length}` : 'Continue',
        onPress: install,
      }}>
      <ExtensionPickList picks={flow.picks} testID="onboarding-extension" />
    </OnboardingPage>
  );
};
