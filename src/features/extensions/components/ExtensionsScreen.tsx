import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { isCompatibleEntry, type ExtensionManifest } from 'react-native-consumet/core';
import { List as NativeList } from '@/components/native/list/List';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/heroui';
import { TabRow } from '@/components/ui/HorizontalTabs';
import { ListEmptyState } from '@/components/ui/ListEmptyState';
import { ThemedView } from '@/components/ui/ui-primitives';
import { MediaType } from '@/constants/types';
import { mediaTypeOf, offerLine, versionLine } from '@/features/extensions/extensions';
import { isOfficialRepository, repositoryOf, updateAvailable, useExtensionStore } from '@/stores/useExtensionStore';
import { useActiveProvider, useProviderStore } from '@/stores/useProviderStore';
import { addRepositoryHref, SETTINGS_SCREENS } from '@/utils/routes';
import { focusOnMount, isTV } from '@/utils/tv';
import { ExtensionDetailSheet } from './ExtensionDetailSheet';
import { RepositoryGuideLink } from './RepositoriesScreen';
import { ThemedRefreshControl } from '@/components/ui/ThemedRefreshControl';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { checkExtensionUpdates } from '@/features/extensions/autoUpdate';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { motionStyles } from '@/utils/motion';

type ExtensionTab = 'anime' | 'manga' | 'movies';

const SHEET_CLOSE_MS = 350;

const TABS: { key: ExtensionTab; label: string }[] = [
  { key: 'anime', label: 'Anime' },
  { key: 'manga', label: 'Manga' },
  { key: 'movies', label: 'Movies' },
];

const SectionLabel = ({ children }: { children: string }) => (
  <Text className="px-8 pb-2 pt-6 text-[13px] font-semibold uppercase tracking-wide text-subtle">{children}</Text>
);

/**
 * Settings › Extensions: per type, the installed extensions (each opens its details; Update is the row's action) and
 * the ones to install. Uninstall lives in an extension's details, behind a confirm.
 */
export const ExtensionsScreen = () => {
  const { toast } = useToast();
  const theme = useCurrentTheme();
  const autoUpdate = usePreferencesStore((state) => state.autoUpdateExtensions);
  const setAutoUpdate = usePreferencesStore((state) => state.setAutoUpdateExtensions);
  const router = useRouter();
  const registry = useExtensionStore((state) => state.registry);
  const repositoryCount = useExtensionStore((state) => state.repositories.length);
  const installed = useExtensionStore((state) => state.installed);
  const isLoading = useExtensionStore((state) => state.isLoading);
  const error = useExtensionStore((state) => state.error);
  const animeDefault = useActiveProvider(MediaType.ANIME);
  const movieDefault = useActiveProvider(MediaType.MOVIE);
  const mangaDefault = useActiveProvider(MediaType.MANGA);
  const setProvider = useProviderStore((state) => state.setProvider);
  const [tab, setTab] = useState<ExtensionTab>('anime');
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [detail, setDetail] = useState<{ extension: ExtensionManifest; open: boolean } | null>(null);
  const [uninstalling, setUninstalling] = useState<ExtensionManifest | null>(null);

  const install = async (extension: ExtensionManifest, verb: 'install' | 'update') => {
    setBusy((state) => ({ ...state, [extension.id]: true }));
    const done = await useExtensionStore.getState().installExtension(extension.id);
    setBusy((state) => ({ ...state, [extension.id]: false }));
    toast.show(
      done
        ? { label: `${extension.name} ${verb === 'install' ? 'installed' : 'updated'}` }
        : { variant: 'danger', label: `Couldn't ${verb} ${extension.name}`, description: 'Check your connection.' },
    );
  };
  const defaults = {
    [MediaType.ANIME]: animeDefault,
    [MediaType.MOVIE]: movieDefault,
    [MediaType.MANGA]: mangaDefault,
  };
  const isDefault = (extension: ExtensionManifest) => extension.id === defaults[mediaTypeOf(extension)];
  // Read as the list renders, so a refresh that changes a repository's key changes the label
  const untrusted = (extension: ExtensionManifest) =>
    isOfficialRepository(repositoryOf(extension.id)) ? undefined : 'Untrusted';

  const ofTab = registry.extensions.filter((extension) => extension.category === tab);
  const installedHere = ofTab.filter(({ id }) => installed[id]);
  const available = ofTab.filter(({ id }) => !installed[id]);
  const open = detail?.extension;

  const view =
    repositoryCount === 0 ? 'no-repositories' : registry.extensions.length ? 'list' : isLoading ? 'loading' : 'empty';
  // Only a state that takes another's place fades in, not the one the screen opens on; the empty states fade themselves
  const [openedOn] = useState(view);
  const [changed, setChanged] = useState(false);
  if (view !== openedOn && !changed) setChanged(true);
  const reducedMotion = useReducedMotion();
  const fade = changed && !reducedMotion ? motionStyles.fadeIn : undefined;

  if (view === 'no-repositories') {
    return (
      <ThemedView testID="extensions-screen">
        <ListEmptyState
          testID="extensions-no-repositories"
          icon="git-network-outline"
          title="No extensions yet"
          description="Extensions come from repositories. Add one with the address its publisher gives you.">
          <Button
            testID="extensions-add-repository"
            ref={focusOnMount}
            onPress={() => router.push(addRepositoryHref())}>
            <Button.Label>Add a repository</Button.Label>
          </Button>
          <RepositoryGuideLink />
        </ListEmptyState>
      </ThemedView>
    );
  }

  if (view !== 'list') {
    return (
      <ThemedView testID="extensions-screen">
        {view === 'loading' ? (
          <Animated.View className="flex-1 items-center justify-center" style={fade}>
            <ActivityIndicator testID="extensions-loading" size="large" color={theme.muted} />
          </Animated.View>
        ) : (
          <ListEmptyState
            testID="extensions-empty"
            icon="extension-puzzle-outline"
            title="No extensions to show"
            description="Your repositories' extensions couldn't be loaded. Check your connection and try again.">
            <Button
              testID="extensions-refresh"
              hasTVPreferredFocus
              onPress={() => checkExtensionUpdates({ force: true })}>
              <Button.Label>Try again</Button.Label>
            </Button>
          </ListEmptyState>
        )}
      </ThemedView>
    );
  }

  return (
    <ThemedView testID="extensions-screen">
      <Animated.ScrollView
        testID="extensions-list"
        style={fade}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={
          isTV ? undefined : (
            <ThemedRefreshControl refreshing={isLoading} onRefresh={() => checkExtensionUpdates({ force: true })} />
          )
        }>
        <View className="px-4 pt-3">
          <NativeList>
            <NativeList.Item
              testID="extensions-repositories"
              title="Repositories"
              description={`${repositoryCount} ${repositoryCount === 1 ? 'repository' : 'repositories'}`}
              onPress={() => router.push(SETTINGS_SCREENS.repositories.href)}
            />
          </NativeList>
        </View>
        <View className="px-4 pt-3">
          <TabRow
            testID="extensions-type"
            look="pill"
            tabs={TABS}
            value={tab}
            onChange={(key) => setTab(key as ExtensionTab)}
          />
        </View>
        {/* A failed refresh keeps the last list, which still works */}
        {!!error && (
          <Text testID="extensions-error" className="px-8 pt-3 text-[13px] text-subtle">
            Couldn&apos;t check every repository for new versions. Pull to try again, or see Repositories.
          </Text>
        )}

        {installedHere.length > 0 && (
          <>
            <SectionLabel>Installed</SectionLabel>
            <View className="px-4">
              <NativeList>
                {installedHere.map((extension) => {
                  const update = updateAvailable(extension, installed);
                  return (
                    <NativeList.Item
                      key={extension.id}
                      testID="extension-row"
                      title={extension.name}
                      badge={untrusted(extension)}
                      description={
                        update
                          ? `Update ready · ${extension.version}`
                          : [versionLine(extension), isDefault(extension) ? 'default' : undefined]
                              .filter(Boolean)
                              .join(' · ')
                      }
                      trailingLoading={busy[extension.id]}
                      onPress={() => setDetail({ extension, open: true })}
                      action={
                        update && !busy[extension.id]
                          ? {
                              icon: 'arrow-up-circle-outline',
                              label: `Update ${extension.name}`,
                              onPress: () => install(extension, 'update'),
                            }
                          : undefined
                      }
                    />
                  );
                })}
              </NativeList>
            </View>
          </>
        )}
        {available.length > 0 && (
          <>
            <SectionLabel>Available</SectionLabel>
            <View className="px-4">
              <NativeList>
                {available.map((extension) => {
                  const compatible = isCompatibleEntry(extension);
                  return (
                    <NativeList.Item
                      key={extension.id}
                      testID="extension-row"
                      title={extension.name}
                      badge={untrusted(extension)}
                      description={
                        compatible ? (offerLine(extension) ?? extension.description) : 'Needs a newer version of uwumi'
                      }
                      disabled={!compatible}
                      trailingLoading={busy[extension.id]}
                      onPress={() => setDetail({ extension, open: true })}
                      action={
                        compatible && !busy[extension.id]
                          ? {
                              icon: 'cloud-download-outline',
                              label: `Install ${extension.name}`,
                              onPress: () => install(extension, 'install'),
                            }
                          : undefined
                      }
                    />
                  );
                })}
              </NativeList>
            </View>
          </>
        )}
        <SectionLabel>Updates</SectionLabel>
        <View className="px-4">
          <NativeList>
            <NativeList.Item
              testID="extensions-auto-update"
              title="Update automatically"
              description="Install new versions as they come out"
              toggle={{ value: autoUpdate, onValueChange: setAutoUpdate }}
            />
          </NativeList>
        </View>
      </Animated.ScrollView>

      <ExtensionDetailSheet
        extension={open ?? null}
        repository={open ? repositoryOf(open.id)?.repo.name : undefined}
        untrusted={!!open && !!untrusted(open)}
        open={!!detail?.open}
        onOpenChange={(isOpen) => detail && setDetail({ ...detail, open: isOpen })}
        installed={!!open && !!installed[open.id]}
        isDefault={!!open && isDefault(open)}
        hasUpdate={!!open && updateAvailable(open, installed)}
        busy={!!open && !!busy[open.id]}
        onInstall={() => open && install(open, 'install')}
        onUpdate={() => open && install(open, 'update')}
        onMakeDefault={() => open && setProvider(mediaTypeOf(open), open.id)}
        onUninstall={() => {
          if (!open) return;
          setDetail({ extension: open, open: false });
          // Once the native sheet has gone: a dialog opened while it closes is lost with it
          setTimeout(() => setUninstalling(open), SHEET_CLOSE_MS);
        }}
      />
      <ConfirmDialog
        testID="extension-uninstall-dialog"
        open={!!uninstalling}
        onOpenChange={(isOpen) => !isOpen && setUninstalling(null)}
        title={`Uninstall ${uninstalling?.name ?? ''}?`}
        description="Shows that use it stop loading episodes until you install it again. Your history and downloads stay."
        confirmText="Uninstall"
        onConfirm={() => {
          if (uninstalling) useExtensionStore.getState().uninstallExtension(uninstalling.id);
          setUninstalling(null);
        }}
      />
    </ThemedView>
  );
};
