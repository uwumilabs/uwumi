import React, { useState } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import { create } from 'zustand';
import { isCompatibleEntry, type ExtensionManifest } from 'react-native-consumet';
import { BottomSheet } from '@/components/native/sheet/BottomSheet';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Button } from '@/components/ui/Button';
import { DialogContent } from '@/components/ui/DialogContent';
import { Dialog, useToast } from '@/components/ui/heroui';
import { IoniconsIcon } from '@/components/ui/Icons';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { MediaType } from '@/constants/types';
import { isRecommended, offerLine } from '@/features/extensions/extensions';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { storage } from '@/lib/MMKV';
import { useExtensionStore } from '@/stores/useExtensionStore';
import { useProviders, useProviderStore } from '@/stores/useProviderStore';
import { isTV } from '@/utils/tv';

// Asked once per device: set by Install or Later, so the sheet never comes back
const HANDLED_KEY = 'sourcesPicked';
const FULL_HEIGHT = ['100%'];
const DEFAULT_MANGA = 'mangapill';
// The sheet offers a short list, so Install stays on screen; the rest are in Settings › Extensions
const MANGA_CHOICES: Record<string, string> = {
  mangapill: 'Most popular series',
  mangadex: 'Official uploads; some series missing',
};

/** Whether the sheet is up; opened by itself on a first run, and in development with `useFirstRunStore.setState` */
export const useFirstRunStore = create<{ open: boolean }>(() => ({ open: false }));

const Pick = ({
  testID,
  title,
  detail,
  on,
  radio,
  onPress,
}: {
  testID: string;
  title: string;
  detail?: string;
  on: boolean;
  radio?: boolean;
  onPress: () => void;
}) => {
  const theme = useCurrentTheme();
  return (
    <TVFocusWrapper
      testID={testID}
      onPress={onPress}
      focusScale={1}
      focusBorderRadius={12}
      accessibilityRole={radio ? 'radio' : 'checkbox'}
      accessibilityState={{ checked: on }}
      accessibilityLabel={title}
      className="min-h-[52px] flex-row items-center gap-3 rounded-xl px-1 py-1.5">
      <HUYStack className="flex-1">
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
 * First launch: one sheet to install the recommended extensions (ticked) and pick the built-in manga source, instead
 * of finding out a play needs one. Shown once, when none are installed; Later leaves Settings › Extensions for it.
 */
export const FirstRunSheet = () => {
  const { toast } = useToast();
  const registry = useExtensionStore((state) => state.registry);
  const noneInstalled = useExtensionStore((state) => Object.keys(state.installed).length === 0);
  const mangaSources = useProviders()[MediaType.MANGA];
  const setProvider = useProviderStore((state) => state.setProvider);
  const open = useFirstRunStore((state) => state.open);
  const [handled, setHandled] = useState(() => storage.getBoolean(HANDLED_KEY) ?? false);
  const [ticked, setTicked] = useState<Record<string, boolean> | null>(null);
  const [manga, setManga] = useState(DEFAULT_MANGA);
  const [installing, setInstalling] = useState(false);

  const extensions = registry.extensions.filter(isCompatibleEntry);
  // Opened while rendering once the list has arrived, so the first frame with it already shows the sheet
  if (!handled && !open && noneInstalled && extensions.length > 0) useFirstRunStore.setState({ open: true });

  const isTicked = (extension: ExtensionManifest) => ticked?.[extension.id] ?? isRecommended(extension);
  const toggle = (extension: ExtensionManifest) =>
    setTicked((state) => ({ ...state, [extension.id]: !isTicked(extension) }));
  const chosen = extensions.filter(isTicked);

  const close = () => {
    storage.set(HANDLED_KEY, true);
    setHandled(true);
    useFirstRunStore.setState({ open: false });
  };

  const install = async () => {
    setInstalling(true);
    const results: [ExtensionManifest, boolean][] = [];
    for (const extension of chosen) {
      results.push([extension, await useExtensionStore.getState().installExtension(extension.id)]);
    }
    const first = (category: ExtensionManifest['category']) =>
      results.find(([extension, done]) => done && extension.category === category)?.[0];
    const anime = first('anime');
    const movie = first('movies');
    if (anime) setProvider(MediaType.ANIME, anime.id);
    if (movie) setProvider(MediaType.MOVIE, movie.id);
    setProvider(MediaType.MANGA, manga);
    setInstalling(false);
    close();
    const failed = results.filter(([, done]) => !done).map(([extension]) => extension.name);
    toast.show(
      failed.length
        ? {
            variant: 'danger',
            label: `Couldn't install ${failed.join(', ')}`,
            description: 'Try again from Settings › Extensions.',
          }
        : { label: results.length === 1 ? 'Extension installed' : `${results.length} extensions installed` },
    );
  };

  if (handled && !open) return null;

  const group = (label: string, category: ExtensionManifest['category']) => {
    const all = extensions.filter((extension) => extension.category === category);
    const recommended = all.filter(isRecommended);
    const ofType = recommended.length ? recommended : all.slice(0, 2);
    if (!ofType.length) return null;
    return (
      <View>
        <SectionLabel>{label}</SectionLabel>
        {ofType.map((extension) => (
          <Pick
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

  const content = (
    <HUYStack className="gap-1 px-4 pb-4">
      <HUXStack className="h-11 items-center justify-between">
        <Text className="text-[17px] font-semibold text-foreground">Pick your extensions</Text>
        <Button testID="first-run-later" variant="ghost" size="sm" onPress={close}>
          <Button.Label className="text-accent">Later</Button.Label>
        </Button>
      </HUXStack>
      <Text className="text-sm leading-5 text-muted">
        uwumi plays episodes and films from extensions. These work best right now; change them any time in Settings ›
        Extensions.
      </Text>
      {group('Anime', 'anime')}
      <View>
        <SectionLabel>Manga</SectionLabel>
        {mangaSources
          .filter(({ value }) => value in MANGA_CHOICES)
          .map(({ name, value }) => (
            <Pick
              key={value}
              testID="first-run-manga"
              title={name}
              detail={MANGA_CHOICES[value]}
              on={manga === value}
              radio
              onPress={() => setManga(value)}
            />
          ))}
      </View>
      {group('Movies and TV', 'movies')}
      <Button
        testID="first-run-install"
        size="lg"
        className="mt-4"
        hasTVPreferredFocus={isTV}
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
    </HUYStack>
  );

  if (isTV) {
    return (
      <Dialog isOpen={open} onOpenChange={(isOpen) => !isOpen && close()}>
        <Dialog.Portal>
          <Dialog.Overlay className="bg-black/60" />
          <DialogContent
            testID="first-run-sheet"
            className="w-full max-w-[640px] self-center rounded-3xl bg-overlay py-4">
            <ScrollView style={{ maxHeight: 640 }}>{content}</ScrollView>
          </DialogContent>
        </Dialog.Portal>
      </Dialog>
    );
  }
  return (
    <BottomSheet
      open={open}
      onOpenChange={(isOpen) => !isOpen && close()}
      // Compose's sheet opens half-expanded, which would leave Install below the screen's edge
      snapPoints={Platform.OS === 'android' ? FULL_HEIGHT : undefined}
      testID="first-run-sheet">
      {content}
    </BottomSheet>
  );
};
