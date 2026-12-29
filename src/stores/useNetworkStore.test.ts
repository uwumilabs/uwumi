import { describe, expect, it, jest } from '@jest/globals';
import { parseNetworkSettings } from './useNetworkStore';

jest.mock('@/lib/MMKV', () => ({ storage: { getString: () => undefined, set: () => undefined } }));

describe('parseNetworkSettings', () => {
  it('starts with tor off, for everything', () => {
    expect(parseNetworkSettings(null)).toEqual({
      dns: 'system',
      scope: 'meta',
      custom: null,
      tor: false,
      torScope: 'everything',
    });
  });

  it('reads a setting saved before tor existed', () => {
    expect(parseNetworkSettings({ dns: 'cloudflare', scope: 'everything', custom: null })).toEqual({
      dns: 'cloudflare',
      scope: 'everything',
      custom: null,
      tor: false,
      torScope: 'everything',
    });
  });

  it("reads tor's switch and scope", () => {
    expect(parseNetworkSettings({ tor: true, torScope: 'meta' })).toMatchObject({ tor: true, torScope: 'meta' });
  });

  it('keeps the current values for wrong shapes', () => {
    const base = parseNetworkSettings({ tor: true, torScope: 'meta' });
    expect(parseNetworkSettings({ tor: 'yes', torScope: 'all' }, base)).toMatchObject({
      tor: true,
      torScope: 'meta',
    });
  });

  it('turns tor off from a partial update', () => {
    const base = parseNetworkSettings({ tor: true });
    expect(parseNetworkSettings({ tor: false }, base).tor).toBe(false);
  });
});
