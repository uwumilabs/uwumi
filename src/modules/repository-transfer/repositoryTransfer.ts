import { requireOptionalNativeModule, type EventEmitter } from 'expo';
import { Platform } from 'react-native';
import { isSavedRepository, type SavedRepository } from '@/stores/useExtensionStore';

type RepositoryTransferModule = EventEmitter<{
  /** A phone's send, and the code that replaces the one it came with (each takes one send) */
  onReceive: (event: { body: string; code: string }) => void;
}> & {
  start: () => Promise<{ address: string; code: string }>;
  stop: () => void;
  send: (host: string, port: number, path: string, body: string) => Promise<number>;
};

/**
 * A phone sending its repositories to a TV on the same network (RepositoryTransferModule.kt beside this file, Android
 * only). Missing from builds made before it, which an OTA bundle can still run on: the TV then offers only the link.
 */
export const repositoryTransferModule =
  requireOptionalNativeModule<RepositoryTransferModule>('RepositoryTransferModule');

/**
 * Where a TV's link points, when that's an address on the local network: private IPv4 ranges, link-local and loopback
 * (an emulator or simulator reaches a forwarded TV there). Anything else, a link made to send someone's repositories to
 * a server on the internet, gets null.
 */
export const localTvAddress = (to: string | undefined) => {
  const match = to?.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3}):(\d{1,5})$/);
  if (!match) return null;
  const [a, b, c, d, port] = match.slice(1).map(Number);
  if ([a, b, c, d].some((part) => part > 255) || port < 1 || port > 65535) return null;
  const local =
    a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254);
  return local ? { host: `${a}.${b}.${c}.${d}`, port } : null;
};

/** Whether this device can send to a TV: Android sends through the module, which a binary from before it lacks */
export const canSendToTv = Platform.OS !== 'android' || !!repositoryTransferModule;

/** Whether this device can show the QR code a phone sends to (a TV draws it, through the module) */
export const canReceiveFromPhone = !!repositoryTransferModule;

const VERSION = 1;

/**
 * Posts `body` to the TV at `to` (`host:port`, on the local network) and returns its status code. Android goes through
 * the module's plain socket, as release builds refuse `http://` in fetch; iOS allows it on the local network.
 */
const post = async (to: string, code: string, body: string) => {
  const tv = localTvAddress(to);
  if (!tv) throw new Error('Not an address on this network');
  if (!canSendToTv) throw new Error('This version of uwumi can’t send to a TV. Update it first.');
  const path = `/send/${encodeURIComponent(code)}`;
  if (Platform.OS === 'android' && repositoryTransferModule) {
    return repositoryTransferModule.send(tv.host, tv.port, path, body);
  }
  // As long as Android's socket waits; fetch alone would wait about a minute for a TV that isn't there
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 5000);
  try {
    const response = await fetch(`http://${tv.host}:${tv.port}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      signal: abort.signal,
    });
    return response.status;
  } finally {
    clearTimeout(timer);
  }
};

/** The phone's side: whether the TV took the repositories, or turned them down as its code was spent */
export const sendRepositoriesToTv = async (to: string, code: string, repositories: SavedRepository[]) => {
  const status = await post(to, code, JSON.stringify({ v: VERSION, repositories }));
  return status === 200 ? 'sent' : status === 403 ? 'spent' : 'refused';
};

/** The TV's side: the repositories in what a phone sent, or null when it isn't readable */
export const readSentRepositories = (body: string): SavedRepository[] | null => {
  let sent: unknown;
  try {
    sent = JSON.parse(body);
  } catch {
    return null;
  }
  if (typeof sent !== 'object' || sent === null) return null;
  const { v, repositories } = sent as { v?: unknown; repositories?: unknown };
  return v === VERSION && Array.isArray(repositories) ? repositories.filter(isSavedRepository) : null;
};
