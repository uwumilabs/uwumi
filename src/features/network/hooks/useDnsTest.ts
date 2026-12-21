import { useState } from 'react';
import { timeLookup } from '@/lib/dns';
import { TEST_HOST, TEST_URL } from '@/features/network/servers';
import { errorMessage } from '@/utils/errors';

export type DnsTest =
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'works'; ms: number }
  | { state: 'failed'; detail: string };

const IDLE: DnsTest = { state: 'idle' };

/** Looks TMDB up through `server` (react-native-nitro-dns's format). A result belongs to its server, so changing it resets the test. */
export const useDnsTest = (server: string) => {
  const [result, setResult] = useState<{ server: string; test: DnsTest } | null>(null);
  const test = result?.server === server ? result.test : IDLE;

  const run = async () => {
    setResult({ server, test: { state: 'checking' } });
    try {
      const ms = await timeLookup(server, TEST_HOST, TEST_URL);
      setResult((current) => (current?.server === server ? { server, test: { state: 'works', ms } } : current));
    } catch (error) {
      const detail = errorMessage(error);
      setResult((current) => (current?.server === server ? { server, test: { state: 'failed', detail } } : current));
    }
  };

  return [test, run] as const;
};
