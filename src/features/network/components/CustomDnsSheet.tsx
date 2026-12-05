import React, { useCallback, useState } from 'react';
import { Pressable, Text, TextInput } from 'react-native';
import { BottomSheet } from '@/components/native/sheet/BottomSheet';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Button } from '@/components/ui/Button';
import { TabRow } from '@/components/ui/HorizontalTabs';
import { IoniconsIcon } from '@/components/ui/Icons';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { cn, Dialog } from '@/components/ui/heroui';
import { DialogContent } from '@/components/ui/DialogContent';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useNetworkStore, type CustomDns, type DnsProtocol } from '@/stores/useNetworkStore';
import { isTV } from '@/utils/tv';
import {
  bootstrapIpError,
  customServerError,
  customServerName,
  isCustomServerValid,
  PROTOCOLS,
  protocolInfo,
  serverUrl,
} from '@/features/network/servers';
import { useDnsTest } from '@/features/network/hooks/useDnsTest';
import { DnsTestStatus } from './DnsTestStatus';

// Full height on phones, so the keyboard never covers the fields; Compose's sheet only skips its half-open state for a
// full-height snap point
const FULL_HEIGHT = ['100%'];
const EMPTY: CustomDns = { protocol: 'https', server: '', bootstrapIp: '' };

type Field = 'server' | 'bootstrap';

const Input = ({
  testID,
  value,
  onChangeText,
  placeholder,
  error,
  focused,
  onFocus,
  onBlur,
  keyboardType,
}: {
  testID: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  error: boolean;
  focused: boolean;
  onFocus: () => void;
  onBlur: () => void;
  keyboardType: 'url' | 'numbers-and-punctuation';
}) => {
  const theme = useCurrentTheme();
  return (
    <TextInput
      testID={testID}
      value={value}
      onChangeText={onChangeText}
      onFocus={onFocus}
      onBlur={onBlur}
      placeholder={placeholder}
      placeholderTextColor={theme.subtle}
      selectionColor={theme.accent}
      cursorColor={theme.accent}
      autoCapitalize="none"
      autoCorrect={false}
      keyboardType={keyboardType}
      className={cn(
        'h-12 rounded-xl border-2 bg-segment px-3.5 text-[15px] text-foreground',
        error ? 'border-danger' : focused ? 'border-accent' : 'border-segment',
      )}
    />
  );
};

const Hint = ({ error, children }: { error?: string; children: string }) =>
  error ? (
    <Text className="text-[13px] leading-[18px] text-danger">{error}</Text>
  ) : (
    <Text className="text-[13px] leading-[18px] text-subtle">{children}</Text>
  );

/** A DNS server of the user's own: its protocol and address, tested before it's saved */
export const CustomDnsSheet = ({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) => {
  const theme = useCurrentTheme();
  const saved = useNetworkStore((state) => state.custom);
  const update = useNetworkStore((state) => state.update);
  const [draft, setDraft] = useState<CustomDns>(saved ?? EMPTY);
  const [advanced, setAdvanced] = useState(!!saved?.bootstrapIp);
  const [focused, setFocused] = useState<Field | null>(null);

  // TV: Close, the safe button, takes the focus as the form opens (the dialog mounts it each time). Moved there, not
  // asked for by a view as it mounts, which would leave the ring on the row the focus came from
  const focusClose = useCallback((view: React.ComponentRef<typeof Pressable> | null) => {
    if (view) requestAnimationFrame(() => (view as unknown as { requestTVFocus?: () => void }).requestTVFocus?.());
  }, []);

  // Each opening starts from what's saved
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDraft(saved ?? EMPTY);
      setAdvanced(!!saved?.bootstrapIp);
    }
  }

  const protocol = protocolInfo(draft.protocol);
  const plain = draft.protocol === 'plain';
  const valid = isCustomServerValid(draft);
  const serverError = customServerError(draft);
  const ipError = plain ? undefined : bootstrapIpError(draft.bootstrapIp);
  const [test, runTest] = useDnsTest(serverUrl({ dns: 'custom', custom: draft }));
  const edit = (change: Partial<CustomDns>) => setDraft((current) => ({ ...current, ...change }));

  const save = () => {
    update({
      dns: 'custom',
      custom: { ...draft, server: draft.server.trim(), bootstrapIp: plain ? '' : draft.bootstrapIp.trim() },
    });
    onOpenChange(false);
  };

  const form = (
    <HUYStack className="gap-4 px-4 pb-6">
      <HUXStack className="h-9 items-center justify-between">
        <Text className="text-[17px] font-semibold text-foreground">Custom DNS server</Text>
        <TVFocusWrapper
          ref={isTV ? focusClose : undefined}
          testID="custom-dns-close"
          accessibilityLabel="Close"
          focusScale={1}
          focusBorderRadius={22}
          className="size-11 items-center justify-center rounded-full"
          style={{ marginRight: -10 }}
          onPress={() => onOpenChange(false)}>
          <IoniconsIcon name="close" size={22} color={theme.muted} />
        </TVFocusWrapper>
      </HUXStack>

      <HUYStack className="gap-2">
        <Text className="text-[13px] text-muted">Protocol</Text>
        <TabRow
          testID="custom-dns-protocol"
          look="pill"
          trackClassName="bg-segment"
          tabs={PROTOCOLS.map(({ key, label }) => ({ key, label }))}
          value={draft.protocol}
          onChange={(key) => edit({ protocol: key as DnsProtocol })}
        />
        <Text className="text-[13px] text-subtle">{protocol.name}</Text>
      </HUYStack>

      <HUYStack className="gap-2">
        <Text className={cn('text-[13px]', serverError ? 'text-danger' : 'text-muted')}>Server</Text>
        <Input
          testID="custom-dns-server"
          value={draft.server}
          onChangeText={(server) => edit({ server })}
          placeholder={protocol.placeholder}
          error={!!serverError}
          focused={focused === 'server'}
          onFocus={() => setFocused('server')}
          onBlur={() => setFocused(null)}
          keyboardType={plain ? 'numbers-and-punctuation' : 'url'}
        />
        <Hint error={serverError}>{protocol.hint}</Hint>
      </HUYStack>

      {!plain && (
        <HUYStack className="gap-2">
          <Pressable
            testID="custom-dns-advanced"
            accessibilityRole="button"
            accessibilityState={{ expanded: advanced }}
            onPress={() => setAdvanced((value) => !value)}
            className="h-11 flex-row items-center justify-between">
            <Text className="text-[15px] text-foreground">Advanced</Text>
            <IoniconsIcon name={advanced ? 'chevron-up' : 'chevron-down'} size={18} color={theme.muted} />
          </Pressable>
          {advanced && (
            <>
              <Text className={cn('text-[13px]', ipError ? 'text-danger' : 'text-muted')}>Bootstrap IP (optional)</Text>
              <Input
                testID="custom-dns-bootstrap"
                value={draft.bootstrapIp}
                onChangeText={(bootstrapIp) => edit({ bootstrapIp })}
                placeholder="1.2.3.4"
                error={!!ipError}
                focused={focused === 'bootstrap'}
                onFocus={() => setFocused('bootstrap')}
                onBlur={() => setFocused(null)}
                keyboardType="numbers-and-punctuation"
              />
              <Hint error={ipError}>So your network can't block the DNS server itself</Hint>
            </>
          )}
        </HUYStack>
      )}

      {valid && <DnsTestStatus test={test} name={customServerName(draft)} system={false} large={isTV} />}

      <HUXStack className="gap-3">
        <Button
          testID="custom-dns-test"
          variant="outline"
          className="flex-1"
          // Not disabled while checking: on TV a button that's disabled under the focus drops it outside the form
          isDisabled={!valid}
          onPress={() => test.state !== 'checking' && void runTest()}>
          <Button.Label>Test</Button.Label>
        </Button>
        <Button testID="custom-dns-save" className="flex-1" isDisabled={!valid} onPress={save}>
          <Button.Label>Save</Button.Label>
        </Button>
      </HUXStack>
    </HUYStack>
  );

  // TV: the app's own dialog, as the form's fields and buttons then share the screen's window with the rows behind, and
  // the focus leaves and comes back to them as usual (a native sheet is a window of its own, which kept the row's ring)
  return isTV ? (
    <Dialog isOpen={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="bg-black/50" />
        <DialogContent
          className="w-full max-w-[640px] self-center rounded-3xl bg-background pt-4"
          testID="custom-dns-sheet">
          {form}
        </DialogContent>
      </Dialog.Portal>
    </Dialog>
  ) : (
    <BottomSheet open={open} onOpenChange={onOpenChange} snapPoints={FULL_HEIGHT} testID="custom-dns-sheet">
      {form}
    </BottomSheet>
  );
};
