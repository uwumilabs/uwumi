// eslint-disable-next-line no-restricted-imports -- uniwind's CSS entry sits at the repo root (metro.config.js)
import '../../global.css';
import '@/bootstrap';
import { SETTINGS_SCREENS } from '@/utils/routes';
import { IS_PLAY_BUILD } from '@/constants/config';
import { useFinishLaunchAnimation } from '@/modules/launch-animation/launchAnimation';
import { useHomeFeedSettled } from '@/api/mediaQueries';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, usePathname } from 'expo-router';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCallback, useEffect, useMemo } from 'react';
import Animated, { Easing, FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useOtaUpdates } from '@/features/updates/hooks/useOtaUpdates';
import { useEpisodeAlertTaps } from '@/features/favorites/episodeAlerts';
import { useAppShortcutLinks } from '@/modules/app-shortcuts/appShortcuts';
import { HEADER_OVER_PAGE, useNativeHeaderOptions } from '@/hooks/useNativeHeaderOptions';
import { TopBannerContext } from '@/hooks/useScreenTopInset';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useOnboardingStore } from '@/stores/useOnboardingStore';
import { Platform, Text, View } from 'react-native';
import { ensureNotificationPermission } from '@/lib/notifications';
import { HeroUINativeProvider } from '@/components/ui/heroui';
import { KeyboardAvoidingView, KeyboardProvider } from 'react-native-keyboard-controller';
import { OtaUpdateToast } from '@/features/updates/components/OtaUpdateToast';
import { UpdateDialog } from '@/features/updates/components/UpdateDialog';
import { FirstRunSheet } from '@/features/extensions/components/FirstRunSheet';
import { AppVideoProvider, VIDEO_PORTAL_HOST } from '@/features/watch/components/AppVideoProvider';
import { VideoPortalHost } from 'react-native-video-toolkit';
import { isTV } from '@/utils/tv';
import { TAB_BAR_HEIGHT, TABS } from '@/components/navigation/homeTabs';
import { PerfWindows, perfScreenLayout } from '@/perf/perfHarness';
import { ShownScreenLayout } from '@/hooks/useShownWindowDimensions';
import { useImagePreviewOpen } from '@/components/ui/ImagePreview';
// The info page's floating Continue button and selection toolbar, with the gap above them
const INFO_FLOATING_HEIGHT = 80;

export const unstable_settings = {
  anchor: '(tabs)',
};

// Android's native headers take the status bar's room from the window, which the banner already covers
const HEADER_UNDER_BANNER = { headerConfig: { disableTopInsetApplication: true } };

const FILL = { flex: 1 };

const IncognitoFrame = ({ children }: { children: (bannerShown: boolean) => React.ReactNode }) => {
  const incognito = usePreferencesStore((state) => state.incognito);
  const fullScreen = /^\/(watch|read)\//.test(usePathname());
  const insets = useSafeAreaInsets();
  const theme = useCurrentTheme();
  const shown = incognito && !fullScreen;
  const childInsets = useMemo(() => (shown ? { ...insets, top: 0 } : insets), [shown, insets]);
  return (
    <View style={{ flex: 1 }}>
      {shown && (
        <Animated.View
          entering={FadeInUp.duration(400).easing(Easing.bezier(0.05, 0.7, 0.1, 1))}
          exiting={FadeOutUp.duration(200).easing(Easing.bezier(0.3, 0, 0.8, 0.15))}
          style={{ paddingTop: insets.top, backgroundColor: theme.accent }}>
          <Text className="py-1 text-center text-xs font-semibold" style={{ color: theme.accentForeground }}>
            Incognito mode
          </Text>
        </Animated.View>
      )}
      <TopBannerContext.Provider value={shown}>
        <SafeAreaInsetsContext.Provider value={childInsets}>{children(shown)}</SafeAreaInsetsContext.Provider>
      </TopBannerContext.Provider>
    </View>
  );
};

const screenLayout = ({ route, children }: { route: { name: string }; children: React.ReactElement }) => (
  <ShownScreenLayout>{perfScreenLayout ? perfScreenLayout({ route, children }) : children}</ShownScreenLayout>
);

const AppContent = () => {
  const headerOptions = useNativeHeaderOptions();
  useOtaUpdates();
  useEpisodeAlertTaps();
  useAppShortcutLinks();

  const currentTheme = useCurrentTheme();
  const { isDark } = currentTheme;
  const previewOpen = useImagePreviewOpen((state) => state.open);
  useEffect(() => {
    // Android 13+: downloads show their progress in a notification (plugins/withBackgroundDownloads.js)
    if (Platform.OS === 'android') {
      ensureNotificationPermission().catch((error) => console.warn('Notification permission request failed:', error));
    }
  }, []);

  // The launch animation waits for the home feed's first answer (not for the update check, whose dialog shows whenever
  // it answers), or for setup, which shows no feed
  const homeFeedSettled = useHomeFeedSettled();
  const setupShown = useOnboardingStore((state) => state.shown);
  useFinishLaunchAnimation(homeFeedSettled || setupShown);

  // A toast over the native tab bar can't be pressed (the bar takes the touch), so on a tab it sits above the bar; on
  // an info page it clears the floating Continue and the selection's toolbar, which its Undo would otherwise cover
  const pathname = usePathname();
  const { bottom } = useSafeAreaInsets();
  const onTabs = !isTV && TABS.some(({ href }) => href === pathname);
  const onInfo = !isTV && pathname.startsWith('/info/');
  const toastInsets = useMemo(
    () => ({
      bottom: bottom + (Platform.OS === 'ios' ? 6 : 12) + (onTabs ? TAB_BAR_HEIGHT : onInfo ? INFO_FLOATING_HEIGHT : 0),
    }),
    [bottom, onTabs, onInfo],
  );

  const contentWrapper = useCallback(
    (children: React.ReactNode) => (
      // A style, not className: uniwind doesn't style this third-party view, and at zero height the toasts drawn
      // outside it couldn't be pressed
      <KeyboardAvoidingView pointerEvents="box-none" behavior="padding" keyboardVerticalOffset={12} style={FILL}>
        {children}
      </KeyboardAvoidingView>
    ),
    [],
  );

  // The navigators paint their container with this background; on iOS it shows behind a
  // screen's rounded corners during push transitions, so it must match the app theme.
  const baseNavigationTheme = isDark ? DarkTheme : DefaultTheme;
  const screenBackground = currentTheme.screenBackground;
  const navigationTheme = {
    ...baseNavigationTheme,
    colors: {
      ...baseNavigationTheme.colors,
      background: screenBackground,
      card: screenBackground,
      text: currentTheme.foreground,
      border: currentTheme.border,
      primary: currentTheme.accent,
    },
  };

  return (
    <HeroUINativeProvider
      config={{
        toast: {
          disableFullWindowOverlay: true,
          contentWrapper,
          insets: toastInsets,
          defaultProps: {
            placement: 'bottom',
          },
        },
        devInfo: {
          stylingPrinciples: false,
        },
      }}>
      <ThemeProvider value={navigationTheme}>
        <View style={FILL} importantForAccessibility={previewOpen ? 'no-hide-descendants' : 'auto'}>
          <IncognitoFrame>
            {(bannerShown) => (
              <Stack
                screenOptions={{
                  headerShown: false,
                  unstable_nativeProps: bannerShown ? HEADER_UNDER_BANNER : undefined,
                }}
                screenLayout={screenLayout}>
                {/* Setup stands in for the whole app until it's finished or skipped: Back on its first page leaves the
                    app rather than skipping it */}
                <Stack.Protected guard={!setupShown} redirectTo="/onboarding">
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen name="browse/[mediaType]" />
                  <Stack.Screen name="search/[mediaType]" />
                  <Stack.Screen name="info/[mediaType]" options={{ ...headerOptions, ...HEADER_OVER_PAGE }} />
                  <Stack.Screen name="watch/[mediaType]" />
                  {/* Over the pages, so the reader's menu tap can hide it without moving them; the reader gives it
                      its look */}
                  <Stack.Screen name="read/[id]" options={{ ...headerOptions, ...HEADER_OVER_PAGE }} />
                  {/* In the root stack rather than a nested one, so iOS gives the first of them a native back button too */}
                  {Object.entries(SETTINGS_SCREENS).map(([name, { title }]) => (
                    <Stack.Screen
                      key={name}
                      name={`(settings)/${name}`}
                      options={{ ...headerOptions, headerShown: true, title }}
                    />
                  ))}
                </Stack.Protected>
                <Stack.Protected guard={setupShown}>
                  <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
                </Stack.Protected>
                <Stack.Screen name="+not-found" />
              </Stack>
            )}
          </IncognitoFrame>
        </View>
      </ThemeProvider>
      <PerfWindows />
      {/* Player sheets (the episodes panel) render here, inside HeroUI's provider so its components work */}
      <VideoPortalHost name={VIDEO_PORTAL_HOST} />
      <OtaUpdateToast />
      {!IS_PLAY_BUILD && <UpdateDialog />}
      <FirstRunSheet />
    </HeroUINativeProvider>
  );
};

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <QueryClientProvider client={queryClient}>
          <AppVideoProvider>
            <AppContent />
          </AppVideoProvider>
        </QueryClientProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
