import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { TorEvent } from '@/modules/tor/tor';
import { useNetworkStore } from '@/stores/useNetworkStore';
import { checkTor, restartTor, startTor, useTorStore } from './useTorStore';

const mockCalls: string[] = [];
const mockTor = {
  listeners: new Set<(event: TorEvent) => void>(),
  events: [] as TorEvent[],
  check: (): Promise<{ isTor: boolean; ip: string }> => Promise.resolve({ isTor: true, ip: '1.2.3.4' }),
};

jest.mock('@/lib/MMKV', () => ({ storage: { getString: () => undefined, set: () => undefined } }));
jest.mock('@/modules/tor/tor', () => ({
  torAvailable: true,
  torModule: {
    route: (enabled: boolean, hosts: string | null) => mockCalls.push(`route ${enabled} ${hosts}`),
    start: () => mockCalls.push('start'),
    stop: () => mockCalls.push('stop'),
    events: () => mockTor.events,
    check: () => mockTor.check(),
    addListener: (_: string, listener: (event: TorEvent) => void) => {
      mockTor.listeners.add(listener);
      return { remove: () => mockTor.listeners.delete(listener) };
    },
  },
}));

const emit = (event: TorEvent) => mockTor.listeners.forEach((listener) => listener(event));

beforeEach(() => {
  mockTor.events = [];
  mockTor.check = () => Promise.resolve({ isTor: true, ip: '1.2.3.4' });
  useNetworkStore.getState().update({ tor: false, torScope: 'everything' });
  startTor();
  mockCalls.length = 0;
});

describe('startTor', () => {
  it('routes before it starts, so nothing goes out directly in between', () => {
    useNetworkStore.getState().update({ tor: true });
    expect(mockCalls).toEqual(['route true null', 'start']);
  });

  it('stops Tor when it is turned off', () => {
    useNetworkStore.getState().update({ tor: true });
    mockCalls.length = 0;
    useNetworkStore.getState().update({ tor: false });
    expect(mockCalls).toEqual(['route false null', 'stop']);
  });

  it('leaves Tor alone when another network setting changes', () => {
    useNetworkStore.getState().update({ dns: 'cloudflare' });
    expect(mockCalls).toEqual([]);
  });

  it('listens once however often it runs', () => {
    startTor();
    startTor();
    expect(mockTor.listeners.size).toBe(1);
  });

  it('catches up with a Tor that outlived a JS reload', () => {
    mockTor.events = [
      { type: 'status', status: 'STARTING' },
      { type: 'client', data: 'NOTICE BOOTSTRAP PROGRESS=50 TAG=x SUMMARY="Loading"' },
    ];
    startTor();
    expect(useTorStore.getState().status).toEqual({ state: 'starting', progress: 50, summary: 'Loading' });
  });

  it('follows events', () => {
    emit({ type: 'status', status: 'ON' });
    expect(useTorStore.getState().status.state).toBe('on');
  });
});

describe('restartTor', () => {
  it('stops, then starts', () => {
    restartTor();
    expect(mockCalls).toEqual(['stop', 'start']);
  });
});

describe('checkTor', () => {
  it('shows the address sites see', async () => {
    await checkTor();
    expect(useTorStore.getState().check).toEqual({ state: 'done', isTor: true, ip: '1.2.3.4' });
  });

  it('says so when it fails', async () => {
    mockTor.check = () => Promise.reject(new Error('no'));
    await checkTor();
    expect(useTorStore.getState().check).toEqual({ state: 'failed' });
  });

  it('drops an answer that arrives after Tor was turned off', async () => {
    useNetworkStore.getState().update({ tor: true });
    let answer = (_: { isTor: boolean; ip: string }) => {};
    mockTor.check = () => new Promise((resolve) => (answer = resolve));
    const checking = checkTor();
    useNetworkStore.getState().update({ tor: false });
    answer({ isTor: true, ip: '1.2.3.4' });
    await checking;
    expect(useTorStore.getState().check).toEqual({ state: 'idle' });
  });
});
