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
import { TOR_NOTE, TOR_SCOPE_OPTIONS, torCheckText, torStatusText } from '@/features/network/tor';
import { checkTor, restartTor, useTorStore } from '@/features/network/stores/useTorStore';
import { dnsAvailable } from '@/lib/dns';
import { torAvailable } from '@/modules/tor/tor';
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
 * TV: Network (Tor and encrypted DNS) in Settings' right pane, as rows the D-pad rings (Compose rows show focus only
 * faintly). Each choice opens the app's dialog; Custom… opens the form. It doesn't take the focus as it mounts: the
 * pane shows it as a row is focused.
 */
export const NetworkTV = () => {
  const theme = useCurrentTheme();
  const dns = useNetworkStore((state) => state.dns);
  const scope = useNetworkStore((state) => state.scope);
  const custom = useNetworkStore((state) => state.custom);
  const tor = useNetworkStore((state) => state.tor);
  const torScope = useNetworkStore((state) => state.torScope);
  const update = useNetworkStore((state) => state.update);
  const torStatus = useTorStore((state) => state.status);
  const torCheck = useTorStore((state) => state.check);
  const [dialog, setDialog] = useState<'server' | 'scope' | 'torScope' | null>(null);
  const [customOpen, setCustomOpen] = useState(false);
  const settings = { dns, custom };
  const [test, runTest] = useDnsTest(serverUrl(settings));
  const options = serverOptions(custom);

  return (
    <>
      <ScrollView className="-mx-1.5" contentContainerClassName="gap-1 p-1.5 pb-10">
        {torAvailable && (
          <>
            <SectionTitle>Tor</SectionTitle>
            <Row
              testID="network-row-tor"
              title="Use Tor"
              description={torStatusText(torStatus)}
              onPress={() => update({ tor: !tor })}
              trailing={<Text className="font-semibold text-[15px] text-foreground">{tor ? 'On' : 'Off'}</Text>}
            />
            {tor && torStatus.state === 'error' && (
              <Row
                testID="network-row-tor-retry"
                title="Try again"
                description="Start Tor again"
                onPress={restartTor}
              />
            )}
            {tor && (
              <Row
                testID="network-row-tor-scope"
                title="Use for"
                description={choiceLabel(TOR_SCOPE_OPTIONS, torScope) ?? ''}
                onPress={() => setDialog('torScope')}
              />
            )}
            {tor && (
              <Row
                testID="network-row-tor-check"
                title="Check"
                description={torCheckText(torCheck)}
                onPress={() => void checkTor()}
                trailing={torCheck.state === 'checking' ? <ActivityIndicator color={theme.accent} /> : undefined}
              />
            )}
            <Text className="px-4 pb-2 pt-3 text-[13px] leading-[19px] text-subtle">{TOR_NOTE}</Text>
          </>
        )}
        {dnsAvailable && (
          <>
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
          </>
        )}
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
      <ChoiceDialog<DnsScope>
        open={dialog === 'torScope'}
        onOpenChange={(open) => !open && setDialog(null)}
        title="Use Tor for"
        options={TOR_SCOPE_OPTIONS}
        value={torScope}
        onChange={(value) => update({ torScope: value })}
      />
      <CustomDnsSheet open={customOpen} onOpenChange={setCustomOpen} />
    </>
  );
};
