import { onlineManager, useQuery } from '@tanstack/react-query';
import { TEST_HOST, TEST_URL } from '@/features/network/servers';
import { dnsAvailable, timeLookup } from '@/lib/dns';
import { useNetworkStore } from '@/stores/useNetworkStore';

// Longer than a working network takes, short enough to decide before setup ends
const CHECK_MS = 8000;

/** Looks TMDB up through the system's DNS: blocked when it fails, or takes longer than a working network would */
const checkTmdbBlocked = () =>
  new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => resolve(true), CHECK_MS);
    timeLookup('system', TEST_HOST, TEST_URL).then(
      () => {
        clearTimeout(timer);
        resolve(false);
      },
      () => {
        clearTimeout(timer);
        resolve(onlineManager.isOnline());
      },
    );
  });

/**
 * Whether this network blocks TMDB (some ISPs do, at their DNS): looked up once as setup opens. Only asked where
 * encrypted DNS can be turned on, and while it's off; offline, the query waits for the connection.
 */
export const useTmdbBlocked = () => {
  const systemDns = useNetworkStore((state) => state.dns === 'system');
  const { data } = useQuery({
    queryKey: ['setup', 'tmdbBlocked'],
    queryFn: checkTmdbBlocked,
    enabled: dnsAvailable && systemDns,
    staleTime: Infinity,
    retry: false,
  });
  return data === true;
};
