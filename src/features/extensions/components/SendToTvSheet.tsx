import React, { useState } from 'react';
import { Platform, Pressable, Text } from 'react-native';
import { BottomSheet } from '@/components/native/sheet/BottomSheet';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/heroui';
import { IoniconsIcon } from '@/components/ui/Icons';
import { ListEmptyState } from '@/components/ui/ListEmptyState';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { localTvAddress, repositoryTransferModule, sendToTv } from '@/modules/repository-transfer/repositoryTransfer';
import { savedRepositories, useExtensionStore } from '@/stores/useExtensionStore';
import { ExtensionPick } from './FirstRunSheet';

const UNREACHABLE = `Couldn't reach the TV. Check both are on the same Wi-Fi, or type the link on the TV.${
  Platform.OS === 'ios' ? ' On iPhone, uwumi also needs Local Network (Settings › uwumi).' : ''
}`;

// The site a repository is on: its whole address is too long for a row
const hostOf = (url: string) => url.replace(/^https?:\/\//, '').split('/')[0];

/** Sends, and words what went wrong; outside the component, as the React Compiler skips one with a try/catch */
const send = async (to: string, code: string, urls: string[]): Promise<string | null> => {
  const repositories = savedRepositories().filter(({ url }) => urls.includes(url));
  let status: number;
  try {
    status = await sendToTv(to, code, JSON.stringify({ v: 1, repositories }));
  } catch (failure) {
    console.warn('Sending to the TV failed:', failure);
    return UNREACHABLE;
  }
  if (status === 200) return null;
  if (status === 403) return "This code isn't the TV's any more. Scan the code on the TV again.";
  return `The TV didn't take them (${status}).`;
};

/**
 * A TV's QR code opened on the phone: the repositories added here, ticked, to send to it. The TV checks each and asks
 * before adding them.
 */
export const SendToTvSheet = ({ to, code, onClose }: { to: string; code: string; onClose: () => void }) => {
  const theme = useCurrentTheme();
  const { toast } = useToast();
  const repositories = useExtensionStore((state) => state.repositories);
  const [unticked, setUnticked] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chosen = repositories.filter(({ url }) => !unticked.includes(url)).map(({ url }) => url);
  const tv = localTvAddress(to);
  // Android sends through the native module; a binary from before it (running this as an OTA) can't
  const canSend = Platform.OS !== 'android' || !!repositoryTransferModule;

  const submit = async () => {
    setSending(true);
    setError(null);
    const failure = await send(to, code, chosen);
    setSending(false);
    if (failure) {
      setError(failure);
      return;
    }
    toast.show({ label: 'Sent. Add them on your TV' });
    onClose();
  };

  return (
    <BottomSheet open onOpenChange={(isOpen) => !isOpen && onClose()} testID="send-to-tv-sheet">
      <HUYStack className="gap-3 px-4 pb-4">
        <HUXStack className="h-9 items-center justify-between">
          <Text className="text-[17px] font-semibold text-foreground">Send to your TV</Text>
          <Pressable
            testID="send-to-tv-close"
            accessibilityLabel="Close"
            className="size-11 items-center justify-center"
            style={{ marginRight: -10 }}
            onPress={onClose}>
            <IoniconsIcon name="close" size={22} color={theme.muted} />
          </Pressable>
        </HUXStack>
        {!canSend ? (
          <ListEmptyState
            variant="card"
            icon="arrow-up-circle-outline"
            title="Update uwumi to send to a TV"
            description="This version of uwumi can't send to a TV. Update it, then scan the code on your TV again."
          />
        ) : !tv ? (
          // Only a TV on this network: a link pointing elsewhere would send the list of repositories to a stranger
          <ListEmptyState
            variant="card"
            icon="alert-circle-outline"
            title="Not a TV on your network"
            description="This link doesn't point to a device on this Wi-Fi, so nothing is sent. Scan the code on your TV again."
          />
        ) : repositories.length ? (
          <>
            <Text className="text-[13px] leading-[18px] text-muted">
              {`The repositories added on this phone, for the TV at ${tv.host}. It checks each one and asks before adding them.`}
            </Text>
            <HUYStack>
              {repositories.map(({ url, repo }) => (
                <ExtensionPick
                  key={url}
                  testID="send-to-tv-repository"
                  title={repo.name}
                  detail={hostOf(url)}
                  on={!unticked.includes(url)}
                  onPress={() =>
                    setUnticked((current) =>
                      current.includes(url) ? current.filter((other) => other !== url) : [...current, url],
                    )
                  }
                />
              ))}
            </HUYStack>
            {!!error && (
              <Text testID="send-to-tv-error" className="text-[13px] leading-[18px] text-danger">
                {error}
              </Text>
            )}
            <Button testID="send-to-tv-send" isDisabled={!chosen.length || sending} onPress={submit}>
              <Button.Label>
                {sending ? 'Sending…' : `Send ${chosen.length} ${chosen.length === 1 ? 'repository' : 'repositories'}`}
              </Button.Label>
            </Button>
          </>
        ) : (
          <ListEmptyState
            variant="card"
            icon="git-network-outline"
            title="Nothing to send yet"
            description="Add a repository on this phone first, then scan the TV's code again."
          />
        )}
      </HUYStack>
    </BottomSheet>
  );
};
