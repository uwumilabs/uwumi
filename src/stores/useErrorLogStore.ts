import { create } from 'zustand';
import { createMMKV } from 'react-native-mmkv';
import { usePreferencesStore } from './usePreferencesStore';

export type LogLevel = 'error' | 'warn';

export interface LogEntry {
  id: string;
  /** When it last happened */
  at: number;
  level: LogLevel;
  /** Where it came from: `console`, `uncaught`, `crash`, `promise`, `player`, or a query's kind ("watch sources") */
  source: string;
  message: string;
  /** The rest: a stack, an object, the lines after the first */
  detail?: string;
  /** How many times in a row it happened */
  count: number;
}

const MAX_ENTRIES = 100;
const MAX_MESSAGE = 400;
const MAX_DETAIL = 1500;
const SAVE_DELAY_MS = 1000;
const ENTRIES_KEY = 'entries';

/** Noise that neither LogBox nor the log shows */
export const IGNORED_LOGS = ['StatusBar backgroundColor is not supported with edge-to-edge enabled'];

// Its own instance: a backup never carries it, and clearing the cache never drops it
const storage = createMMKV({ id: 'error-log' });

const readEntries = (): LogEntry[] => {
  try {
    return JSON.parse(storage.getString(ENTRIES_KEY) ?? '[]') as LogEntry[];
  } catch {
    return [];
  }
};

interface ErrorLogState {
  /** Newest first */
  entries: LogEntry[];
}

export const useErrorLogStore = create<ErrorLogState>()(() => ({ entries: readEntries() }));

let saveTimer: ReturnType<typeof setTimeout> | undefined;

const saveNow = () => {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  storage.set(ENTRIES_KEY, JSON.stringify(useErrorLogStore.getState().entries));
};

// A burst of warnings writes once
const scheduleSave = () => {
  saveTimer ??= setTimeout(saveNow, SAVE_DELAY_MS);
};

const setEntries = (entries: LogEntry[]) => {
  useErrorLogStore.setState({ entries });
  scheduleSave();
};

/** Empties the log; returns what it held, for Undo */
export const clearErrorLog = () => {
  const before = useErrorLogStore.getState().entries;
  setEntries([]);
  return before;
};

export const restoreErrorLog = (entries: LogEntry[]) => setEntries(entries);

// --- Keeping secrets out ---------------------------------------------------------------------------------------------

const SECRET_KEY = /cookie|authori[sz]ation|token|secret|passw(or)?d|api[-_]?key|^key$|signature|^sig$|session|^auth$/i;
const URL_PATTERN = /\b([a-z][a-z0-9+.-]*):\/\/([^\s/?#'"<>()[\]{}]*)([^\s'"<>()[\]{}]*)/gi;
// Files are named after titles, spaces and all: a path runs to the end of its line
const PATH_PATTERN = /(^|[\s'"(=:])(\/(?:data|var|private|Users|storage|sdcard|mnt|tmp|Library)\/[^\n'")]*)/g;
const HEADER_LINE =
  /\b(cookie|set-cookie|authorization|proxy-authorization)\b(["']?\s*[:=]\s*)(?!\s*"\[removed\]")[^\n]*/gi;
const KEY_VALUE =
  /\b(access_token|refresh_token|id_token|token|api[-_]?key|apikey|key|secret|password|passwd|auth|session(?:id)?|sid|sig|signature|hdnea|policy|key-pair-id|x-amz-[a-z-]+)(["']?\s*[:=]\s*)(?!\s*"\[removed\]")("[^"]*"|'[^']*'|[^\s&,;'"}]+)/gi;
const BEARER = /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/g;
const JWT = /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)?/g;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const IPV4 = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;
const IPV6_CANDIDATE = /\b[0-9a-f]*:[0-9a-f:]*:[0-9a-f:]*/gi;
const UUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
const OPAQUE = /[A-Za-z0-9+_=-]{32,}/g;
const LOCAL_ADDRESSES = new Set(['127.0.0.1', '0.0.0.0', '10.0.2.2']);

// "2401:4900::5" or eight full groups, but not a clock ("17:41:58") or a name ("Foo::bar")
const isIpv6 = (text: string) => {
  const groups = text.split(':').filter(Boolean);
  if (!/\d/.test(text) || !groups.every((group) => /^[0-9a-f]{1,4}$/i.test(group))) return false;
  return text.includes('::') ? groups.length >= 2 : groups.length >= 4;
};

/**
 * Text as the log keeps it: links reduced to their site (paths and queries carry titles, tokens and signatures), and
 * keys, tokens, cookies, emails, IP addresses, file paths and ids removed.
 */
export const redact = (text: string) =>
  text
    .replace(URL_PATTERN, (_, scheme: string, authority: string, rest: string) => {
      const host = authority.split('@').pop() ?? '';
      return `${scheme}://${host}${rest && rest !== '/' ? '/…' : ''}`;
    })
    .replace(PATH_PATTERN, (_, before: string) => `${before}[path]`)
    .replace(HEADER_LINE, (_, name: string, separator: string) => `${name}${separator}[removed]`)
    .replace(KEY_VALUE, (_, name: string, separator: string) => `${name}${separator}[removed]`)
    .replace(BEARER, (_, scheme: string) => `${scheme} [removed]`)
    .replace(JWT, '[token]')
    .replace(EMAIL, '[email]')
    .replace(IPV4, (ip) => (LOCAL_ADDRESSES.has(ip) ? ip : '[ip]'))
    .replace(IPV6_CANDIDATE, (match) => (isIpv6(match) ? '[ip]' : match))
    .replace(UUID, '[id]')
    .replace(OPAQUE, (match) => (/\d/.test(match) && /[A-Za-z]/.test(match) ? '[removed]' : match));

// An object as plain data, secrets left out, small enough to read
const plain = (value: unknown, depth = 0, seen = new WeakSet<object>()): unknown => {
  if (value === null || typeof value !== 'object') {
    return typeof value === 'function' ? '[function]' : typeof value === 'bigint' ? String(value) : value;
  }
  if (seen.has(value)) return '[circular]';
  seen.add(value);
  if (depth >= 3) return Array.isArray(value) ? `[${value.length} items]` : '{…}';
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (Array.isArray(value)) return value.slice(0, 10).map((item) => plain(item, depth + 1, seen));
  return Object.fromEntries(
    Object.entries(value)
      .slice(0, 20)
      .map(([key, item]) => [key, SECRET_KEY.test(key) ? '[removed]' : plain(item, depth + 1, seen)]),
  );
};

const stringify = (value: unknown) => {
  try {
    return JSON.stringify(plain(value), null, 1) ?? String(value);
  } catch {
    return String(value);
  }
};

const errorStack = (error: Error) => {
  const frames =
    error.stack
      ?.split('\n')
      .filter((line) => /^\s*at /.test(line))
      .slice(0, 8) ?? [];
  const cause = error.cause instanceof Error ? [`Caused by ${error.cause.name}: ${error.cause.message}`] : [];
  return [...cause, ...frames].join('\n');
};

// console's own format strings (React's "%s"), filled in from the arguments after them
const fillFormat = (args: unknown[]) => {
  const [first, ...rest] = args;
  if (typeof first !== 'string' || !/%[sdifoOc]/.test(first)) return args;
  const remaining = [...rest];
  const filled = first.replace(/%[sdifoOc]/g, (token) => {
    if (remaining.length === 0) return token;
    const value = remaining.shift();
    // %c styles the text: nothing to show
    return token === '%c' ? '' : describeArg(value).head;
  });
  return [filled, ...remaining];
};

// What consumet's, axios's and the player's errors say beyond their message
const ERROR_FIELDS = ['provider', 'source', 'kind', 'code', 'status'];

const errorHead = (error: Error) => {
  const fields = ERROR_FIELDS.map((field) => (error as unknown as Record<string, unknown>)[field]).filter(
    (value) => typeof value === 'string' || typeof value === 'number',
  );
  return `${error.name}${fields.length ? ` (${fields.join(', ')})` : ''}: ${error.message}`;
};

const describeArg = (arg: unknown): { head: string; detail?: string } => {
  if (typeof arg === 'string') return { head: arg };
  if (arg instanceof Error) return { head: errorHead(arg), detail: errorStack(arg) || undefined };
  if (arg === null || typeof arg !== 'object') return { head: String(arg) };
  return { head: '', detail: stringify(arg) };
};

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** Adds an entry, with secrets removed. Nothing is kept in incognito. Never logs, so it can't loop through console. */
export function recordIssue(level: LogLevel, source: string, args: unknown[]) {
  try {
    if (usePreferencesStore.getState().incognito) return;
    const parts = fillFormat(args).map(describeArg);
    const text = redact(
      parts
        .map(({ head }) => head)
        .filter(Boolean)
        .join(' '),
    ).trim();
    if (!text && parts.every(({ detail }) => !detail)) return;
    if (IGNORED_LOGS.some((pattern) => text.includes(pattern))) return;

    const [firstLine = '', ...moreLines] = text.split('\n');
    const message = clip(firstLine.trim() || 'No message', MAX_MESSAGE);
    const detailText = [moreLines.join('\n').trim(), ...parts.map(({ detail }) => detail && redact(detail))]
      .filter(Boolean)
      .join('\n');
    const detail = detailText ? clip(detailText, MAX_DETAIL) : undefined;

    const { entries } = useErrorLogStore.getState();
    const [last] = entries;
    const now = Date.now();
    if (last && last.level === level && last.source === source && last.message === message) {
      setEntries([{ ...last, at: now, detail, count: last.count + 1 }, ...entries.slice(1)]);
      return;
    }
    const entry: LogEntry = {
      id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
      at: now,
      level,
      source,
      message,
      detail,
      count: 1,
    };
    setEntries([entry, ...entries].slice(0, MAX_ENTRIES));
  } catch {
    // The log must never be why something else fails
  }
}

/** A query's kind from its key's leading words ("watch sources"), never the ids or search text after them */
export const queryKind = (queryKey: readonly unknown[]) =>
  queryKey
    .slice(0, 2)
    .filter((part): part is string => typeof part === 'string')
    .join(' ') || 'query';

// --- Capture ----------------------------------------------------------------------------------------------------------

type GlobalHandler = (error: unknown, isFatal?: boolean) => void;

interface Originals {
  warn: typeof console.warn;
  error: typeof console.error;
  handler: GlobalHandler;
}

interface HermesTracker {
  HermesInternal?: {
    enablePromiseRejectionTracker?: (options: {
      allRejections: boolean;
      onUnhandled: (id: number, rejection: unknown) => void;
      onHandled: (id: number) => void;
    }) => void;
  };
}

// Kept on the global object: Fast Refresh runs this again with a new module, which must wrap the same originals
const ORIGINALS = Symbol.for('uwumi.errorLog.originals');

/**
 * Sends console warnings and errors, uncaught errors and (in release builds, where React Native doesn't track them)
 * unhandled promise rejections to the log. Safe to run again.
 */
export function captureIssues() {
  const holder = globalThis as unknown as { [ORIGINALS]?: Originals };
  const originals = (holder[ORIGINALS] ??= {
    warn: console.warn,
    error: console.error,
    handler: ErrorUtils.getGlobalHandler(),
  });
  // React Native's own handler logs the error it reports through console.error: one entry is enough
  let reporting = false;

  console.warn = (...args: unknown[]) => {
    if (!reporting) recordIssue('warn', 'console', args);
    originals.warn(...args);
  };
  console.error = (...args: unknown[]) => {
    if (!reporting) recordIssue('error', 'console', args);
    originals.error(...args);
  };
  ErrorUtils.setGlobalHandler((error: unknown, isFatal?: boolean) => {
    recordIssue('error', isFatal ? 'crash' : 'uncaught', [error]);
    // The app may not live to the next scheduled save
    if (isFatal) saveNow();
    reporting = true;
    try {
      originals.handler(error, isFatal);
    } finally {
      reporting = false;
    }
  });
  if (!__DEV__) {
    (globalThis as HermesTracker).HermesInternal?.enablePromiseRejectionTracker?.({
      allRejections: true,
      onUnhandled: (_id, rejection) => recordIssue('warn', 'promise', ['Unhandled promise rejection:', rejection]),
      onHandled: () => {},
    });
  }
}
