// Development only (More lists it in dev builds): MMKV's keys, to inspect or wipe
import React from 'react';
import { DevSettings, ScrollView, Text } from 'react-native';
import { ThemedView, HUYStack } from '@/components/ui/ui-primitives';
import { storage } from '@/lib/MMKV';
import { Button } from '@/components/ui/heroui';
import { DEV_PLAY_BUILD_KEY, IS_PLAY_BUILD } from '@/constants/config';
import { resetOnboarding } from '@/stores/useOnboardingStore';

// Its keys cleared, setup takes over again; at launch it would open by itself only with no repository or history either
const replaySetup = resetOnboarding;

const logAllKeys = () => {
  for (const key of storage.getAllKeys()) console.log(`Key: ${key}, Value: ${storage.getString(key)}`);
};

const deleteAllKeys = () => {
  for (const key of storage.getAllKeys()) storage.remove(key);
};

// The build is read as the app starts, so switching reloads it
const switchBuild = () => {
  if (IS_PLAY_BUILD) storage.remove(DEV_PLAY_BUILD_KEY);
  else storage.set(DEV_PLAY_BUILD_KEY, true);
  DevSettings.reload(IS_PLAY_BUILD ? 'Back to a GitHub build' : 'Acting as a Play build');
};

// Metro drops this require with the __DEV__ branch, so release bundles never include the fake downloads
const devFixtures: typeof import('@/features/downloads/devFixtures') | undefined = __DEV__
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('@/features/downloads/devFixtures')
  : undefined;

const Example = () => (
  <ThemedView testID="example-screen">
    <ScrollView className="space-y-3">
      <HUYStack className="p-4 gap-3">
        <Text className="text-xs font-bold text-accent mt-4">Build</Text>
        <Text className="text-sm text-muted">
          {IS_PLAY_BUILD
            ? 'Acting as a Google Play build: no GitHub updates, NSFW extensions or default extensions.'
            : 'A GitHub build.'}{' '}
          Switching keeps the repositories already added; to see a first launch, delete all MMKV keys first.
        </Text>
        <Button testID="example-play-build" onPress={switchBuild}>
          {IS_PLAY_BUILD ? 'Act as a GitHub build' : 'Act as a Play build'}
        </Button>
        <Text className="text-xs font-bold text-accent mt-4">Setup</Text>
        <Button testID="example-replay-setup" onPress={replaySetup}>
          Clear setup keys and replay it
        </Button>
        <Text className="text-xs font-bold text-accent mt-4">MMKV Storage</Text>
        <Button testID="example-log-keys" onPress={logAllKeys}>
          Get All MMKV Keys
        </Button>
        <Button testID="example-delete-keys" onPress={deleteAllKeys}>
          delete All MMKV Keys
        </Button>
        {devFixtures && (
          <>
            <Text className="text-xs font-bold text-accent mt-4">Downloads</Text>
            <Button testID="example-add-fake-downloads" onPress={devFixtures.addFakeDownloads}>
              Add fake downloads
            </Button>
            <Button testID="example-remove-fake-downloads" onPress={devFixtures.removeFakeDownloads}>
              Remove fake downloads
            </Button>
          </>
        )}
      </HUYStack>
    </ScrollView>
  </ThemedView>
);

export default Example;
