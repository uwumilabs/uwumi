import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, Text } from 'react-native';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { ChoiceDialog, choiceLabel } from '@/components/ui/ChoiceDialog';
import { HUXStack, HUYStack, SectionTitle } from '@/components/ui/ui-primitives';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useNetworkStore, type DnsScope, type DnsServer } from '@/stores/useNetworkStore';
import {
  NETWORK_NOTE,
  SCOPE_OPTIONS,
  serverAddress,
  serverOptions,
  serverSummary,
  serverUrl,
} from '@/features/network/servers';
import { useDnsTest } from '@/features/network/hooks/useDnsTest';
import { CustomDnsSheet } from './CustomDnsSheet';
import { DnsTestStatus } from './DnsTestStatus';

const Row = ({
  testID,
  title,
  description,
  onPress,
  trailing,
  children,
}: {
  testID: string;
  title: string;
  description: string;
  onPress: () => void;
  trailing?: React.ReactNode;
  children?: React.ReactNode;
}) => (
  <TVFocusWrapper
    testID={testID}
    focusScale={1}
    focusBorderRadius={14}
    accessibilityLabel={`${title}, ${description}`}
    onPress={onPress}
    className="flex-row items-center gap-4 rounded-[14px] px-4 py-3">
    <HUYStack className="flex-1 gap-1">
      <Text className="text-[17px] font-semibold text-foreground">{title}</Text>
      <Text className="text-[13px] text-muted">{description}</Text>
      {children}
    </HUYStack>
    {trailing}
  </TVFocusWrapper>
);

/**
 * TV: Network in Settings' right pane, as rows the D-pad rings (Compose rows show focus only faintly). Each choice opens
 * the app's dialog; Custom… opens the form. It doesn't take the focus as it mounts: the pane shows it as a row is focused.
 */
export const NetworkTV = () => {
  const theme = useCurrentTheme();
  const dns = useNetworkStore((state) => state.dns);
  const scope = useNetworkStore((state) => state.scope);
  const custom = useNetworkStore((state) => state.custom);
  const update = useNetworkStore((state) => state.update);
  const [dialog, setDialog] = useState<'server' | 'scope' | null>(null);
  const [customOpen, setCustomOpen] = useState(false);
  const settings = { dns, custom };
  const [test, runTest] = useDnsTest(serverUrl(settings));
  const options = serverOptions(custom);

  return (
    <>
      <ScrollView className="-mx-1.5" contentContainerClassName="gap-1 p-1.5 pb-10">
        <SectionTitle>Encrypted DNS</SectionTitle>
        <Row
          testID="network-row-dns"
          title="DNS server"
          description={serverSummary(settings)}
          onPress={() => setDialog('server')}
        />
        {dns !== 'system' && (
          <Row
            testID="network-row-scope"
            title="Use for"
            description={choiceLabel(SCOPE_OPTIONS, scope) ?? ''}
            onPress={() => setDialog('scope')}
          />
        )}
        <Row
          testID="network-row-test"
          title="Test"
          description="Look up movie and show info with this server"
          onPress={() => void runTest()}
          trailing={test.state === 'checking' ? <ActivityIndicator color={theme.accent} /> : undefined}>
          {test.state !== 'checking' && (
            <HUXStack className="pt-1">
              <DnsTestStatus test={test} name={serverAddress(settings)} system={dns === 'system'} />
            </HUXStack>
          )}
        </Row>
        <Text className="px-4 pt-3 text-[13px] leading-[19px] text-subtle">{NETWORK_NOTE}</Text>
      </ScrollView>

      <ChoiceDialog<DnsServer>
        open={dialog === 'server'}
        onOpenChange={(open) => !open && setDialog(null)}
        title="DNS server"
        options={options}
        value={dns}
        onChange={(value) => (value === 'custom' ? setCustomOpen(true) : update({ dns: value }))}
      />
      <ChoiceDialog<DnsScope>
        open={dialog === 'scope'}
        onOpenChange={(open) => !open && setDialog(null)}
        title="Use for"
        options={SCOPE_OPTIONS}
        value={scope}
        onChange={(value) => update({ scope: value })}
      />
      <CustomDnsSheet open={customOpen} onOpenChange={setCustomOpen} />
    </>
  );
};
