import { create } from 'zustand';
import { storage } from '@/lib/MMKV';

const NETWORK_KEY = 'network';

const DNS_SERVERS = ['system', 'cloudflare', 'google', 'quad9', 'custom'] as const;
export type DnsServer = (typeof DNS_SERVERS)[number];

/** `meta`: movie and show info (TMDB) only; `everything`: extensions and streams too */
const DNS_SCOPES = ['meta', 'everything'] as const;
export type DnsScope = (typeof DNS_SCOPES)[number];

const DNS_PROTOCOLS = ['https', 'tls', 'quic', 'plain'] as const;
export type DnsProtocol = (typeof DNS_PROTOCOLS)[number];

export interface CustomDns {
  protocol: DnsProtocol;
  /** An https:// URL, a host name (TLS, QUIC) or an IP address (plain) */
  server: string;
  /** Connects to the server by this IP, so the network's own DNS can't block the server's name; '' for none */
  bootstrapIp: string;
}

export interface NetworkSettings {
  dns: DnsServer;
  scope: DnsScope;
  custom: CustomDns | null;
  /** Sends the app's requests through Tor (Android) */
  tor: boolean;
  torScope: DnsScope;
}

const DEFAULTS: NetworkSettings = { dns: 'system', scope: 'meta', custom: null, tor: false, torScope: 'everything' };

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const oneOf = <T extends string>(values: readonly T[], value: unknown): value is T => values.includes(value as T);

const parseCustom = (value: unknown): CustomDns | null =>
  isObject(value) && oneOf(DNS_PROTOCOLS, value.protocol) && typeof value.server === 'string'
    ? {
        protocol: value.protocol,
        server: value.server,
        bootstrapIp: typeof value.bootstrapIp === 'string' ? value.bootstrapIp : '',
      }
    : null;

/** The settings in `value` that have the right shape, the defaults for the rest (a saved value, or a backup's) */
export const parseNetworkSettings = (value: unknown, base: NetworkSettings = DEFAULTS): NetworkSettings => {
  if (!isObject(value)) return base;
  const custom = 'custom' in value ? parseCustom(value.custom) : base.custom;
  const dns = oneOf(DNS_SERVERS, value.dns) ? value.dns : base.dns;
  return {
    // Custom needs a server to point at
    dns: dns === 'custom' && !custom ? 'system' : dns,
    scope: oneOf(DNS_SCOPES, value.scope) ? value.scope : base.scope,
    custom,
    tor: typeof value.tor === 'boolean' ? value.tor : base.tor,
    torScope: oneOf(DNS_SCOPES, value.torScope) ? value.torScope : base.torScope,
  };
};

const saved = (): NetworkSettings => {
  try {
    return parseNetworkSettings(JSON.parse(storage.getString(NETWORK_KEY) ?? 'null'));
  } catch {
    return DEFAULTS;
  }
};

interface NetworkState extends NetworkSettings {
  update: (settings: Partial<NetworkSettings>) => void;
}

/** Encrypted DNS and Tor (Settings → Network) */
export const useNetworkStore = create<NetworkState>()((set, get) => ({
  ...saved(),
  update: (settings) => {
    const { dns, scope, custom, tor, torScope } = get();
    const next = parseNetworkSettings(settings, { dns, scope, custom, tor, torScope });
    storage.set(NETWORK_KEY, JSON.stringify(next));
    set(next);
  },
}));
