import { describe, expect, it } from '@jest/globals';
import { networkSummary } from './servers';
import {
  INITIAL_TOR_STATUS,
  nextTorStatus,
  parseBootstrap,
  torCheckText,
  torHosts,
  torStatusText,
  type TorStatus,
} from './tor';

describe('parseBootstrap', () => {
  it("reads a STATUS_CLIENT bootstrap event's progress and summary", () => {
    expect(
      parseBootstrap('NOTICE BOOTSTRAP PROGRESS=45 TAG=loading_descriptors SUMMARY="Loading relay descriptors"'),
    ).toEqual({ progress: 45, summary: 'Loading relay descriptors' });
  });

  it('reads the finished event', () => {
    expect(parseBootstrap('NOTICE BOOTSTRAP PROGRESS=100 TAG=done SUMMARY="Done"')).toEqual({
      progress: 100,
      summary: 'Done',
    });
  });

  it('keeps going without a summary', () => {
    expect(parseBootstrap('NOTICE BOOTSTRAP PROGRESS=5 TAG=conn')).toEqual({ progress: 5, summary: '' });
  });

  it('ignores other client events', () => {
    expect(parseBootstrap('NOTICE CIRCUIT_ESTABLISHED')).toBeNull();
    expect(parseBootstrap('WARN DANGEROUS_SOCKS PROTOCOL=SOCKS4 ADDRESS=1.2.3.4:443')).toBeNull();
    expect(parseBootstrap('')).toBeNull();
  });

  it('reads a warning bootstrap event (tor reports problems at the same step)', () => {
    expect(
      parseBootstrap(
        'WARN BOOTSTRAP PROGRESS=10 TAG=conn_done SUMMARY="Connected to a relay" WARNING="Connection refused" REASON=CONNECTREFUSED COUNT=3',
      ),
    ).toEqual({ progress: 10, summary: 'Connected to a relay' });
  });
});

describe('nextTorStatus', () => {
  const starting: TorStatus = { state: 'starting', progress: 0, summary: '' };

  it('starts from off', () => {
    expect(INITIAL_TOR_STATUS).toEqual({ state: 'off', progress: 0, summary: '' });
  });

  it('goes to starting and clears an old error', () => {
    const failed: TorStatus = { state: 'error', progress: 30, summary: '', error: 'boom' };
    expect(nextTorStatus(failed, { type: 'status', status: 'STARTING' })).toEqual(starting);
  });

  it('follows bootstrap progress while starting', () => {
    expect(
      nextTorStatus(starting, {
        type: 'client',
        data: 'NOTICE BOOTSTRAP PROGRESS=50 TAG=loading_descriptors SUMMARY="Loading relay descriptors"',
      }),
    ).toEqual({ state: 'starting', progress: 50, summary: 'Loading relay descriptors' });
  });

  it('ignores client events that are not bootstrap progress', () => {
    expect(nextTorStatus(starting, { type: 'client', data: 'NOTICE CIRCUIT_ESTABLISHED' })).toBe(starting);
  });

  it('is on once tor says so, at 100%', () => {
    expect(nextTorStatus({ ...starting, progress: 90 }, { type: 'status', status: 'ON' })).toEqual({
      state: 'on',
      progress: 100,
      summary: '',
    });
  });

  it("doesn't let a late bootstrap event take an on status back to starting", () => {
    const on: TorStatus = { state: 'on', progress: 100, summary: '' };
    expect(nextTorStatus(on, { type: 'client', data: 'NOTICE BOOTSTRAP PROGRESS=95 TAG=circuit_create' })).toBe(on);
  });

  it('drops an error once Tor is turned off', () => {
    const failed = nextTorStatus(starting, { type: 'error', message: 'Tor could not start!' });
    expect(failed).toEqual({ state: 'error', progress: 0, summary: '', error: 'Tor could not start!' });
    expect(nextTorStatus(failed, { type: 'status', status: 'OFF' })).toEqual(INITIAL_TOR_STATUS);
  });

  it('fails when tor dies after it connected', () => {
    const on: TorStatus = { state: 'on', progress: 100, summary: '' };
    expect(nextTorStatus(on, { type: 'error', message: 'Tor stopped' }).state).toBe('error');
  });

  it('stops and turns off', () => {
    const on: TorStatus = { state: 'on', progress: 100, summary: '' };
    const stopping = nextTorStatus(on, { type: 'status', status: 'STOPPING' });
    expect(stopping.state).toBe('stopping');
    expect(nextTorStatus(stopping, { type: 'status', status: 'OFF' })).toEqual(INITIAL_TOR_STATUS);
  });

  it('ignores a status it does not know', () => {
    expect(nextTorStatus(starting, { type: 'status', status: 'SOMETHING' })).toBe(starting);
  });
});

describe('torHosts', () => {
  it('routes everything through tor', () => {
    expect(torHosts('everything')).toBeNull();
  });

  it("routes only TMDB's domains for movie and show info", () => {
    expect(torHosts('meta')).toEqual(['themoviedb.org', 'tmdb.org']);
  });
});

describe('torStatusText', () => {
  it('words each state', () => {
    expect(torStatusText(INITIAL_TOR_STATUS)).toBe('Off');
    expect(torStatusText({ state: 'starting', progress: 0, summary: '' })).toBe('Connecting…');
    expect(torStatusText({ state: 'starting', progress: 45, summary: 'Loading relay descriptors' })).toBe(
      'Connecting · 45% · Loading relay descriptors',
    );
    expect(torStatusText({ state: 'starting', progress: 45, summary: '' })).toBe('Connecting · 45%');
    expect(torStatusText({ state: 'on', progress: 100, summary: '' })).toBe('Connected');
    expect(torStatusText({ state: 'stopping', progress: 100, summary: '' })).toBe('Turning off…');
    expect(torStatusText({ state: 'error', progress: 10, summary: '', error: 'x' })).toBe("Couldn't connect");
  });
});

describe('torCheckText', () => {
  it('words a check', () => {
    expect(torCheckText({ state: 'idle' })).toBe('See your address through Tor');
    expect(torCheckText({ state: 'checking' })).toBe('Asking Tor Project…');
    expect(torCheckText({ state: 'done', isTor: true, ip: '185.220.101.1' })).toBe('Working · Sites see 185.220.101.1');
    expect(torCheckText({ state: 'done', isTor: false, ip: '1.2.3.4' })).toBe(
      "Tor Project doesn't see Tor · Sites see 1.2.3.4",
    );
    expect(torCheckText({ state: 'failed' })).toBe("Couldn't reach Tor Project. Wait until Tor connects.");
  });
});

describe('networkSummary', () => {
  it('adds Tor when it is on', () => {
    expect(networkSummary({ dns: 'system', custom: null, tor: false })).toBe('System DNS');
    expect(networkSummary({ dns: 'system', custom: null, tor: true })).toBe('Tor');
    expect(networkSummary({ dns: 'cloudflare', custom: null, tor: true })).toBe('Cloudflare · Tor');
  });
});
