import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { isCompatibleEntry, type ExtensionManifest } from 'react-native-consumet/core';
import { useToast } from '@/components/ui/heroui';
import { ExtensionPick } from '@/features/extensions/components/FirstRunSheet';
import { installExtensions, isRecommended, offerLine, offeredExtensions } from '@/features/extensions/extensions';
import { isOfficialRepository, repositoryOf, useExtensionStore } from '@/stores/useExtensionStore';
import { useOnboardingStore } from '@/stores/useOnboardingStore';
import { OnboardingPage, type Flow } from './OnboardingPage';

const GROUPS: [string, ExtensionManifest['category']][] = [
  ['Anime', 'anime'],
  ['Manga', 'manga'],
  ['Movies and TV', 'movies'],
];

/**
 * Pick extensions from the repositories added: the recommended ones ticked. Installing runs on in the background, so
 * the next pages fill the wait; a failure says so in a toast.
 */
export const ExtensionsPage = ({ flow }: { flow: Flow }) => {
  const { toast } = useToast();
  const registry = useExtensionStore((state) => state.registry);
  const [ticked, setTicked] = useState<Record<string, boolean>>({});

  const extensions = registry.extensions.filter(isCompatibleEntry);
  const isTicked = (extension: ExtensionManifest) => ticked[extension.id] ?? isRecommended(extension);
  const offered = GROUPS.map(([label, category]) => [label, offeredExtensions(extensions, category)] as const);
  const chosen = offered.flatMap(([, ofType]) => ofType).filter(isTicked);

  const install = () => {
    useOnboardingStore.getState().markSourcesPicked();
    if (chosen.length) {
      flow.setScene({ extensions: { picked: chosen.length, installed: 0 } });
      let installed = 0;
      void installExtensions(chosen, (_, done) => {
        if (done) installed += 1;
        flow.setScene({ extensions: { picked: chosen.length, installed } });
      }).then((failed) => {
        if (failed.length)
          toast.show({
            variant: 'danger',
            label: `Couldn't install ${failed.join(', ')}`,
            description: 'Try again from Settings › Extensions.',
          });
      });
    }
    flow.next();
  };

  if (!extensions.length) {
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
      {offered.map(
        ([label, ofType]) =>
          ofType.length > 0 && (
            <View key={label}>
              <Text className="pb-1 text-xs font-semibold uppercase tracking-wider text-subtle">{label}</Text>
              {ofType.map((extension) => (
                <ExtensionPick
                  key={extension.id}
                  testID="onboarding-extension"
                  title={extension.name}
                  detail={[
                    extension.version,
                    offerLine(extension),
                    isOfficialRepository(repositoryOf(extension.id)) ? undefined : 'Untrusted',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  on={isTicked(extension)}
                  onPress={() => {
                    const on = !isTicked(extension);
                    setTicked((state) => ({ ...state, [extension.id]: on }));
                    const picked = chosen.length + (on ? 1 : -1);
                    flow.setScene({ extensions: { picked, installed: 0 } });
                  }}
                />
              ))}
            </View>
          ),
      )}
    </OnboardingPage>
  );
};
