import { setDnsServers } from '@/lib/dns';
import { useNetworkStore, type NetworkSettings } from '@/stores/useNetworkStore';
import { dnsServers } from './servers';

let applied: string | undefined;
let unsubscribe: (() => void) | undefined;

const apply = ({ dns, scope, custom }: NetworkSettings) => {
  const servers = dnsServers({ dns, scope, custom });
  const key = JSON.stringify(servers);
  if (key === applied) return;
  applied = key;
  setDnsServers(servers);
};

/** Points lookups at the saved DNS server, and again whenever it changes. Safe to call twice (Fast Refresh). */
export const startDns = () => {
  unsubscribe?.();
  apply(useNetworkStore.getState());
  unsubscribe = useNetworkStore.subscribe(apply);
};
