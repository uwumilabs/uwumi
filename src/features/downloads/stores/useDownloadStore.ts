import { useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  FFmpegKit,
  FFmpegKitConfig,
  LogRedirectionStrategy,
  ReturnCode,
  type Statistics,
} from 'react-native-ffmpeg-kit';
import { persistStorage } from '@/lib/MMKV';
import { queryClient } from '@/lib/queryClient';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { DOWNLOADS_DIR, fileUri, fsDirectory, fsFile } from '@/lib/files';
import { episodeNumber, episodeTitle, type EpisodeContext, type EpisodeItem } from '@/utils/episodes';
import { episodeWatchHref } from '@/utils/routes';
import type { PlayableSource } from '@/api/watchQueries';
import { downloadArgs, failureReason, probeStream } from '@/features/downloads/ffmpeg';
import {
  canRetry,
  groupDownloads,
  isActive,
  type DownloadGroup,
  type DownloadRun,
  type DownloadStatus,
  type EpisodeDownload,
} from '@/features/downloads/model';
import {
  deleteOutputFile,
  ensureDownloadsFolder,
  outputPathFor,
  relativeOutputFile,
  resolveOutputFile,
} from '@/features/downloads/files';
import { saveThumbnails } from '@/features/downloads/thumbnails';
import { showDownloadInNotification, startDownloadService, stopDownloadService } from '@/features/downloads/service';

/** One quality of an episode, as the episode actions sheet offers it */
export interface DownloadRequest {
  episode: EpisodeItem;
  context: EpisodeContext;
  showName?: string;
  showImage?: string;
  season?: number;
  url: string;
  source?: PlayableSource;
  server?: string;
}

const newDownload = ({ episode, context, showName, showImage, season, url, source, server }: DownloadRequest) => {
  const number = Number(episodeNumber(episode) ?? 1);
  return {
    url,
    headers: source?.headers,
    name: episodeTitle(episode, number),
    showName,
    showImage,
    showId: context.id,
    mediaType: context.mediaType,
    watchParams: episodeWatchHref(episode, context).params,
    season,
    episode: number,
    uniqueId: episode.uniqueId,
    server,
    episodeId: episode.id,
    externalSubtitles: source?.subtitles.length
      ? source.subtitles.map(({ title, language, uri }) => ({ title, language, uri }))
      : undefined,
    thumbnailsVtt: source?.thumbnails,
  } satisfies Omit<EpisodeDownload, 'id' | 'status' | 'createdAt'>;
};

interface DownloadState {
  isInitialized: boolean;
  downloads: Record<string, EpisodeDownload>;
  /** Files of removed downloads, kept while Undo can bring them back; saved, so a closed app still deletes them */
  pendingDeletes: string[];
  /** Once per app start: the folders, and the records a killed app or a reload left behind. False if it failed */
  initialize: () => Promise<boolean>;
  /**
   * Downloads the episode, again if it failed or was cancelled. Resolves once FFmpeg runs, or with the failure
   * recorded on the download (a probe takes up to half a minute); it never throws, so read the status.
   */
  download: (request: DownloadRequest) => Promise<EpisodeDownload | undefined>;
  cancelDownload: (downloadId: string) => Promise<boolean>;
  /** Starts a failed or cancelled download again from its saved link, which may have expired since */
  retryDownload: (downloadId: string) => Promise<void>;
  /**
   * Takes downloads off the list at once, stopping running ones, and deletes their files once Undo's toast has gone.
   * The function it returns puts them back until then: a stopped one comes back cancelled.
   */
  removeDownloads: (downloadIds: string[]) => () => void;
  clearAll: () => Promise<void>;
}

// Undo's toast stays 8 s; the files outlast it a little
const UNDO_WINDOW_MS = 10_000;

const THROTTLE_MS = 300;
const THROTTLE_PCT = 1;
// A progress bar in the notification doesn't need more
const NOTIFY_MS = 1000;

/** Each running download's FFmpeg session and progress (model.ts's DownloadRun), apart from the saved records */
export const useDownloadRunStore = create<Record<string, DownloadRun>>(() => ({}));
const runOf = (id: string): DownloadRun | undefined => useDownloadRunStore.getState()[id];
const setRun = (id: string, patch: DownloadRun) =>
  useDownloadRunStore.setState((runs) => ({ [id]: { ...runs[id], ...patch } }));
const endRun = (id: string) =>
  useDownloadRunStore.setState((runs) => {
    const { [id]: _ended, ...rest } = runs;
    return rest;
  }, true);

let initializing: Promise<boolean> | undefined;

/** Finished downloads whose file is gone, e.g. deleted outside the app, so they stop counting as downloaded */
const findMissingDownloads = (downloads: EpisodeDownload[]) =>
  downloads
    .filter(
      ({ status, outputFile }) =>
        status === 'completed' && !!outputFile && !fsFile(resolveOutputFile(outputFile)).exists,
    )
    .map(({ id }) => id);

export const useDownloadStore = create<DownloadState>()(
  persist(
    (set, get) => {
      const update = (id: string, patch: Partial<EpisodeDownload>) =>
        set((state) =>
          state.downloads[id] ? { downloads: { ...state.downloads, [id]: { ...state.downloads[id], ...patch } } } : {},
        );
      const anyActive = () => Object.values(get().downloads).some(({ status }) => isActive(status));
      // The service runs while a download does
      const syncService = async () => {
        if (!anyActive()) await stopDownloadService();
      };
      const lastProgress = new Map<string, { time: number; pct: number }>();
      const lastNotified = new Map<string, number>();
      // A failed or cancelled try can leave a partial file; another try starts without it
      // Not a file the same episode, downloaded again meanwhile, writes to now
      const deletePending = (files: string[]) => {
        const inUse = new Set(Object.values(get().downloads).map(({ outputFile }) => outputFile));
        for (const file of files) if (!inUse.has(file)) deleteOutputFile(file);
        set((state) => ({ pendingDeletes: state.pendingDeletes.filter((file) => !files.includes(file)) }));
        // The size was measured as the downloads left the list, while their files were still kept for Undo
        if (files.length) queryClient.invalidateQueries({ queryKey: ['downloads', 'size'] });
      };
      const discardPartialFile = (download: EpisodeDownload | undefined) => {
        if (download?.outputFile && canRetry(download.status)) deleteOutputFile(download.outputFile);
      };

      const add = (episode: Omit<EpisodeDownload, 'id' | 'status' | 'createdAt'>) => {
        const id =
          episode.uniqueId ||
          episode.episodeId ||
          `${episode.name.replace(/[^a-zA-Z0-9]/g, '_')}_E${episode.episode}_${Date.now()}`;
        const existing = get().downloads[id];
        if (existing && isActive(existing.status)) return id;
        discardPartialFile(existing);
        set((state) => ({
          downloads: { ...state.downloads, [id]: { ...episode, id, status: 'pending', createdAt: Date.now() } },
        }));
        return id;
      };

      const onStatistics = (id: string, duration: number) => (statistics: Statistics) => {
        const download = get().downloads[id];
        const run = runOf(id);
        if (!download || run?.sessionId !== statistics.getSessionId()) return;
        const currentTime = statistics.getTime() / 1000;
        const percentage = duration > 0 ? Math.min(Math.max(Math.round((currentTime / duration) * 100), 0), 100) : 0;
        const now = Date.now();
        const last = lastProgress.get(id);
        if (last && Math.abs(percentage - last.pct) < THROTTLE_PCT && now - last.time < THROTTLE_MS) return;
        lastProgress.set(id, { time: now, pct: percentage });
        const progress = {
          percentage,
          currentTime,
          totalDuration: duration,
          speed: statistics.getSpeed(),
          bitrate: statistics.getBitrate() * 1000,
          size: statistics.getSize() || (run.progress?.size ?? 0),
        };
        setRun(id, { progress });
        if (now - (lastNotified.get(id) ?? 0) < NOTIFY_MS) return;
        lastNotified.set(id, now);
        showDownloadInNotification({ ...download, progress });
      };

      const start = async (id: string) => {
        const download = get().downloads[id];
        if (!download || download.status === 'downloading') return;
        try {
          await startDownloadService(anyActive);
          // Cancelled or removed while the service started
          if (get().downloads[id]?.status !== 'pending') return void (await syncService());
          endRun(id);
          update(id, { status: 'downloading', error: undefined });
          await showDownloadInNotification(get().downloads[id]);

          let probed: Awaited<ReturnType<typeof probeStream>>;
          try {
            probed = await probeStream(download.url, download.headers);
          } catch (error) {
            // Recorded on the download, which says why; a server whose stream FFmpeg can't save is expected
            console.warn(`FFprobe failed for ${id}:`, error);
            // Not if it was cancelled or removed meanwhile
            if (get().downloads[id]?.status === 'downloading') {
              update(id, {
                status: 'failed',
                error: error instanceof Error ? error.message : 'FFprobe failed to analyze video stream',
              });
            }
            await syncService();
            return;
          }
          if (get().downloads[id]?.status !== 'downloading') return;

          const outputFile = outputPathFor(download);
          const { stream, persistent } = probed;
          const session = await FFmpegKit.executeWithArgumentsAsync(
            downloadArgs({ ...download, stream, persistent, outputFile }),
            async (completed) => {
              const returnCode = await completed.getReturnCode();
              lastProgress.delete(id);
              lastNotified.delete(id);
              endRun(id);
              if (ReturnCode.isSuccess(returnCode)) {
                const file = fsFile(outputFile);
                if (file.exists) {
                  update(id, { status: 'completed', fileSize: file.size, completedAt: Date.now() });
                  // Best effort, after the download already counts as done
                  const finished = get().downloads[id];
                  if (finished?.outputFile) {
                    saveThumbnails(
                      { ...finished, outputFile: finished.outputFile },
                      stream.duration,
                      stream.videoTracks[0],
                    )
                      .then((thumbnailsFile) => update(id, { thumbnailsFile }))
                      .catch((error) => console.warn('No seek-preview sprites for this download:', error));
                  }
                } else {
                  console.error(`❌ Output file not found: ${outputFile}`);
                  update(id, { status: 'failed', error: 'Download completed but output file not found' });
                }
              } else if (ReturnCode.isCancel(returnCode)) {
                update(id, { status: 'cancelled' });
              } else {
                // Marked failed so it can be downloaded again; left as downloading, Download would be a no-op
                update(id, { status: 'failed', error: await failureReason(completed) });
              }
              await syncService();
            },
            undefined,
            onStatistics(id, stream.duration),
          );
          // Recorded now, not on completion, so removing an unfinished download also deletes its partial file
          setRun(id, { sessionId: session.getSessionId() });
          update(id, { outputFile: relativeOutputFile(outputFile) });
        } catch (error) {
          update(id, { status: 'failed', error: error instanceof Error ? error.message : 'Unknown error' });
          await syncService();
        }
      };

      return {
        isInitialized: false,
        downloads: {},
        pendingDeletes: [],

        initialize: () => {
          initializing ??= (async () => {
            try {
              ensureDownloadsFolder(DOWNLOADS_DIR);
              // Progress comes from statistics, so FFmpeg's log lines stay native; sessions still keep them for
              // failureReason
              await FFmpegKitConfig.disableLogs();
              FFmpegKitConfig.setLogRedirectionStrategy(LogRedirectionStrategy.NEVER_PRINT_LOGS);

              // FFmpeg sessions outlive a JS reload (an OTA applied in-process, or dev), but their callbacks don't, and
              // a killed app leaves records stuck as downloading. Neither resumes, so stop the sessions and fail the
              // records: left as downloading, Download would be a no-op
              await FFmpegKit.cancel();
              const interrupted = Object.values(get().downloads).filter(({ status }) => isActive(status));
              for (const { outputFile } of interrupted) if (outputFile) deleteOutputFile(outputFile);

              const missing = findMissingDownloads(Object.values(get().downloads));
              set((state) => {
                const downloads = { ...state.downloads };
                for (const id of missing) delete downloads[id];
                for (const { id } of interrupted) {
                  downloads[id] = {
                    ...downloads[id],
                    status: 'failed',
                    error: 'Interrupted. Download it again',
                    outputFile: undefined,
                  };
                }
                return { downloads, isInitialized: true };
              });
              // Removed just before the app closed, while Undo could still have brought them back
              deletePending(get().pendingDeletes);
              return true;
            } catch (error) {
              // Tried again by the next call, such as opening Downloads
              initializing = undefined;
              console.error('❌ Downloads init failed:', error);
              return false;
            }
          })();
          return initializing;
        },

        download: async (request) => {
          const id = add(newDownload(request));
          await start(id);
          return get().downloads[id];
        },

        cancelDownload: async (id) => {
          const download = get().downloads[id];
          if (!download) return false;
          try {
            const sessionId = runOf(id)?.sessionId;
            if (sessionId) await FFmpegKit.cancel(sessionId);
            endRun(id);
            update(id, { status: 'cancelled' });
            await syncService();
            return true;
          } catch (error) {
            console.error('Cancel failed:', error);
            return false;
          }
        },

        retryDownload: async (id) => {
          const download = get().downloads[id];
          if (!canRetry(download?.status)) return;
          discardPartialFile(download);
          update(id, { status: 'pending', error: undefined, outputFile: undefined });
          await start(id);
        },

        removeDownloads: (ids) => {
          const removed = ids.flatMap((id) => get().downloads[id] ?? []);
          for (const { id, status } of removed) {
            if (!isActive(status)) continue;
            // FFmpeg would keep writing the file, and a download can't resume anyway
            const sessionId = runOf(id)?.sessionId;
            if (sessionId) {
              FFmpegKit.cancel(sessionId).catch((error) =>
                console.error(`Failed to cancel session ${sessionId}:`, error),
              );
            }
            endRun(id);
          }
          set((state) => ({
            downloads: Object.fromEntries(Object.entries(state.downloads).filter(([id]) => !ids.includes(id))),
          }));
          syncService();

          const files = removed.flatMap(({ outputFile }) => outputFile ?? []);
          set((state) => ({ pendingDeletes: [...state.pendingDeletes, ...files] }));
          let deleted = false;
          const timer = setTimeout(() => {
            deleted = true;
            deletePending(files);
          }, UNDO_WINDOW_MS);

          return () => {
            if (deleted) return;
            clearTimeout(timer);
            set((state) => ({
              pendingDeletes: state.pendingDeletes.filter((file) => !files.includes(file)),
              downloads: {
                ...state.downloads,
                ...Object.fromEntries(
                  removed
                    .filter(({ id }) => !state.downloads[id])
                    .map((download) => [
                      download.id,
                      isActive(download.status) ? { ...download, status: 'cancelled' as const } : download,
                    ]),
                ),
              },
            }));
          };
        },

        clearAll: async () => {
          const all = Object.values(get().downloads);
          await Promise.all(
            all.flatMap(({ id, status }) => {
              const sessionId = runOf(id)?.sessionId;
              if (!sessionId || status !== 'downloading') return [];
              return [
                FFmpegKit.cancel(sessionId).catch((err) =>
                  console.error(`Failed to cancel session ${sessionId}:`, err),
                ),
              ];
            }),
          );
          for (const download of all) if (download.outputFile) deleteOutputFile(download.outputFile);
          useDownloadRunStore.setState({}, true);
          set({ downloads: {} });
          await stopDownloadService();
        },
      };
    },
    {
      name: 'download-storage',
      storage: persistStorage,
      partialize: (state) => ({
        pendingDeletes: state.pendingDeletes,
        downloads: Object.fromEntries(
          Object.entries(state.downloads).map(([id, download]) => [
            id,
            { ...download, outputFile: download.outputFile || undefined },
          ]),
        ),
      }),
    },
  ),
);

// Ids and statuses only, as a string: progress ticks change neither, so selectors on it don't re-render on them
const entriesKey = (downloads: Record<string, EpisodeDownload>) =>
  JSON.stringify(Object.values(downloads).map(({ id, status }) => [id, status]));

/** Every download's id and status, for lists of them */
export const useDownloadEntries = () => {
  const key = useDownloadStore((state) => entriesKey(state.downloads));
  return useMemo(() => (JSON.parse(key) as [string, DownloadStatus][]).map(([id, status]) => ({ id, status })), [key]);
};

/** The downloads by show (model.ts's groupDownloads); progress ticks don't change them */
export const useDownloadGroups = (): DownloadGroup[] => {
  const key = useDownloadStore((state) => JSON.stringify(groupDownloads(Object.values(state.downloads))));
  return useMemo(() => JSON.parse(key) as DownloadGroup[], [key]);
};

export const useHasActiveDownloads = () =>
  useDownloadStore((state) => Object.values(state.downloads).some(({ status }) => isActive(status)));

export const useRemainingDownloadsCount = () =>
  useDownloadStore((state) => Object.values(state.downloads).filter(({ status }) => isActive(status)).length);

/** A finished download's file as a file:// URI, encoded, as players and content URIs expect */
export const downloadedFileUri = (download: EpisodeDownload | undefined) =>
  download?.status === 'completed' && download.outputFile ? fileUri(resolveOutputFile(download.outputFile)) : undefined;

export const useDownloadedFileUri = (uniqueId: string | undefined) =>
  useDownloadStore((state) => (uniqueId ? downloadedFileUri(state.downloads[uniqueId]) : undefined));

export const useDownloadedThumbnailsUri = (uniqueId: string | undefined) =>
  useDownloadStore((state) => {
    const thumbnailsFile = uniqueId ? state.downloads[uniqueId]?.thumbnailsFile : undefined;
    return thumbnailsFile ? fileUri(resolveOutputFile(thumbnailsFile)) : undefined;
  });

/**
 * With "Downloaded only" on, a test for whether a title has a finished download; null when it's off.
 * Downloads made before they carried a show id fall back to matching the title.
 */
export const useDownloadedOnlyFilter = () => {
  const enabled = usePreferencesStore((state) => state.downloadedOnly);
  // A string, so finishing more episodes of an already-downloaded show doesn't re-render
  const keys = useDownloadStore((state) =>
    enabled
      ? [
          ...new Set(
            Object.values(state.downloads)
              .filter(({ status }) => status === 'completed')
              .map(({ showId, showName }) => (showId ? `id:${showId}` : `title:${showName?.toLowerCase() ?? ''}`)),
          ),
        ]
          .sort()
          .join('\n')
      : '',
  );
  return useMemo(() => {
    if (!enabled) return null;
    const downloaded = new Set(keys.split('\n'));
    // Titles ignore case: providers often give the show's name in capitals
    return (id: string, title?: string) =>
      downloaded.has(`id:${id}`) || (!!title && downloaded.has(`title:${title.toLowerCase()}`));
  }, [enabled, keys]);
};

/**
 * What the downloads folder takes on disk, leftovers included; measured on each visit and whenever a download is
 * added, removed or changes status (finishing writes the file, cancelling and removing delete it)
 */
export const useDownloadsSize = () => {
  const isInitialized = useDownloadStore((state) => state.isInitialized);
  const statusKey = useDownloadStore((state) => entriesKey(state.downloads));
  const { data } = useQuery({
    queryKey: ['downloads', 'size', statusKey],
    networkMode: 'always',
    queryFn: () => fsDirectory(DOWNLOADS_DIR).size ?? 0,
    enabled: isInitialized,
    // Sprites written after a download completes change it without a new key
    staleTime: 0,
    refetchOnMount: 'always',
    placeholderData: keepPreviousData,
  });
  return data;
};
