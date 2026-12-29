import { requireOptionalNativeModule, type EventSubscription } from 'expo';

/**
 * What TorModule sends: tor-android's service status (`STARTING`, `ON`, `STOPPING`, `OFF`), the data of each
 * `STATUS_CLIENT` control event (bootstrap progress among them), or an error the service broadcast.
 */
export type TorEvent =
  | { type: 'status'; status: string }
  | { type: 'client'; data: string }
  | { type: 'error'; message: string };

interface TorModule {
  route: (enabled: boolean, hostsJson: string | null) => void;
  start: () => void;
  stop: () => void;
  /** The events that lead to the present state */
  events: () => TorEvent[];
  check: () => Promise<{ isTor: boolean; ip: string }>;
  addListener: (event: 'onTorEvent', listener: (event: TorEvent) => void) => EventSubscription;
}

/**
 * Tor in the app's process (TorModule.kt beside this file; Android only). Missing on iOS and from builds made before
 * it, which an OTA bundle can still run on.
 */
export const torModule = requireOptionalNativeModule<TorModule>('TorModule');

export const torAvailable = !!torModule;
