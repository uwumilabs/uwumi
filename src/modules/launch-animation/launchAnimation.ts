import { useEffect } from 'react';
import { requireOptionalNativeModule } from 'expo';

/** LaunchAnimationModule.kt and .swift beside this file. Missing from builds made before it, which have no animation. */
const launchAnimation = requireOptionalNativeModule<{ finish: () => Promise<void> }>('LaunchAnimationModule');

// From the app's first render, how long the animation may wait for it to be ready; offline or slow, the app shows anyway
const MAX_WAIT_MS = 2750;

/** Lets the launch animation leave, once it has played, when the app is `ready` */
export const useFinishLaunchAnimation = (ready: boolean) => {
  useEffect(() => {
    if (ready) launchAnimation?.finish();
  }, [ready]);
  useEffect(() => {
    const timer = setTimeout(() => launchAnimation?.finish(), MAX_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);
};
