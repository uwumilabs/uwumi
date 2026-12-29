import type { ChoiceOption } from '@/components/ui/ChoiceDialog';
import type { TorEvent } from '@/modules/tor/tor';
import type { DnsScope } from '@/stores/useNetworkStore';
import { META_DOMAINS } from './servers';

export type TorState = 'off' | 'starting' | 'on' | 'stopping' | 'error';

export interface TorStatus {
  state: TorState;
  /** Tor's bootstrap progress, 0–100 */
  progress: number;
  /** Tor's words for the bootstrap step ("Loading relay descriptors") */
  summary: string;
  error?: string;
}

export const INITIAL_TOR_STATUS: TorStatus = { state: 'off', progress: 0, summary: '' };

const PROGRESS = /(?:^|\s)PROGRESS=(\d+)/;
const SUMMARY = /(?:^|\s)SUMMARY="((?:[^"\\]|\\.)*)"/;

/** Progress from a `STATUS_CLIENT` event's data ("NOTICE BOOTSTRAP PROGRESS=45 … SUMMARY="…""); null for other events */
export const parseBootstrap = (data: string): { progress: number; summary: string } | null => {
  const [, keyword] = data.split(' ');
  if (keyword !== 'BOOTSTRAP') return null;
  const progress = PROGRESS.exec(data)?.[1];
  if (progress === undefined) return null;
  return { progress: Number(progress), summary: SUMMARY.exec(data)?.[1]?.replace(/\\(.)/g, '$1') ?? '' };
};

export const nextTorStatus = (status: TorStatus, event: TorEvent): TorStatus => {
  switch (event.type) {
    case 'error':
      return { ...status, state: 'error', error: event.message };
    case 'client': {
      const bootstrap = status.state === 'starting' ? parseBootstrap(event.data) : null;
      return bootstrap ? { ...status, ...bootstrap } : status;
    }
    case 'status':
      switch (event.status) {
        case 'STARTING':
          return { state: 'starting', progress: 0, summary: '' };
        case 'ON':
          return { state: 'on', progress: 100, summary: '' };
        case 'STOPPING':
          return { ...status, state: 'stopping' };
        case 'OFF':
          return INITIAL_TOR_STATUS;
        default:
          return status;
      }
  }
};

/** The hosts Tor carries: null for every request, else TMDB's domains (and their subdomains) only */
export const torHosts = (scope: DnsScope): string[] | null => (scope === 'everything' ? null : [...META_DOMAINS]);

/** The Tor row's summary */
export const torStatusText = ({ state, progress, summary }: TorStatus) => {
  switch (state) {
    case 'off':
      return 'Off';
    case 'starting':
      if (!progress) return 'Connecting…';
      return ['Connecting', `${progress}%`, summary].filter(Boolean).join(' · ');
    case 'on':
      return 'Connected';
    case 'stopping':
      return 'Turning off…';
    case 'error':
      return "Couldn't connect";
  }
};

/** The Check row: Tor Project's checker, asked through Tor */
export type TorCheck = { state: 'idle' | 'checking' | 'failed' } | { state: 'done'; isTor: boolean; ip: string };

export const torCheckText = (check: TorCheck) => {
  switch (check.state) {
    case 'idle':
      return 'See your address through Tor';
    case 'checking':
      return 'Asking Tor Project…';
    case 'done':
      return `${check.isTor ? 'Working' : "Tor Project doesn't see Tor"} · Sites see ${check.ip}`;
    case 'failed':
      return "Couldn't reach Tor Project. Wait until Tor connects.";
  }
};

export const TOR_SCOPE_OPTIONS: ChoiceOption<DnsScope>[] = [
  { label: 'Everything', value: 'everything', description: 'Extensions, info and streams' },
  { label: 'Movie and show info', value: 'meta', description: 'TMDB only' },
];

/** The Tor section's footnote */
export const TOR_NOTE =
  "Tor hides what you watch from your network and your IP address from the sites uwumi reaches, and gets past blocks. It's slower, so streams can take longer to start. Downloads, casting and web pages don't use it; while it's on and still connecting, requests wait rather than go out without it.";
