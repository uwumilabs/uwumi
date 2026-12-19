import React, { useState } from 'react';
import { Text, TextInput } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { BottomSheet } from '@/components/native/sheet/BottomSheet';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Button } from '@/components/ui/Button';
import { TabRow } from '@/components/ui/HorizontalTabs';
import { IoniconsIcon } from '@/components/ui/Icons';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { Accordion, cn } from '@/components/ui/heroui';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useNetworkStore, type CustomDns, type DnsProtocol } from '@/stores/useNetworkStore';
import { focusOnMount, isTV } from '@/utils/tv';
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
import { motionStyles } from '@/utils/motion';
import { DnsTestStatus } from './DnsTestStatus';
import { TALL_SHEET } from '@/components/native/sheet/sheetPlatform';

// Full height on phones, so the keyboard never covers the fields; Compose's sheet only skips its half-open state for a
// full-height snap point
const ADVANCED = 'advanced';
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
  const reducedMotion = useReducedMotion();
  // Advanced fades in only as a protocol change brings it back, not with the form
  const [advancedFades, setAdvancedFades] = useState(false);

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

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} snapPoints={TALL_SHEET} testID="custom-dns-sheet">
      <HUYStack className="gap-4 px-4 pb-6">
        <HUXStack className="h-9 items-center justify-between">
          <Text className="text-[17px] font-semibold text-foreground">Custom DNS server</Text>
          <TVFocusWrapper
            // TV: Close, the safe button, takes the focus as the form opens
            ref={focusOnMount}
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
            onChange={(key) => {
              if (plain) setAdvancedFades(true);
              edit({ protocol: key as DnsProtocol });
            }}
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
          <Animated.View style={advancedFades && !reducedMotion ? motionStyles.fadeIn : undefined}>
            {/* Room for the TV focus ring and a gap inside it, as the accordion clips its item; the text stays in line
                with the form */}
            <Accordion
              selectionMode="single"
              hideSeparator
              value={advanced ? ADVANCED : undefined}
              onValueChange={(value: string | undefined) => setAdvanced(value === ADVANCED)}
              className="-mx-3.5 -my-1.5">
              <Accordion.Item value={ADVANCED}>
                <Accordion.Trigger asChild>
                  <TVFocusWrapper
                    testID="custom-dns-advanced"
                    focusScale={1}
                    focusBorderRadius={12}
                    className="m-1.5 h-11 rounded-xl px-2 py-0">
                    <Text className="text-[15px] text-foreground">Advanced</Text>
                    <Accordion.Indicator />
                  </TVFocusWrapper>
                </Accordion.Trigger>
                <Accordion.Content className="gap-2 px-3.5 pb-1.5">
                  <Text className={cn('text-[13px]', ipError ? 'text-danger' : 'text-muted')}>
                    Bootstrap IP (optional)
                  </Text>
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
                </Accordion.Content>
              </Accordion.Item>
            </Accordion>
          </Animated.View>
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
    </BottomSheet>
  );
};
