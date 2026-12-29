import { create } from 'zustand';
import type { EventSubscription } from 'expo';
import { torModule } from '@/modules/tor/tor';
import { useNetworkStore, type NetworkSettings } from '@/stores/useNetworkStore';
import { INITIAL_TOR_STATUS, nextTorStatus, torHosts, type TorCheck, type TorStatus } from '@/features/network/tor';

interface TorState {
  status: TorStatus;
  check: TorCheck;
}

/** Tor's live status and the last Check (memory only; the switch itself is in useNetworkStore) */
export const useTorStore = create<TorState>()(() => ({ status: INITIAL_TOR_STATUS, check: { state: 'idle' } }));

let applied: string | undefined;
let unsubscribe: (() => void) | undefined;
let subscription: EventSubscription | undefined;

// The route goes first, so requests wait for Tor (fail closed) from the moment it's turned on
const apply = ({ tor, torScope }: NetworkSettings) => {
  if (!torModule) return;
  const hosts = torHosts(torScope);
  const key = JSON.stringify([tor, hosts]);
  if (key === applied) return;
  applied = key;
  torModule.route(tor, hosts && JSON.stringify(hosts));
  if (tor) torModule.start();
  else torModule.stop();
  useTorStore.setState({ check: { state: 'idle' } });
};

/** Runs Tor while the saved setting says so, and follows it. Safe to call twice (Fast Refresh, a JS reload). */
export const startTor = () => {
  if (!torModule) return;
  unsubscribe?.();
  subscription?.remove();
  applied = undefined;
  // Tor outlives a JS reload: catch up with it
  useTorStore.setState({ status: torModule.events().reduce(nextTorStatus, INITIAL_TOR_STATUS) });
  subscription = torModule.addListener('onTorEvent', (event) =>
    useTorStore.setState(({ status }) => ({ status: nextTorStatus(status, event) })),
  );
  apply(useNetworkStore.getState());
  unsubscribe = useNetworkStore.subscribe(apply);
};

/** Starts Tor again after it failed */
export const restartTor = () => {
  if (!torModule) return;
  torModule.stop();
  torModule.start();
};

export const checkTor = async () => {
  if (!torModule) return;
  const checking: TorCheck = { state: 'checking' };
  useTorStore.setState({ check: checking });
  // Turning Tor off or changing what it carries resets the row, and a second check replaces this one
  const answer = (check: TorCheck) => useTorStore.getState().check === checking && useTorStore.setState({ check });
  try {
    const { isTor, ip } = await torModule.check();
    answer({ state: 'done', isTor, ip });
  } catch {
    answer({ state: 'failed' });
  }
};
