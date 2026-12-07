import { onlineManager } from '@tanstack/react-query';
import { setDnsServers } from '@/lib/dns';
import { useNetworkStore, type NetworkSettings } from '@/stores/useNetworkStore';
import { dnsServers } from './servers';

let applied: string | undefined;
let unsubscribe: (() => void) | undefined;

const apply = ({ dns, scope, custom }: NetworkSettings) => {
  const servers = dnsServers({ dns, scope, custom });
  const key = JSON.stringify(servers);
  if (key === applied) return;
  // Left unset after a failure, so the next change or reconnection tries again
  applied = setDnsServers(servers) ? key : undefined;
};

/**
 * Points lookups at the saved DNS server, again whenever it changes, and as the device comes back online if it
 * couldn't be set up offline. Safe to call twice (Fast Refresh).
 */
export const startDns = () => {
  unsubscribe?.();
  apply(useNetworkStore.getState());
  const stopSettings = useNetworkStore.subscribe(apply);
  const stopOnline = onlineManager.subscribe((online) => online && apply(useNetworkStore.getState()));
  unsubscribe = () => {
    stopSettings();
    stopOnline();
  };
};
