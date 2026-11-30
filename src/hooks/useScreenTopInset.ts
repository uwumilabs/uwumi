import { createContext, useContext } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Whether the incognito banner is over the app; the root layout provides it */
export const TopBannerContext = createContext(false);

/**
 * The status bar's room at the top of a screen, or none under the incognito banner, which covers the status bar.
 * iOS native tabs give each tab its own SafeAreaProvider, which measures natively and can report the status bar's
 * height below the banner (a gap), so the banner says it's there through a context of its own.
 */
export const useScreenTopInset = () => {
  const bannerShown = useContext(TopBannerContext);
  const { top } = useSafeAreaInsets();
  return bannerShown ? 0 : top;
};
