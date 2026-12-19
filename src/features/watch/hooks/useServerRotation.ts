import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { IEpisodeServer } from 'react-native-consumet/core';
import {
  episodeServersQuery,
  episodeSourcesQuery,
  NoSourcesError,
  useEpisodeServers,
  useEpisodeSources,
  type EpisodeTarget,
} from '@/api/watchQueries';
import { queryClient } from '@/lib/queryClient';
import { lastServerKey, useLastServerStore } from '@/stores/useLastServerStore';
import { recordIssue } from '@/stores/useErrorLogStore';

/**
 * Why a server was skipped. `timeout`: no sources within SOURCES_TIMEOUT_MS, or no video ATTEMPT_TIMEOUT_MS after them.
 * `unsupported`: the device can't decode or open its video (10-bit HEVC on an emulator, MKV on iOS)
 */
export type ServerFailure = 'unavailable' | 'no-video' | 'playback' | 'unsupported' | 'timeout';

/** One try of one server. Results from any other try are ignored, so a late error can't skip the next server. */
interface ServerAttempt {
  key: string;
  tries: number;
  server: string;
  reloads: number;
}

interface RotationState {
  key: string;
  failed: Record<string, ServerFailure>;
  manual: string | null;
  // Bumped by a pick or "try again", so a server tried before fetches fresh instead of reusing its failed query
  tries: number;
  reloads: number;
}

const initialState = (key: string): RotationState => ({ key, failed: {}, manual: null, tries: 0, reloads: 0 });

const rotationKey = (target: EpisodeTarget) => JSON.stringify(target);
const attemptKeyOf = (attempt: ServerAttempt) => `${attempt.key}|${attempt.tries}|${attempt.server}|${attempt.reloads}`;

/** The order servers are tried in: a picked one, then the one that played last, then the provider's order */
const serverOrder = (servers: IEpisodeServer[], manual: string | null, remembered: string | undefined) => {
  const names = servers.map((server) => server.name);
  const preferred = [manual, remembered].filter((name): name is string => !!name && names.includes(name));
  return [...new Set([...preferred, ...names])];
};

const isCurrent = (state: RotationState, attempt: ServerAttempt) =>
  state.key === attempt.key &&
  state.tries === attempt.tries &&
  state.reloads === attempt.reloads &&
  !state.failed[attempt.server];

/**
 * Picks the server to play and moves on when one fails: a picked server first, then the last one that played, then
 * the provider's order. `key` names the episode, provider and dub setting; a new key starts over.
 */
function useServerRotation(key: string, servers: IEpisodeServer[], remembered: string | undefined) {
  const [stored, setState] = useState(() => initialState(key));
  // Reset while rendering, so a new episode never renders with the last one's failures
  let state = stored;
  if (stored.key !== key) {
    state = initialState(key);
    setState(state);
  }

  const order = useMemo(() => serverOrder(servers, state.manual, remembered), [servers, state.manual, remembered]);

  const serverName = order.find((name) => !state.failed[name]);
  const server = servers.find((candidate) => candidate.name === serverName);
  const attempt = useMemo<ServerAttempt | undefined>(
    () => (serverName ? { key, tries: state.tries, server: serverName, reloads: state.reloads } : undefined),
    [key, state.tries, state.reloads, serverName],
  );

  const fail = useCallback((failed: ServerAttempt, reason: ServerFailure) => {
    setState((current) =>
      isCurrent(current, failed)
        ? { ...current, failed: { ...current.failed, [failed.server]: reason }, reloads: 0 }
        : current,
    );
  }, []);
  // The same server again, for a stream that played and then broke
  const reload = useCallback((broken: ServerAttempt) => {
    setState((current) => (isCurrent(current, broken) ? { ...current, reloads: current.reloads + 1 } : current));
  }, []);
  const pick = useCallback((name: string) => {
    setState((current) => {
      const failed = { ...current.failed };
      delete failed[name];
      return { ...current, failed, manual: name, tries: current.tries + 1, reloads: 0 };
    });
  }, []);
  const retryAll = useCallback(() => {
    setState((current) => ({ ...current, failed: {}, manual: null, tries: current.tries + 1, reloads: 0 }));
  }, []);

  return {
    server,
    attempt,
    attemptKey: attempt ? attemptKeyOf(attempt) : key,
    order,
    failed: state.failed,
    exhausted: servers.length > 0 && !server,
    switched: Object.keys(state.failed).length > 0,
    fail,
    reload,
    pick,
    retryAll,
  };
}

const NO_SERVERS: IEpisodeServer[] = [];
// A failure after this much playback is a broken stream rather than a bad server, so that server gets one reload
const MID_PLAYBACK_MS = 10_000;
/**
 * How long a server's stream gets from its sources to a loaded video. A server that hangs neither errors nor loads,
 * so without it the player would wait on it forever
 */
const ATTEMPT_TIMEOUT_MS = 12_000;
/** How long its sources get: NetMirror's servers unlock a session first, which the site paces at 20–40 s */
const SOURCES_TIMEOUT_MS = 75_000;

/**
 * Playing an episode from its provider's servers: each try of a server (an attempt) gets fresh sources and its own
 * native player, the last server that played is tried first, and a server that fails moves on to the next. A stream
 * that played a while and broke gets one reload. A reload or a switch picks up where playback was.
 */
export function useServerPlayback(target: EpisodeTarget, enabled: boolean) {
  const serversQuery = useEpisodeServers(target, enabled);
  const servers = serversQuery.data ?? NO_SERVERS;
  const rememberKey = lastServerKey(target.mediaType, target.provider);
  const remembered = useLastServerStore((state) => state.servers[rememberKey]);
  const remember = useLastServerStore((state) => state.remember);
  const key = useMemo(() => rotationKey(target), [target]);
  const rotation = useServerRotation(key, servers, remembered);
  const sourcesQuery = useEpisodeSources(target, rotation.server, rotation.attemptKey);
  // Recorded while rendering: the query is keyed by the attempt, so this error is the current server's
  if (sourcesQuery.isError && rotation.attempt && !rotation.failed[rotation.attempt.server]) {
    rotation.fail(rotation.attempt, sourcesQuery.error instanceof NoSourcesError ? 'no-video' : 'unavailable');
  }

  const [loadedAttempt, setLoadedAttempt] = useState<string | null>(null);
  const loaded = loadedAttempt === rotation.attemptKey;
  const loadedAtRef = useRef(0);
  // Where the next attempt picks up, when the one before it had been playing; for this episode only
  const resumeRef = useRef<{ key: string; at: number } | null>(null);
  const { attempt, attemptKey, reload, fail, pick: pickServer } = rotation;

  /** Call as the attempt's video loads; returns where to resume, if this attempt took over a playing one */
  const onLoad = useCallback(() => {
    setLoadedAttempt(attemptKey);
    loadedAtRef.current = Date.now();
    if (attempt) remember(rememberKey, attempt.server);
    const resume = resumeRef.current?.key === key ? resumeRef.current.at : undefined;
    resumeRef.current = null;
    return resume;
  }, [attemptKey, attempt, remember, rememberKey, key]);

  const onError = useCallback(
    (playhead: number, reason: ServerFailure = 'playback') => {
      if (!attempt) return;
      if (loaded) resumeRef.current = { key, at: playhead };
      // A stream the device can't decode won't decode on a reload either
      const broke = loaded && reason !== 'unsupported' && Date.now() - loadedAtRef.current > MID_PLAYBACK_MS;
      if (broke && attempt.reloads === 0) reload(attempt);
      else fail(attempt, reason);
    },
    [attempt, loaded, key, reload, fail],
  );

  // A timer is outside React, so an effect: it restarts with each attempt and as its sources arrive, and stops once
  // the video loads
  const hasSources = sourcesQuery.data !== undefined;
  useEffect(() => {
    if (!enabled || !attempt || loaded) return;
    const timeout = hasSources ? ATTEMPT_TIMEOUT_MS : SOURCES_TIMEOUT_MS;
    const timer = setTimeout(() => {
      recordIssue('warn', 'player', [
        `${attempt.server} gave no answer: no ${hasSources ? 'video' : 'sources'} in ${timeout / 1000} s`,
      ]);
      fail(attempt, 'timeout');
    }, timeout);
    return () => clearTimeout(timer);
  }, [enabled, attempt, loaded, fail, hasSources]);

  const pick = useCallback(
    (name: string, playhead: number) => {
      if (loaded) resumeRef.current = { key, at: playhead };
      pickServer(name);
    },
    [loaded, key, pickServer],
  );

  return { serversQuery, servers, sources: sourcesQuery.data, rotation, loaded, onLoad, onError, pick };
}

// Longer than the longest lead Settings › Player offers, so the episode before can end first
const PREFETCH_KEEP_MS = 10 * 60_000;

/**
 * Fetches an episode's servers and its first try's sources into the queries its watch screen reads, so it plays as it
 * opens. Call it late in the episode before: links are often signed and expire
 */
export async function prefetchFirstAttempt(target: EpisodeTarget) {
  const serversOptions = episodeServersQuery(target);
  // A failed prefetch would read as the episode's own failure, so it leaves nothing behind
  const servers = await queryClient
    .fetchQuery({ ...serversOptions, gcTime: PREFETCH_KEEP_MS })
    .catch(() => queryClient.removeQueries({ queryKey: serversOptions.queryKey, exact: true }));
  if (!servers?.length) return;
  const remembered = useLastServerStore.getState().servers[lastServerKey(target.mediaType, target.provider)];
  const first = serverOrder(servers, null, remembered)[0];
  const attempt = attemptKeyOf({ key: rotationKey(target), tries: 0, server: first, reloads: 0 });
  const sourcesOptions = episodeSourcesQuery(
    target,
    servers.find((server) => server.name === first),
    attempt,
  );
  await queryClient
    .fetchQuery({ ...sourcesOptions, gcTime: PREFETCH_KEEP_MS })
    .catch(() => queryClient.removeQueries({ queryKey: sourcesOptions.queryKey, exact: true }));
}
