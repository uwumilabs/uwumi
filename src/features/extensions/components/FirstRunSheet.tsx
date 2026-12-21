import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { create } from 'zustand';
import { isCompatibleEntry, type ExtensionManifest } from 'react-native-consumet/core';
import { BottomSheet } from '@/components/native/sheet/BottomSheet';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/heroui';
import { IoniconsIcon } from '@/components/ui/Icons';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import {
  EXTENSION_KINDS,
  installExtensions,
  installFailure,
  isRecommended,
  offerLine,
  offeredExtensions,
  untrustedLabel,
} from '@/features/extensions/extensions';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useFadingEdge } from '@/hooks/useFadingEdge';
import { useExtensionStore } from '@/stores/useExtensionStore';
import { useOnboardingStore } from '@/stores/useOnboardingStore';
import { countOf } from '@/utils/format';
import { focusOnMount, isTV, TV_RING_ROOM } from '@/utils/tv';
import { TALL_SHEET } from '@/components/native/sheet/sheetPlatform';

/** Whether the sheet is up; opened by itself on a first run, and in development with `useFirstRunStore.setState` */
export const useFirstRunStore = create<{ open: boolean }>(() => ({ open: false }));

const TEXT_COLUMN = { flexGrow: 1, flexShrink: 1, flexBasis: 0 };

export const ExtensionPick = ({
  testID,
  title,
  detail,
  on,
  onPress,
}: {
  testID: string;
  title: string;
  detail?: string;
  on: boolean;
  onPress: () => void;
}) => {
  const theme = useCurrentTheme();
  return (
    <TVFocusWrapper
      testID={testID}
      onPress={onPress}
      focusScale={1}
      focusBorderRadius={12}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      accessibilityLabel={title}
      className="min-h-[52px] flex-row items-center gap-3 rounded-xl px-1 py-1.5">
      {/* A definite basis: in an iOS sheet flex-1's percentage one let a long line widen the row past the sheet's edge */}
      <HUYStack style={TEXT_COLUMN}>
        <Text className="text-[15px] text-foreground">{title}</Text>
        {!!detail && (
          <Text className="text-xs text-subtle" numberOfLines={1}>
            {detail}
          </Text>
        )}
      </HUYStack>
      <View
        className="size-6 items-center justify-center rounded-full"
        style={on ? { backgroundColor: theme.accent } : { borderWidth: 2, borderColor: theme.border }}>
        {on && <IoniconsIcon name="checkmark" size={14} color={theme.accentForeground} />}
      </View>
    </TVFocusWrapper>
  );
};

/** What setup and this sheet offer to install, and which are ticked (the recommended ones, until changed) */
export const useExtensionPicks = () => {
  const registry = useExtensionStore((state) => state.registry);
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const extensions = registry.extensions.filter(isCompatibleEntry);
  const groups = EXTENSION_KINDS.map(({ label, category }) => ({
    label,
    extensions: offeredExtensions(extensions, category),
  })).filter((group) => group.extensions.length > 0);
  const isTicked = (extension: ExtensionManifest) => ticked[extension.id] ?? isRecommended(extension);
  const chosen = groups.flatMap((group) => group.extensions).filter(isTicked);
  const toggle = (extension: ExtensionManifest) =>
    setTicked((state) => ({ ...state, [extension.id]: !(state[extension.id] ?? isRecommended(extension)) }));
  return { listed: groups.length > 0, groups, isTicked, toggle, chosen };
};

export type ExtensionPicks = ReturnType<typeof useExtensionPicks>;

/** The extensions on offer by kind, each with its version, what it plays and whether its repository is trusted */
export const ExtensionPickList = ({ picks, testID }: { picks: ExtensionPicks; testID: string }) =>
  picks.groups.map(({ label, extensions }) => (
    <View key={label}>
      <Text className="pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-subtle">{label}</Text>
      {extensions.map((extension) => (
        <ExtensionPick
          key={extension.id}
          testID={testID}
          title={extension.name}
          detail={[extension.version, offerLine(extension), untrustedLabel(extension.id)].filter(Boolean).join(' · ')}
          on={picks.isTicked(extension)}
          onPress={() => picks.toggle(extension)}
        />
      ))}
    </View>
  ));

/**
 * One sheet to install the recommended extensions (ticked), instead of finding out a play needs one. Shown once, when
 * a repository lists some and none are installed: for people who added their first repository after setup, which
 * asks the same itself (the sheet waits while setup is up). Later leaves Settings › Extensions for it.
 */
export const FirstRunSheet = () => {
  const { toast } = useToast();
  const picks = useExtensionPicks();
  const { listed, chosen } = picks;
  const noneInstalled = useExtensionStore((state) => Object.keys(state.installed).length === 0);
  const open = useFirstRunStore((state) => state.open);
  const handled = useOnboardingStore((state) => state.sourcesPicked);
  const inSetup = useOnboardingStore((state) => state.shown);
  const [installing, setInstalling] = useState(false);
  const [offered, setOffered] = useState(false);
  const fadingEdge = useFadingEdge(TV_RING_ROOM * 2);

  // Opened while rendering once the list has arrived, so the first frame with it already shows the sheet. Own state:
  // React re-renders before committing, while setting a store here is an update during render (a dev error)
  if (!handled && !inSetup && !offered && noneInstalled && listed) setOffered(true);
  const shown = open || (offered && !handled);

  const close = () => {
    useOnboardingStore.getState().markSourcesPicked();
    useFirstRunStore.setState({ open: false });
  };

  const install = async () => {
    setInstalling(true);
    const failed = await installExtensions(chosen);
    setInstalling(false);
    close();
    toast.show(failed.length ? installFailure(failed) : { label: `${countOf(chosen.length, 'extension')} installed` });
  };

  if (handled && !open) return null;

  const header = (
    <>
      <HUXStack className="h-11 items-center justify-between">
        <Text className="text-[17px] font-semibold text-foreground">Pick your extensions</Text>
        <Button testID="first-run-later" variant="ghost" size="sm" onPress={close}>
          <Button.Label className="text-accent">Later</Button.Label>
        </Button>
      </HUXStack>
      <Text className="text-sm leading-5 text-muted">
        uwumi plays episodes, chapters and films from extensions. Your repository recommends these; change them any time
        in Settings › Extensions.
      </Text>
    </>
  );
  const list = <ExtensionPickList picks={picks} testID="first-run-extension" />;
  const installButton = (
    <Button
      testID="first-run-install"
      size="lg"
      className={isTV ? undefined : 'mt-4'}
      ref={focusOnMount}
      isDisabled={installing}
      onPress={install}>
      <Button.Label>
        {installing ? 'Installing…' : chosen.length ? `Install ${countOf(chosen.length, 'extension')}` : 'Continue'}
      </Button.Label>
    </Button>
  );

  if (isTV) {
    // The side panel: the list scrolls between the words and Install, which stay in view, so focusing Install as the
    // panel opens doesn't scroll the words away or cut its ring at the panel's edge
    return (
      <BottomSheet
        open={shown}
        onOpenChange={(isOpen) => !isOpen && close()}
        scrollable={false}
        contentContainerProps={{ style: { flex: 1 } }}
        testID="first-run-sheet">
        <HUYStack className="flex-1 gap-1 px-4">
          {header}
          <ScrollView
            style={{ flex: 1, marginHorizontal: -TV_RING_ROOM }}
            contentContainerStyle={{ paddingHorizontal: TV_RING_ROOM, paddingBottom: TV_RING_ROOM }}
            showsVerticalScrollIndicator={false}
            {...fadingEdge}>
            {list}
          </ScrollView>
          <View className="pt-3">{installButton}</View>
        </HUYStack>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet
      open={shown}
      onOpenChange={(isOpen) => !isOpen && close()}
      // Compose's sheet opens half-expanded, which would leave Install below the screen's edge
      snapPoints={TALL_SHEET}
      testID="first-run-sheet">
      <HUYStack className="gap-1 px-4 pb-4">
        {header}
        {list}
        {installButton}
      </HUYStack>
    </BottomSheet>
  );
};
