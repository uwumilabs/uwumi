import { NitroModules } from 'react-native-nitro-modules';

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
 * client React Native hands out (fetch, images, the player); iOS's only React Native's own requests.
 */
export const setDnsServers = (servers: string[] | null) => {
  if (!nitroDns) return;
  if (servers) nitroDns.setServers(servers);
  nitroDns.setNativeInterceptionEnabled(!!servers);
  nitroDns.clearCache();
};

/** How long `server` took to find `host`'s address, in ms; rejects when it couldn't */
export const timeLookup = async (server: string, host: string) => {
  if (!nitroDns) throw new Error('This build has no DNS lookups');
  const resolver = new nitroDns.ResolverPromises(
    new nitroDns.Resolver({ servers: [server], timeout: LOOKUP_TIMEOUT_MS, tries: 1 }),
  );
  const start = Date.now();
  const addresses = (await resolver.resolve4(host)) as string[];
  if (!addresses.length) throw new Error(`No address for ${host}`);
  return Date.now() - start;
};
