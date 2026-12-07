import { NitroModules } from 'react-native-nitro-modules';
import { dnsSessionsModule } from '@/modules/dns-sessions/dnsSessions';

type NitroDns = typeof import('react-native-nitro-dns');

// Missing from builds made before it, which an OTA bundle can still run on; the library creates its native object as
// it's imported, so it's only required once the binary has it
const nitroDns: NitroDns | undefined = NitroModules.hasHybridObject('NitroDns')
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    (require('react-native-nitro-dns') as NitroDns)
  : undefined;

/** Whether this build can look addresses up through a server of the user's choosing */
export const dnsAvailable = !!nitroDns;

const LOOKUP_TIMEOUT_MS = 5000;

/**
 * Sends the app's own requests' lookups through `servers` (react-native-nitro-dns's format: a server, or
 * `/domain/server` routes and `system`), or back to the network's DNS when null. Android's hook covers every OkHttp
 * client React Native hands out (fetch, images, the player); iOS's covers React Native's requests, expo's fetch and
 * expo-image (DnsSessionsModule), for the routed hosts only.
 *
 * False when the servers couldn't be set up, which leaves lookups on the network's DNS: a server given by name, with
 * no bootstrap IP, is looked up first, and that throws offline.
 */
export const setDnsServers = (servers: string[] | null): boolean => {
  if (!nitroDns) return true;
  let routed = servers;
  try {
    if (routed) nitroDns.setServers(routed);
  } catch (error) {
    console.warn('DNS servers not set, using the network DNS:', error);
    routed = null;
  }
  nitroDns.setNativeInterceptionEnabled(!!routed);
  nitroDns.clearCache();
  void dnsSessionsModule?.route(JSON.stringify(routed && routedHosts(routed)));
  return routed === servers;
};

// The domains `/domain/server` routes send elsewhere, when the rest stay on `system`; null when everything is routed
const routedHosts = (servers: string[]) =>
  servers.every((server) => server.startsWith('/') || server === 'system')
    ? servers.filter((server) => server.startsWith('/')).map((server) => server.split('/')[1])
    : null;

/**
 * How long `server` took to find `host`'s address, in ms; rejects when it couldn't. The library's own resolver can't
 * read Android's DNS settings ("Invalid argument" for `system`), so the network's DNS is timed with a request to
 * `probeUrl` on that host, which looks it up as the app's requests do.
 */
export const timeLookup = async (server: string, host: string, probeUrl: string) => {
  const start = Date.now();
  if (server === 'system') {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS);
    try {
      // Any answer, even an error status, means the address was found
      await fetch(probeUrl, { method: 'HEAD', signal: controller.signal });
    } finally {
      clearTimeout(timeout);
    }
    return Date.now() - start;
  }
  if (!nitroDns) throw new Error('This build has no DNS lookups');
  const resolver = new nitroDns.ResolverPromises(
    new nitroDns.Resolver({ servers: [server], timeout: LOOKUP_TIMEOUT_MS, tries: 1 }),
  );
  const addresses = (await resolver.resolve4(host)) as string[];
  if (!addresses.length) throw new Error(`No address for ${host}`);
  return Date.now() - start;
};
