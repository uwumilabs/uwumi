import { LinearGradient } from 'expo-linear-gradient';
import React, { createContext, useContext, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { choiceLabel } from '@/components/ui/ChoiceDialog';
import { IoniconsIcon } from '@/components/ui/Icons';
import { AUTO_BACKUP_OPTIONS, needsBackupFolder } from '@/features/data/backup';
import { useExtensionPicks, type ExtensionPicks } from '@/features/extensions/components/FirstRunSheet';
import { useAddRepository, type RepositoryAdding } from '@/features/extensions/components/RepositoriesScreen';
import { useBackHandler } from '@/hooks/useBackHandler';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useFadingEdge } from '@/hooks/useFadingEdge';
import { isOfficialRepository, useExtensionStore, type Repository } from '@/stores/useExtensionStore';
import { useNetworkStore } from '@/stores/useNetworkStore';
import { useOnboardingStore } from '@/stores/useOnboardingStore';
import { TITLE_LANGUAGE_OPTIONS, usePreferencesStore } from '@/stores/usePreferencesStore';
import { countOf, hexToRGB } from '@/utils/format';
import { ENTER_EASING } from '@/utils/motion';
import { focusOnMount, isTV, TV_RING_ROOM } from '@/utils/tv';
import type { PageScenes, SceneId, SceneStates } from './OnboardingArt';

/** How a page moves the setup along, and what the pages share */
export interface Flow {
  next: () => void;
  goTo: (step: SceneId) => void;
  has: (step: SceneId) => boolean;
  /** Which step a page is on, for the illustration */
  setScene: (states: PageScenes) => void;
  /** Setup is done or skipped: it closes */
  finish: () => void;
  /** The repository being added; on TV the QR code beside the page adds to it too */
  adding: RepositoryAdding;
  /** The extensions ticked, kept while the TV's pages come and go */
  picks: ExtensionPicks;
}

/** The repository being checked, else the ones added */
const repositoryScene = (
  { checking, error, previews }: RepositoryAdding,
  added: Pick<Repository, 'signedBy'>[],
): SceneStates['repository'] => {
  if (checking) return 'checking';
  if (error) return 'failed';
  const shown = previews.length ? previews : added;
  if (!shown.length) return 'idle';
  return shown.every(isOfficialRepository) ? 'verified' : 'untrusted';
};

/**
 * Where the illustration is, in pages: -0.5 until `intro` builds the welcome scene in as setup first lays out, which is
 * as the launch animation leaves (the root layout lets it go once setup shows), so one runs into the other
 */
export const useSetupPosition = () => {
  const reducedMotion = useReducedMotion();
  const position = useSharedValue(reducedMotion ? 0 : -0.5);
  const intro = () => {
    if (position.get() < 0) position.set(withDelay(150, withTiming(0, { duration: 900, easing: ENTER_EASING })));
  };
  return { position, intro };
};

/**
 * What both pagers share: the flow, what the illustration shows, and Back. On the first page Back goes back to the app
 * when setup was opened again from Settings; otherwise Android's own Back leaves the app, as setup is all there is.
 */
export const useSetupFlow = (pages: SceneId[], index: number, moveTo: (target: number) => void) => {
  const [scene, setScene] = useState<PageScenes>({});
  const adding = useAddRepository();
  const repositories = useExtensionStore((state) => state.repositories);
  const picks = useExtensionPicks();
  const titles = usePreferencesStore((state) => state.titleLanguage);
  const dns = useNetworkStore((state) => state.dns);
  const replaying = useOnboardingStore((state) => state.replaying);
  const flow: Flow = {
    next: () => moveTo(Math.min(index + 1, pages.length - 1)),
    goTo: (step) => pages.includes(step) && moveTo(pages.indexOf(step)),
    has: (step) => pages.includes(step),
    setScene: (states) => setScene((current) => ({ ...current, ...states })),
    // The root stack swaps setup for the app as the store says it's done
    finish: () => useOnboardingStore.getState().finish(),
    adding,
    picks,
  };
  useBackHandler(index > 0 || replaying, () => {
    if (index > 0) moveTo(index - 1);
    else flow.finish();
    return true;
  });
  const states: SceneStates = {
    ...scene,
    repository: repositoryScene(adding, repositories),
    extensions: picks.chosen.length,
    titles,
    network: dns === 'system' ? 'blocked' : 'working',
  };
  return { flow, states };
};

// Phones: the fade at the top of a page's scroll area, under the illustration
const EDGE = 16;

/** Where a page's text starts (below the header and the illustration on phones) and how wide a page is */
export const PageLayoutContext = createContext({ top: 0, width: 0 });

export interface PageAction {
  testID: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
}

/**
 * One setup page: its title and text, what it asks, and its buttons at the bottom. On a phone the illustration above
 * it belongs to the whole setup, so the page leaves room for it; on TV it sits beside the page.
 */
export const OnboardingPage = ({
  testID,
  title,
  body,
  primary,
  secondary,
  children,
}: {
  testID: string;
  title: string;
  body?: string;
  primary?: PageAction;
  secondary?: PageAction;
  children?: React.ReactNode;
}) => {
  const { top, width } = useContext(PageLayoutContext);
  const fadingEdge = useFadingEdge(TV_RING_ROOM * 2);
  const insets = useSafeAreaInsets();
  const theme = useCurrentTheme();
  const padding = isTV ? TV_RING_ROOM : 24;

  const secondaryButton = secondary && (
    <Button
      testID={secondary.testID}
      variant="ghost"
      size={isTV ? 'lg' : 'md'}
      isDisabled={secondary.disabled}
      onPress={secondary.onPress}>
      <Button.Label className="text-accent">{secondary.label}</Button.Label>
    </Button>
  );
  const primaryButton = primary && (
    <Button
      testID={primary.testID}
      size="lg"
      ref={isTV ? focusOnMount : undefined}
      isDisabled={primary.disabled || primary.busy}
      onPress={primary.onPress}>
      {primary.busy && <ActivityIndicator color={theme.accentForeground} />}
      <Button.Label>{primary.label}</Button.Label>
    </Button>
  );

  const scroll = (
    <ScrollView
      style={isTV ? { flexGrow: 0, flexShrink: 1, marginHorizontal: -TV_RING_ROOM } : { flex: 1 }}
      contentContainerStyle={{
        paddingTop: isTV ? top : EDGE,
        paddingHorizontal: padding,
        paddingBottom: isTV ? TV_RING_ROOM : 24,
        gap: isTV ? 14 : 10,
      }}
      keyboardShouldPersistTaps="handled"
      {...(isTV ? fadingEdge : undefined)}
      showsVerticalScrollIndicator={false}>
      <Text
        accessibilityRole="header"
        className={
          isTV
            ? 'text-4xl font-bold leading-[44px] text-foreground'
            : 'text-[28px] font-bold leading-[34px] text-foreground'
        }>
        {title}
      </Text>
      {!!body && (
        <Text className={isTV ? 'text-lg leading-7 text-muted' : 'text-[15px] leading-[22px] text-muted'}>{body}</Text>
      )}
      {!!children && <View className={isTV ? 'mt-4 gap-4' : 'mt-3 gap-3'}>{children}</View>}
    </ScrollView>
  );
  const clear = hexToRGB(theme.screenBackground, 0);

  return (
    // TV: the page takes its content's height up to its column's, so a short page sits centred with its buttons under
    // it, and a long one scrolls above buttons that stay in view
    <View testID={testID} style={isTV ? { width, flexShrink: 1 } : { width, flex: 1 }}>
      {isTV ? (
        scroll
      ) : (
        // Phones: the scroll area starts under the illustration, which floats over the pager, so a page that scrolls
        // never slides under it; its edges fade
        <View style={{ flex: 1, marginTop: top - EDGE }}>
          {scroll}
          <LinearGradient
            pointerEvents="none"
            colors={[theme.screenBackground, clear]}
            style={[styles.edge, { top: 0 }]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={[clear, theme.screenBackground]}
            style={[styles.edge, { bottom: 0 }]}
          />
        </View>
      )}
      {isTV ? (
        <View className="flex-row gap-6 pt-5">
          {primaryButton}
          {secondaryButton}
        </View>
      ) : (
        <View style={{ paddingHorizontal: padding, paddingTop: 4, paddingBottom: insets.bottom + 16, gap: 4 }}>
          {secondaryButton}
          {primaryButton}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  edge: { position: 'absolute', left: 0, right: 0, height: EDGE },
});

/** A rounded card of rows, the setup's lists */
export const SetupCard = ({ children }: { children: React.ReactNode }) => (
  <View className="overflow-hidden rounded-[20px] bg-surface">{children}</View>
);

/** A row of a SetupCard: a tick or icon, what it is, and a value */
export const SetupRow = ({
  icon,
  label,
  value,
  last,
}: {
  icon?: React.ReactNode;
  label: string;
  value?: string;
  last?: boolean;
}) => {
  const theme = useCurrentTheme();
  return (
    <View
      className="min-h-[54px] flex-row items-center gap-3.5 px-4 py-2"
      style={last ? undefined : { borderBottomWidth: 1, borderBottomColor: theme.separator }}>
      {icon}
      <Text className="flex-1 text-base text-foreground">{label}</Text>
      {!!value && <Text className="text-sm text-muted">{value}</Text>}
    </View>
  );
};

/** The first page. Get started skips the restore page; after a restore there's no repository page, so it goes on */
export const WelcomePage = ({ flow }: { flow: Flow }) => (
  <OnboardingPage
    testID="onboarding-welcome"
    title="Anime, manga, films and shows, in one place"
    body="uwumi finds what to watch on AniList and TMDB, and plays it through extensions you choose."
    primary={{
      testID: 'onboarding-start',
      label: 'Get started',
      onPress: () => (flow.has('repository') ? flow.goTo('repository') : flow.next()),
    }}
    secondary={
      flow.has('restore')
        ? { testID: 'onboarding-have-backup', label: 'I have a backup', onPress: () => flow.goTo('restore') }
        : { testID: 'onboarding-skip-setup', label: 'Skip', onPress: flow.finish }
    }
  />
);

export const DonePage = ({ flow }: { flow: Flow }) => {
  const theme = useCurrentTheme();
  const installed = useExtensionStore((state) => Object.keys(state.installed).length);
  const repositories = useExtensionStore((state) => state.repositories.length);
  const autoBackupDays = usePreferencesStore((state) => state.autoBackupDays);
  const backupFolderUri = usePreferencesStore((state) => state.backupFolderUri);
  const titleLanguage = usePreferencesStore((state) => state.titleLanguage);
  const tick = <IoniconsIcon name="checkmark" size={20} color={theme.success} />;
  const backups = choiceLabel(AUTO_BACKUP_OPTIONS, autoBackupDays);
  return (
    <OnboardingPage
      testID="onboarding-done"
      title="You're all set"
      body={
        repositories ? "Here's what's ready." : 'Add a repository any time in Settings › Extensions to start playing.'
      }
      primary={{ testID: 'onboarding-finish', label: 'Start watching', onPress: flow.finish }}>
      <SetupCard>
        {installed > 0 && <SetupRow icon={tick} label={`${countOf(installed, 'extension')} installed`} />}
        {autoBackupDays > 0 && !needsBackupFolder({ autoBackupDays, backupFolderUri }) && (
          <SetupRow icon={tick} label={`Backups ${backups?.toLowerCase() ?? 'on'}`} />
        )}
        <SetupRow icon={tick} label={`Titles in ${choiceLabel(TITLE_LANGUAGE_OPTIONS, titleLanguage)}`} last />
      </SetupCard>
    </OnboardingPage>
  );
};
