import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { List as NativeList } from '@/components/native/list/List';
import { BottomSheet } from '@/components/native/sheet/BottomSheet';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/heroui';
import { IoniconsIcon } from '@/components/ui/Icons';
import { ListEmptyState } from '@/components/ui/ListEmptyState';
import { ThemedRefreshControl } from '@/components/ui/ThemedRefreshControl';
import { HUXStack, HUYStack, ThemedView } from '@/components/ui/ui-primitives';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { checkExtensionUpdates } from '@/features/extensions/autoUpdate';
import { checkRepository, untrustedBadge, UNTRUSTED } from '@/features/extensions/extensions';
import { countOf, withoutScheme } from '@/utils/format';
import {
  isOfficialRepository,
  listedExtensionCount,
  useExtensionStore,
  type Repository,
  type RepositoryPreview,
} from '@/stores/useExtensionStore';
import { useRepositoriesParams } from '@/utils/routes';
import { DASH_HOST, EXTERNAL_LINKS } from '@/constants/config';
import { openBrowser } from '@/lib/share';
import { focusOnMount, isTV } from '@/utils/tv';
import { motionStyles } from '@/utils/motion';
import { TALL_SHEET } from '@/components/native/sheet/sheetPlatform';
import { canReceiveFromPhone } from '@/modules/repository-transfer/repositoryTransfer';
import { ReceiveFromPhone, type Received } from './ReceiveFromPhone';
import { SendToTvSheet } from './SendToTvSheet';

/** A key as people compare it: its first 16 hex digits in fours ("b9ad 0544 0131 46b7") */
const fingerprint = (key: string) => key.slice(0, 16).match(/.{4}/g)?.join(' ') ?? key;

const TRUST_NOTE = 'Extensions run code from their repository. Add only repositories you trust.';

/** The website's guide to finding and adding a repository. A TV may have no browser, so it shows the address */
export const RepositoryGuideLink = () =>
  isTV ? (
    <Text className="text-center text-[13px] text-muted">{`How to add one: ${DASH_HOST}/help/repositories`}</Text>
  ) : (
    <Button testID="repository-guide" variant="ghost" onPress={() => void openBrowser(EXTERNAL_LINKS.REPOSITORY_GUIDE)}>
      <Button.Label>How to add one</Button.Label>
    </Button>
  );

/** A checked repository before it's added: who publishes it, where from and the key that signs it */
const RepositoryPreviewCard = ({ preview }: { preview: RepositoryPreview }) => (
  <View className="gap-1 rounded-2xl bg-surface p-4">
    <Text className="text-[17px] font-semibold text-foreground">{preview.repo.name}</Text>
    <Text
      testID="repository-preview-trust"
      className={`text-[13px] font-semibold ${isOfficialRepository(preview) ? 'text-success' : 'text-danger'}`}>
      {isOfficialRepository(preview) ? "uwumi's own repository" : `${UNTRUSTED}: not from uwumi`}
    </Text>
    <Text className="text-[13px] text-muted">
      {[`by ${preview.repo.author.name}`, countOf(preview.registry.extensions.length, 'extension')].join(' · ')}
    </Text>
    {/* The address it came from: its name and website are whatever its publisher wrote */}
    <Text className="pt-2 text-xs text-subtle">Address</Text>
    <Text className="text-[13px] text-foreground" numberOfLines={2}>
      {withoutScheme(preview.url)}
    </Text>
    <Text className="pt-2 text-xs text-subtle">Signing key</Text>
    <Text className="text-[15px] font-semibold text-foreground" style={{ fontVariant: ['tabular-nums'] }}>
      {fingerprint(preview.signedBy)}
    </Text>
  </View>
);

/** Checked repositories before they're added (a typed link, or what a phone sent), the ones that failed, and the trust note */
export const RepositoryPreviews = ({ previews, failed = [] }: { previews: RepositoryPreview[]; failed?: string[] }) => (
  <>
    {previews.map((preview) => (
      <RepositoryPreviewCard key={preview.url} preview={preview} />
    ))}
    {failed.map((line) => (
      <Text key={line} testID="repository-preview-failed" className="text-[13px] leading-[18px] text-danger">
        {line}
      </Text>
    ))}
    <Text className="text-[13px] leading-[18px] text-muted">{TRUST_NOTE}</Text>
  </>
);

/**
 * Adding a repository, from a typed link (checked here) or what a phone sent: the link, the check, the repositories to
 * add and the lines for the ones that couldn't be checked.
 */
export const useAddRepository = ({ initialUrl = '' }: { initialUrl?: string } = {}) => {
  const [url, setLink] = useState(initialUrl);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previews, setPreviews] = useState<RepositoryPreview[]>([]);
  const [failed, setFailed] = useState<string[]>([]);
  const [fromPhone, setFromPhone] = useState(false);

  const setUrl = (text: string) => {
    setLink(text);
    setError(null);
  };
  const check = async () => {
    if (!url.trim() || checking) return;
    setChecking(true);
    setError(null);
    const result = await checkRepository(url);
    setChecking(false);
    if ('error' in result) {
      setError(result.error);
      return;
    }
    setPreviews([result.preview]);
    setFailed([]);
    setFromPhone(false);
  };
  const receive = (received: Received) => {
    setPreviews(received.previews);
    setFailed(received.failed);
    setFromPhone(true);
  };
  const reset = () => {
    setPreviews([]);
    setFailed([]);
    setError(null);
  };
  const add = () => {
    for (const preview of previews) useExtensionStore.getState().addRepository(preview);
    setPreviews([]);
    setFailed([]);
    setLink('');
    return previews;
  };
  return { url, setUrl, checking, error, previews, failed, fromPhone, check, receive, reset, add };
};

export type RepositoryAdding = ReturnType<typeof useAddRepository>;

/**
 * Asks for a repository's address, fetches it, and shows who publishes it and the key that signs it before trusting
 * it. The key is pinned from then on: a later version signed with another key isn't taken.
 */
const AddRepositorySheet = ({
  open,
  onOpenChange,
  initialUrl,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialUrl: string;
}) => {
  const theme = useCurrentTheme();
  const { toast } = useToast();
  const adding = useAddRepository({ initialUrl });
  const { previews, failed, error, checking } = adding;
  const reducedMotion = useReducedMotion();
  const fade = reducedMotion ? undefined : motionStyles.fadeIn;
  // The form fades in coming back from a preview, not as the sheet opens
  const [formFades, setFormFades] = useState(false);
  if (previews.length && !formFades) setFormFades(true);

  const close = () => {
    onOpenChange(false);
    adding.reset();
  };
  const add = () => {
    const added = adding.add();
    toast.show({
      label:
        added.length === 1
          ? `Added ${added[0].repo.name}`
          : `Added ${countOf(added.length, 'repository', 'repositories')}`,
    });
    close();
  };

  return (
    // Full height, the address field at the top above the keyboard
    <BottomSheet
      open={open}
      onOpenChange={(isOpen) => (isOpen ? onOpenChange(true) : close())}
      snapPoints={TALL_SHEET}
      scrollable={false}
      testID="repository-add-sheet">
      <HUYStack className="gap-3 px-4 pb-4">
        <HUXStack className="h-9 items-center justify-between">
          <Text className="text-[17px] font-semibold text-foreground">Add a repository</Text>
          <Pressable
            testID="repository-add-close"
            accessibilityLabel="Close"
            className="size-11 items-center justify-center"
            style={{ marginRight: -10 }}
            onPress={close}>
            <IoniconsIcon name="close" size={22} color={theme.muted} />
          </Pressable>
        </HUXStack>

        {previews.length ? (
          <Animated.View key="preview" testID="repository-preview" className="gap-3" style={fade}>
            <RepositoryPreviews previews={previews} failed={failed} />
            <HUXStack className="justify-end gap-3">
              <Button testID="repository-add-back" variant="ghost" onPress={adding.reset}>
                <Button.Label>Back</Button.Label>
              </Button>
              <Button testID="repository-add-confirm" ref={isTV ? focusOnMount : undefined} onPress={add}>
                <Button.Label>Add</Button.Label>
              </Button>
            </HUXStack>
          </Animated.View>
        ) : (
          <Animated.View key="form" className="gap-2" style={formFades ? fade : undefined}>
            {isTV && <ReceiveFromPhone size={150} beside onReceived={adding.receive} />}
            <Text className={`text-xs text-subtle ${isTV ? 'pt-3' : ''}`}>
              {isTV && canReceiveFromPhone ? 'Or type its address' : 'Repository address'}
            </Text>
            <TextInput
              testID="repository-add-input"
              ref={isTV ? focusOnMount : undefined}
              value={adding.url}
              onChangeText={adding.setUrl}
              onSubmitEditing={adding.check}
              autoFocus={!isTV}
              returnKeyType="go"
              keyboardType="url"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="https://example.com/index.json"
              placeholderTextColor={theme.subtle}
              selectionColor={theme.accent}
              cursorColor={theme.accent}
              className="h-[52px] rounded-xl border-2 border-accent bg-segment px-3.5 text-[15px] text-foreground"
            />
            <Text testID="repository-add-error" className="min-h-[36px] text-[13px] leading-[18px] text-danger">
              {error ?? ''}
            </Text>
            <Button testID="repository-add-check" isDisabled={!adding.url.trim() || checking} onPress={adding.check}>
              {checking ? <ActivityIndicator color={theme.accentForeground} /> : <Button.Label>Continue</Button.Label>}
            </Button>
            <RepositoryGuideLink />
          </Animated.View>
        )}
      </HUYStack>
    </BottomSheet>
  );
};

/**
 * Settings › Extensions › Repositories: where extensions come from. Each repository is a signed list of extensions
 * the user added by address; uwumi ships with none in its Play build.
 */
export const RepositoriesScreen = () => {
  const { add, url, to, code } = useRepositoriesParams();
  const router = useRouter();
  // A TV's link opens the send sheet; closing it drops the link, so scanning the same code again opens it again
  const sendTo = typeof to === 'string' && typeof code === 'string' ? `${to}/${code}` : null;
  const repositories = useExtensionStore((state) => state.repositories);
  const registry = useExtensionStore((state) => state.registry);
  const isLoading = useExtensionStore((state) => state.isLoading);
  const [adding, setAdding] = useState(!!add);
  const [removing, setRemoving] = useState<Repository | null>(null);
  const empty = repositories.length === 0;
  // The list fades in only in place of the empty state, not as the screen opens on it
  const [listFades, setListFades] = useState(empty);
  if (empty && !listFades) setListFades(true);
  const reducedMotion = useReducedMotion();
  const removingCount = removing ? listedExtensionCount(removing, registry) : 0;

  const addButton = (
    <Button testID="repositories-add" variant="outline" ref={focusOnMount} onPress={() => setAdding(true)}>
      <Button.Label>Add a repository</Button.Label>
    </Button>
  );

  return (
    <ThemedView testID="repositories-screen">
      {empty ? (
        <ListEmptyState
          testID="repositories-empty"
          icon="git-network-outline"
          title="No repositories"
          description="Extensions come from repositories you add. Add one with the address its publisher gives you.">
          {addButton}
          <RepositoryGuideLink />
        </ListEmptyState>
      ) : (
        <Animated.ScrollView
          testID="repositories-list"
          style={listFades && !reducedMotion ? motionStyles.fadeIn : undefined}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={{ paddingBottom: 32 }}
          refreshControl={
            isTV ? undefined : (
              <ThemedRefreshControl refreshing={isLoading} onRefresh={() => checkExtensionUpdates({ force: true })} />
            )
          }>
          <View className="px-4 pt-3">
            <NativeList>
              {repositories.map((repository) => (
                <NativeList.Item
                  key={repository.url}
                  testID="repository-row"
                  title={repository.repo.name}
                  badge={untrustedBadge(repository)}
                  description={
                    repository.error ??
                    [
                      `by ${repository.repo.author.name}`,
                      countOf(listedExtensionCount(repository, registry), 'extension'),
                      `key ${fingerprint(repository.keys[0] ?? '')}`,
                    ].join(' · ')
                  }
                  action={{
                    icon: 'trash-outline',
                    label: `Remove ${repository.repo.name}`,
                    onPress: () => setRemoving(repository),
                  }}
                />
              ))}
            </NativeList>
          </View>
          <View className="items-start px-4 pt-4">{addButton}</View>
          <Text className="px-8 pt-3 text-[13px] text-subtle">{TRUST_NOTE}</Text>
        </Animated.ScrollView>
      )}

      <AddRepositorySheet open={adding} onOpenChange={setAdding} initialUrl={typeof url === 'string' ? url : ''} />
      {!!sendTo && (
        <SendToTvSheet
          key={sendTo}
          to={String(to)}
          code={String(code)}
          onClose={() => router.setParams({ to: undefined, code: undefined })}
        />
      )}
      <ConfirmDialog
        testID="repository-remove-dialog"
        open={!!removing}
        onOpenChange={(isOpen) => !isOpen && setRemoving(null)}
        title={`Remove ${removing?.repo.name ?? ''}?`}
        description={`Its ${countOf(removingCount, 'extension')} are uninstalled. Your history and downloads stay.`}
        confirmText="Remove"
        onConfirm={() => {
          if (removing) useExtensionStore.getState().removeRepository(removing.url);
          setRemoving(null);
        }}
      />
    </ThemedView>
  );
};
