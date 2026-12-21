import { onlineManager } from '@tanstack/react-query';
import { MetaError, ProviderError, type ProviderErrorKind } from 'react-native-consumet/core';

/** What went wrong, in the terms the UI offers fixes for. `offline` is `network` while the device has no connection. */
export type ErrorKind = 'offline' | Exclude<ProviderErrorKind, 'parse'> | 'broken';

export interface DescribedError {
  kind: ErrorKind;
  title: string;
  message: string;
  /** The error's own text, for a Details disclosure; never the main message */
  detail?: string;
}

/** An error's own text, for the few errors worded for the screen where they're thrown (a repository check, a backup) */
export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** The error a request waiting for a connection stands for: describeError words it as offline */
export const WAITING_FOR_CONNECTION = new ProviderError('Waiting for a connection', { kind: 'network' });

/**
 * A query's error, counting one that is waiting for a connection: offline, a query with no data pauses instead of
 * failing (networkMode `offlineFirst`), which would otherwise read as an empty list.
 */
export const queryError = (query: { error: Error | null; fetchStatus: string; data: unknown }): Error | null =>
  query.error ?? (query.fetchStatus === 'paused' && query.data === undefined ? WAITING_FOR_CONNECTION : null);

const META_SOURCES: Record<MetaError['source'], string | undefined> = {
  anilist: 'AniList',
  mal: 'MyAnimeList',
  tmdb: 'TMDB',
  github: 'GitHub',
  provider: undefined,
};

/**
 * An error as the UI words it: offline, a site that didn't answer, refused, doesn't have it, or broke. Reads consumet's
 * ProviderError and MetaError, axios and fetch failures, and uwumi's HttpError alike.
 * @param source the provider or site the request went to, when the error doesn't name it
 * @param what what was being loaded ("episodes", "this chapter"), for the wording
 */
export function describeError(
  error: unknown,
  {
    source,
    what,
    other = 'extension',
  }: {
    source?: string;
    what?: string;
    /** What to try instead: an extension, or for manga a (built-in) source */
    other?: 'extension' | 'source';
  } = {},
): DescribedError {
  const meta = error instanceof MetaError ? error : undefined;
  const failure = ProviderError.from(meta?.source === 'provider' && meta.cause !== undefined ? meta.cause : error);
  const name = source ?? failure.provider ?? (meta && META_SOURCES[meta.source]) ?? `The ${other}`;
  const detail = errorMessage(error).replace(/^Error: /, '') || undefined;
  const thing = what ?? 'this';

  // Offline, the error's own text ("Network Error") adds nothing
  if (failure.kind === 'network' && !onlineManager.isOnline()) {
    return {
      kind: 'offline',
      title: "You're offline",
      message: `${capitalize(thing)} will load when you're back online.`,
    };
  }
  switch (failure.kind) {
    case 'network':
      return {
        kind: 'network',
        title: `${name} didn't answer`,
        // Another extension can't stand in for a metadata site such as TMDB
        message:
          meta && meta.source !== 'provider'
            ? 'It may be down for a moment, or your network may be blocking it. Try again.'
            : `It may be down for a moment. Try again, or use another ${other}.`,
        detail,
      };
    case 'blocked':
      return {
        kind: 'blocked',
        title: `${name} is refusing requests`,
        message: `Try again in a minute, or use another ${other}.`,
        detail,
      };
    case 'not-found':
      return { kind: 'not-found', title: `Not on ${name}`, message: `${name} doesn't have ${thing}.`, detail };
    default:
      return {
        kind: 'broken',
        title: `${name} isn't working right now`,
        message: `Its site may have changed. Try another ${other}; an update usually fixes it.`,
        detail,
      };
  }
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
