import type { ChoiceOption } from '@/components/ui/ChoiceDialog';
import type { CustomDns, DnsProtocol, DnsScope, DnsServer, NetworkSettings } from '@/stores/useNetworkStore';

interface Preset {
  label: string;
  ip: string;
  /** DNS over HTTPS by IP, named for TLS (`#`), so the network's own DNS isn't needed to reach it */
  url: string;
}

const PRESETS: Record<Exclude<DnsServer, 'system' | 'custom'>, Preset> = {
  cloudflare: { label: 'Cloudflare', ip: '1.1.1.1', url: 'https://1.1.1.1/dns-query#cloudflare-dns.com' },
  google: { label: 'Google', ip: '8.8.8.8', url: 'https://8.8.8.8/dns-query#dns.google' },
  quad9: { label: 'Quad9', ip: '9.9.9.9', url: 'https://9.9.9.9/dns-query#dns.quad9.net' },
};

// TMDB's API and its images
export const META_DOMAINS = ['themoviedb.org', 'tmdb.org'];

/** The Network screen's footnote */
export const NETWORK_NOTE =
  "Encrypted DNS looks addresses up through a server you pick, so your network can't hide them. If that server can't be reached, uwumi uses your network's DNS.";

/** The host the Test row looks up: movie and show info */
export const TEST_HOST = 'api.themoviedb.org';
/** A quick answer from it (401 without a key) for timing the network's own DNS; its root redirects to the website */
export const TEST_URL = `https://${TEST_HOST}/3/`;

export const PROTOCOLS: { key: DnsProtocol; label: string; name: string; placeholder: string; hint: string }[] = [
  {
    key: 'https',
    label: 'HTTPS',
    name: 'DNS over HTTPS',
    placeholder: 'https://dns.example.com/dns-query',
    hint: "The server's full address, starting with https://",
  },
  { key: 'tls', label: 'TLS', name: 'DNS over TLS', placeholder: 'dns.example.com', hint: "The server's name" },
  { key: 'quic', label: 'QUIC', name: 'DNS over QUIC', placeholder: 'dns.example.com', hint: "The server's name" },
  {
    key: 'plain',
    label: 'Plain',
    name: 'Plain DNS',
    placeholder: '1.2.3.4',
    hint: "The server's IP address. Plain DNS isn't encrypted, so your network can still see and block it.",
  },
];

export const protocolInfo = (protocol: DnsProtocol) => PROTOCOLS.find(({ key }) => key === protocol) ?? PROTOCOLS[0];

const IPV4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
const IPV6 = /^[0-9a-f:]+$/i;
const isIp = (text: string) => IPV4.test(text) || (text.includes(':') && IPV6.test(text));

const HOST = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+(:\d{1,5})?$/i;
const HTTPS_URL = /^https:\/\/([^/:?#\s]+)(:\d{1,5})?(\/[^\s#]+)$/i;

// A TLS or QUIC server pasted with its scheme; an HTTPS one keeps it, as it's a URL
const stripScheme = (server: string, protocol: DnsProtocol) =>
  protocol === 'tls' || protocol === 'quic' ? server.trim().replace(/^(tls|quic):\/\//i, '') : server.trim();

/** What's wrong with a custom server, worded for the field; undefined when it's usable (or still empty) */
export const customServerError = ({ protocol, server }: CustomDns): string | undefined => {
  const text = stripScheme(server, protocol);
  if (!text) return undefined;
  switch (protocol) {
    case 'https':
      if (!/^https:\/\//i.test(text))
        return 'Start the address with https://, for example https://dns.example.com/dns-query';
      return HTTPS_URL.test(text) ? undefined : 'Add the path too, for example https://dns.example.com/dns-query';
    case 'plain':
      return isIp(text) ? undefined : 'Enter an IP address, for example 1.2.3.4';
    default:
      return HOST.test(text) ? undefined : 'Enter just the name, for example dns.example.com';
  }
};

export const bootstrapIpError = (ip: string) =>
  ip.trim() && !isIp(ip.trim()) ? 'Enter an IP address, for example 1.2.3.4' : undefined;

export const isCustomServerValid = (custom: CustomDns) =>
  !!stripScheme(custom.server, custom.protocol) &&
  !customServerError(custom) &&
  (custom.protocol === 'plain' || !bootstrapIpError(custom.bootstrapIp));

/** The server's name as the UI shows it: dns.example.com, or the IP for plain DNS */
export const customServerName = ({ protocol, server }: CustomDns) => {
  const text = stripScheme(server, protocol);
  return protocol === 'https' ? (HTTPS_URL.exec(text)?.[1] ?? text) : text.replace(/:\d+$/, '');
};

/** The server in react-native-nitro-dns's format; a bootstrap IP takes the host's place, its name kept after `#` */
const customServerUrl = (custom: CustomDns) => {
  const text = stripScheme(custom.server, custom.protocol);
  const ip = custom.bootstrapIp.trim();
  if (custom.protocol === 'plain') return text;
  if (custom.protocol === 'https') {
    if (!ip) return text;
    const [, host, port = '', path] = HTTPS_URL.exec(text) ?? [];
    return host ? `https://${ip}${port}${path}#${host}` : text;
  }
  const host = text.replace(/:\d+$/, '');
  return ip ? `${custom.protocol}://${ip}#${host}` : `${custom.protocol}://${text}`;
};

/** The server a setting points at, in react-native-nitro-dns's format; `system` for the network's own */
export const serverUrl = (settings: Pick<NetworkSettings, 'dns' | 'custom'>) => {
  if (settings.dns === 'system') return 'system';
  if (settings.dns === 'custom') return settings.custom ? customServerUrl(settings.custom) : 'system';
  return PRESETS[settings.dns].url;
};

/** What to send lookups through: null for the network's own DNS, else the server for TMDB only or for everything */
export const dnsServers = (settings: Pick<NetworkSettings, 'dns' | 'scope' | 'custom'>): string[] | null => {
  const url = serverUrl(settings);
  if (url === 'system') return null;
  return settings.scope === 'everything' ? [url] : [...META_DOMAINS.map((domain) => `/${domain}/${url}`), 'system'];
};

/** The server's address as the UI names it ("1.1.1.1"), for "Couldn't reach …" */
export const serverAddress = (settings: Pick<NetworkSettings, 'dns' | 'custom'>) => {
  if (settings.dns === 'system') return "your network's DNS";
  if (settings.dns === 'custom') return settings.custom ? customServerName(settings.custom) : 'the server';
  return PRESETS[settings.dns].ip;
};

const dnsSummary = (settings: Pick<NetworkSettings, 'dns' | 'custom'>) => {
  if (settings.dns === 'system') return 'System DNS';
  if (settings.dns === 'custom') return settings.custom ? `Custom · ${customServerName(settings.custom)}` : 'Custom';
  return PRESETS[settings.dns].label;
};

/** Settings' Network row: "System DNS", "Cloudflare", "Custom · dns.example.com", "Cloudflare · Tor", "Tor" */
export const networkSummary = (settings: Pick<NetworkSettings, 'dns' | 'custom'> & { tor?: boolean }) => {
  if (!settings.tor) return dnsSummary(settings);
  return settings.dns === 'system' ? 'Tor' : `${dnsSummary(settings)} · Tor`;
};

/** The DNS server row's summary: "Cloudflare · 1.1.1.1 · encrypted" */
export const serverSummary = (settings: Pick<NetworkSettings, 'dns' | 'custom'>) => {
  if (settings.dns === 'system') return "System · your network's own DNS";
  if (settings.dns === 'custom') {
    const custom = settings.custom;
    if (!custom) return 'Custom';
    return `Custom · ${customServerName(custom)} · ${custom.protocol === 'plain' ? 'not encrypted' : 'encrypted'}`;
  }
  const preset = PRESETS[settings.dns];
  return `${preset.label} · ${preset.ip} · encrypted`;
};

export const serverOptions = (custom: CustomDns | null): ChoiceOption<DnsServer>[] => [
  { label: 'System', value: 'system', description: "Your network's own DNS" },
  ...(Object.entries(PRESETS) as [DnsServer, Preset][]).map(([value, preset]) => ({
    label: preset.label,
    value,
    description: `${preset.ip} · encrypted`,
  })),
  { label: 'Custom…', value: 'custom', description: custom ? customServerName(custom) : 'Your own server' },
];

export const SCOPE_OPTIONS: ChoiceOption<DnsScope>[] = [
  { label: 'Movie and show info', value: 'meta', description: 'TMDB only' },
  { label: 'Everything', value: 'everything', description: 'Extensions and streams too' },
];
