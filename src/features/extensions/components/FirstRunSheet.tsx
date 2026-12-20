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
import { installExtensions, isRecommended, offerLine, offeredExtensions } from '@/features/extensions/extensions';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useFadingEdge } from '@/hooks/useFadingEdge';
import { useExtensionStore } from '@/stores/useExtensionStore';
import { useOnboardingStore } from '@/stores/useOnboardingStore';
import { focusOnMount, isTV } from '@/utils/tv';
import { TALL_SHEET } from '@/components/native/sheet/sheetPlatform';

// TV: room beside the rows for their focus ring, which the list's edges would clip
const RING_ROOM = 12;

/** Whether the sheet is up; opened by itself on a first run, and in development with `useFirstRunStore.setState` */
export const useFirstRunStore = create<{ open: boolean }>(() => ({ open: false }));

/** An extension to tick: setup's extensions page lists them too */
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

const SectionLabel = ({ children }: { children: string }) => (
  <Text className="pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-subtle">{children}</Text>
);

/**
 * One sheet to install the recommended extensions (ticked), instead of finding out a play needs one. Shown once, when
 * a repository lists some and none are installed: for people who added their first repository after setup, which
 * asks the same itself (the sheet waits while setup is up). Later leaves Settings › Extensions for it.
 */
export const FirstRunSheet = () => {
  const { toast } = useToast();
  const registry = useExtensionStore((state) => state.registry);
  const noneInstalled = useExtensionStore((state) => Object.keys(state.installed).length === 0);
  const open = useFirstRunStore((state) => state.open);
  const handled = useOnboardingStore((state) => state.sourcesPicked);
  const inSetup = useOnboardingStore((state) => state.shown);
  const [ticked, setTicked] = useState<Record<string, boolean> | null>(null);
  const [installing, setInstalling] = useState(false);
  const [offered, setOffered] = useState(false);
  const fadingEdge = useFadingEdge(RING_ROOM * 2);

  const extensions = registry.extensions.filter(isCompatibleEntry);
  // Opened while rendering once the list has arrived, so the first frame with it already shows the sheet. Own state:
  // React re-renders before committing, while setting a store here is an update during render (a dev error)
  if (!handled && !inSetup && !offered && noneInstalled && extensions.length > 0) setOffered(true);
  const shown = open || (offered && !handled);

  const isTicked = (extension: ExtensionManifest) => ticked?.[extension.id] ?? isRecommended(extension);
  const toggle = (extension: ExtensionManifest) =>
    setTicked((state) => ({ ...state, [extension.id]: !isTicked(extension) }));
  const chosen = extensions.filter(isTicked);

  const close = () => {
    useOnboardingStore.getState().markSourcesPicked();
    useFirstRunStore.setState({ open: false });
  };

  const install = async () => {
    setInstalling(true);
    const failed = await installExtensions(chosen);
    setInstalling(false);
    close();
    toast.show(
      failed.length
        ? {
            variant: 'danger',
            label: `Couldn't install ${failed.join(', ')}`,
            description: 'Try again from Settings › Extensions.',
          }
        : { label: chosen.length === 1 ? 'Extension installed' : `${chosen.length} extensions installed` },
    );
  };

  if (handled && !open) return null;

  const group = (label: string, category: ExtensionManifest['category']) => {
    const ofType = offeredExtensions(extensions, category);
    if (!ofType.length) return null;
    return (
      <View>
        <SectionLabel>{label}</SectionLabel>
        {ofType.map((extension) => (
          <ExtensionPick
            key={extension.id}
            testID="first-run-extension"
            title={extension.name}
            detail={offerLine(extension) ?? extension.description}
            on={isTicked(extension)}
            onPress={() => toggle(extension)}
          />
        ))}
      </View>
    );
  };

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
  const list = (
    <>
      {group('Anime', 'anime')}
      {group('Manga', 'manga')}
      {group('Movies and TV', 'movies')}
    </>
  );
  const installButton = (
    <Button
      testID="first-run-install"
      size="lg"
      className={isTV ? undefined : 'mt-4'}
      ref={focusOnMount}
      isDisabled={installing}
      onPress={install}>
      <Button.Label>
        {installing
          ? 'Installing…'
          : chosen.length
            ? `Install ${chosen.length} extension${chosen.length === 1 ? '' : 's'}`
            : 'Continue'}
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
            style={{ flex: 1, marginHorizontal: -RING_ROOM }}
            contentContainerStyle={{ paddingHorizontal: RING_ROOM, paddingBottom: RING_ROOM }}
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
