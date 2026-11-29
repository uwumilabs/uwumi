import { useSyncExternalStore } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';

/**
 * Feeds the device's connection to TanStack Query: offline, queries pause instead of failing, and they refetch as the
 * connection returns. Only `isConnected` counts: the reachability check pings a Google URL that some networks block,
 * which would look offline on a working connection.
 */
export function watchNetwork() {
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => setOnline(state.isConnected !== false)),
  );
}

const subscribe = (onChange: () => void) => onlineManager.subscribe(onChange);
const isOnline = () => onlineManager.isOnline();

/** Whether the device has a connection, as queries see it */
export const useIsOnline = () => useSyncExternalStore(subscribe, isOnline);
