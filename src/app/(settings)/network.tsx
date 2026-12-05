import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { ChoiceRow, ChoiceRowHost } from '@/components/ui/ChoiceRow';
import { List as NativeList } from '@/components/native/list/List';
import { SectionTitle, ThemedView } from '@/components/ui/ui-primitives';
import { useNetworkStore, type DnsServer } from '@/stores/useNetworkStore';
import { isTV } from '@/utils/tv';
import {
  NETWORK_NOTE,
  SCOPE_OPTIONS,
  serverAddress,
  serverOptions,
  serverSummary,
  serverUrl,
} from '@/features/network/servers';
import { useDnsTest } from '@/features/network/hooks/useDnsTest';
import { CustomDnsSheet } from '@/features/network/components/CustomDnsSheet';
import { DnsTestStatus } from '@/features/network/components/DnsTestStatus';
import { NetworkTV } from '@/features/network/components/NetworkTV';

/** Encrypted DNS: a server to look addresses up through, for networks that block movie and show info */
const Network = () => {
  const dns = useNetworkStore((state) => state.dns);
  const scope = useNetworkStore((state) => state.scope);
  const custom = useNetworkStore((state) => state.custom);
  const update = useNetworkStore((state) => state.update);
  const [customOpen, setCustomOpen] = useState(false);
  const settings = { dns, custom };
  const [test, runTest] = useDnsTest(serverUrl(settings));

  if (isTV) return <NetworkTV />;

  const pickServer = (value: DnsServer) => (value === 'custom' ? setCustomOpen(true) : update({ dns: value }));

  return (
    <ThemedView testID="network-screen">
      <ChoiceRowHost>
        <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
          <SectionTitle>Encrypted DNS</SectionTitle>
          <NativeList variant="flat">
            <ChoiceRow<DnsServer>
              testID="network-row-dns"
              title="DNS server"
              options={serverOptions(custom)}
              value={dns}
              onChange={pickServer}
              description={serverSummary(settings)}
            />
            {dns !== 'system' && (
              <ChoiceRow
                testID="network-row-scope"
                title="Use for"
                options={SCOPE_OPTIONS}
                value={scope}
                onChange={(value) => update({ scope: value })}
              />
            )}
            <NativeList.Item
              testID="network-row-test"
              title="Test"
              description="Look up movie and show info with this server"
              trailingLoading={test.state === 'checking'}
              chevron={false}
              onPress={() => void runTest()}
            />
          </NativeList>
          {test.state !== 'idle' && (
            <View className="px-4 pt-2">
              <DnsTestStatus test={test} name={serverAddress(settings)} system={dns === 'system'} />
            </View>
          )}
          <Text className="px-4 pt-4 text-[13px] leading-[18px] text-subtle">{NETWORK_NOTE}</Text>
        </ScrollView>
      </ChoiceRowHost>
      <CustomDnsSheet open={customOpen} onOpenChange={setCustomOpen} />
    </ThemedView>
  );
};

export default Network;
