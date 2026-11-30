import type { MediaType } from '@/constants/types';
import { formatBytes, formatTime } from '@/utils/format';
import { seasonEpisodeLabel } from '@/utils/episodes';
import { isMovieType } from '@/utils/media';
import type { WatchParams } from '@/utils/routes';

export interface DownloadProgress {
  percentage: number;
  currentTime: number;
  totalDuration: number;
  /** FFmpeg's speed: seconds of video handled per second (9.6 = 9.6×), not a byte rate */
  speed: number;
  /** The stream's bits per second */
  bitrate: number;
  size: number;
}

/** Bytes downloaded per second: the stream's byte rate times how much faster than real time FFmpeg runs */
const downloadBytesPerSecond = ({ speed, bitrate }: Pick<DownloadProgress, 'speed' | 'bitrate'>) =>
  speed > 0 && bitrate > 0 ? (bitrate / 8) * speed : 0;

/** A subtitle file the provider sends beside the stream, saved into the download */
export interface ExternalSubtitle {
  uri: string;
  title?: string;
  /** An ISO 639-2 code (`subtitleLanguageCode`) */
  language?: string;
}

export type DownloadStatus = 'pending' | 'downloading' | 'completed' | 'failed' | 'cancelled';

export interface EpisodeDownload {
  id: string;
  url: string;
  headers?: Record<string, string>;
  name: string;
  showName?: string;
  /** The show's poster, for its group on the Downloads screen; missing on downloads made before it */
  showImage?: string;
  /** The info screen's id and media type, for "Downloaded only"; missing on downloads made before them */
  showId?: string;
  mediaType?: MediaType;
  /** The /watch route's params, to play it from Downloads; missing on downloads made before them */
  watchParams?: WatchParams;
  episode: number;
  season?: number;
  /** The episode's, which the download is saved under */
  uniqueId?: string;
  /** The server it came from, so trying again can start with another; missing on downloads made before it */
  server?: string;
  episodeId?: string;
  externalSubtitles?: ExternalSubtitle[];
  /** The provider's seek-preview sprite list, copied beside the file once it's downloaded */
  thumbnailsVtt?: string;
  /** The saved sprite list, relative to the downloads folder like `outputFile` */
  thumbnailsFile?: string;
  status: DownloadStatus;
  outputFile?: string;
  fileSize?: number;
  error?: string;
  createdAt: number;
  completedAt?: number;
}

/**
 * A running download's live state, apart from its saved record: progress changes several times a second, and saving
 * or re-reading the whole list on each change was the cost. Kept in memory only (useDownloadRunStore).
 */
export interface DownloadRun {
  /** The FFmpeg session, once it runs */
  sessionId?: number;
  progress?: DownloadProgress;
}

/** What a download's progress reads from: its status and its run's progress */
type ProgressSource = Pick<EpisodeDownload, 'status'> & Pick<DownloadRun, 'progress'>;

/** Running or queued: restarting the app would stop it */
export const isActive = (status?: DownloadStatus) => status === 'downloading' || status === 'pending';

/** Ended without a file, so it can start again from its saved link */
export const canRetry = (status?: DownloadStatus) => status === 'failed' || status === 'cancelled';

/** The Downloads screen's groups: cancelled downloads go with the failed ones */
export type DownloadSection = 'downloading' | 'pending' | 'completed' | 'failed';

export const downloadSection = (status: DownloadStatus): DownloadSection => (canRetry(status) ? 'failed' : status);

/** Started, with nothing downloaded yet: the stream is being probed, or FFmpeg hasn't reported */
export const isPreparing = (download?: ProgressSource) =>
  download?.status === 'downloading' && !download.progress?.currentTime;

export const PREPARING_TEXT = 'Getting ready…';

const DOT = ' · ';

/** How long until it finishes, from how much video is left and how much faster than real time FFmpeg runs */
const timeLeftText = ({ currentTime, totalDuration, speed }: DownloadProgress) => {
  if (!(speed > 0) || !(totalDuration > currentTime)) return undefined;
  const minutes = Math.ceil((totalDuration - currentTime) / speed / 60);
  return minutes < 60 ? `${minutes} min left` : `${Math.floor(minutes / 60)} h ${minutes % 60} min left`;
};

/**
 * A download's progress in words: `caption` (percent, speed and time left, or "Getting ready…") and `detail` (how
 * much of the video)
 */
export const downloadProgressText = (
  download?: ProgressSource,
): { preparing: boolean; caption: string; detail?: string } => {
  if (isPreparing(download)) return { preparing: true, caption: PREPARING_TEXT };
  const progress = download?.progress;
  const bytesPerSecond = progress ? downloadBytesPerSecond(progress) : 0;
  return {
    preparing: false,
    caption: [
      `${Math.round(progress?.percentage ?? 0)}%`,
      bytesPerSecond ? `${formatBytes(bytesPerSecond, 1)}/s` : undefined,
      progress && timeLeftText(progress),
    ]
      .filter(Boolean)
      .join(DOT),
    detail:
      progress?.currentTime && progress.totalDuration
        ? `${formatTime(progress.currentTime)} / ${formatTime(progress.totalDuration)}`
        : undefined,
  };
};

/**
 * What a download is called. A film has one episode with no number worth showing, and its episode title is a
 * placeholder (AniDB calls every film's "Complete Movie"), so it goes by the film's own title.
 */
export const downloadLabels = (
  download: Partial<Pick<EpisodeDownload, 'name' | 'showName' | 'season' | 'episode' | 'watchParams'>>,
): { title: string; show?: string; number?: string } =>
  isMovieType(download.watchParams?.type)
    ? { title: download.showName || download.name || '' }
    : {
        title: download.name ?? '',
        show: download.showName,
        number: seasonEpisodeLabel(download.season, download.episode),
      };

/** "412 MB", "1.2 GB": whole megabytes, gigabytes to one place, as the phone's storage screen shows them */
export const downloadSize = (bytes: number) => formatBytes(bytes, bytes >= 1e9 ? 1 : 0);

/** A row's title under its show: "S5 E14 · Ozymandias", "1176 · Title", "Episode 1176"; a film goes by its own title */
export const downloadRowTitle = (
  download: Partial<Pick<EpisodeDownload, 'name' | 'showName' | 'season' | 'episode' | 'watchParams'>>,
) => {
  if (isMovieType(download.watchParams?.type)) return download.showName || download.name || 'Movie';
  const name = download.name?.trim();
  const titled = !!name && !/^episode\s*\d+$/i.test(name);
  if (download.season) return `S${download.season} E${download.episode}${titled ? `${DOT}${name}` : ''}`;
  return titled ? `${download.episode}${DOT}${name}` : `Episode ${download.episode}`;
};

/** Why a download stopped, in words; FFmpeg's own line stays in the log */
export const downloadFailureText = ({ status, error = '' }: Pick<EpisodeDownload, 'status' | 'error'>) => {
  if (status === 'cancelled') return 'Cancelled';
  if (/interrupted/i.test(error)) return 'Interrupted';
  if (/try another server/i.test(error)) return 'Can’t download from this server';
  if (/output file|no space|disk full/i.test(error)) return 'Couldn’t save the file';
  if (/\b40[13]\b|forbidden|unauthori[sz]ed/i.test(error)) return 'The server refused the download';
  if (/\b404\b|not found/i.test(error)) return 'The video is gone from the server';
  if (/time[d ]?out|connection|network|resolve|refused|reset|i\/o error|end of file/i.test(error)) {
    return 'The server stopped answering';
  }
  return 'Couldn’t download it';
};

/** A show's downloads on the Downloads screen, with what its header says */
export interface DownloadGroup {
  key: string;
  title: string;
  image?: string;
  /** The show's info page; downloads made before they carried the show's id have none */
  info?: { id: string; mediaType: MediaType; type?: WatchParams['type']; title: string; image?: string };
  /** In the show's order */
  ids: string[];
  /** "3 episodes · 1.2 GB": the episodes listed and the space the finished ones take */
  summary: string;
}

const OTHER_GROUP = 'other';

const groupKey = ({ showId, mediaType, showName }: EpisodeDownload) =>
  showId && mediaType ? `${mediaType}:${showId}` : showName ? `title:${showName.toLowerCase()}` : OTHER_GROUP;

/**
 * Downloads by show, the one added to most recently first; those made before downloads carried their show go last,
 * under "Other"
 */
export const groupDownloads = (downloads: EpisodeDownload[]): DownloadGroup[] => {
  const groups = new Map<string, EpisodeDownload[]>();
  for (const download of downloads) {
    const key = groupKey(download);
    groups.set(key, [...(groups.get(key) ?? []), download]);
  }
  const latest = (items: EpisodeDownload[]) => Math.max(...items.map(({ createdAt }) => createdAt));
  return [...groups.entries()]
    .sort(([a, x], [b, y]) => Number(a === OTHER_GROUP) - Number(b === OTHER_GROUP) || latest(y) - latest(x))
    .map(([key, items]) => {
      const sorted = [...items].sort((a, b) => (a.season ?? 0) - (b.season ?? 0) || a.episode - b.episode);
      const first = sorted[0];
      const title = key === OTHER_GROUP ? 'Other' : first.showName || first.name;
      const image = sorted.find(({ showImage }) => showImage)?.showImage ?? first.watchParams?.poster;
      const size = sorted.reduce(
        (sum, { status, fileSize }) => sum + (status === 'completed' ? (fileSize ?? 0) : 0),
        0,
      );
      const isMovie = isMovieType(first.watchParams?.type);
      const count = isMovie ? 'Movie' : `${sorted.length} episode${sorted.length === 1 ? '' : 's'}`;
      return {
        key,
        title,
        image,
        info:
          first.showId && first.mediaType
            ? { id: first.showId, mediaType: first.mediaType, type: first.watchParams?.type, title, image }
            : undefined,
        ids: sorted.map(({ id }) => id),
        summary: [count, size ? downloadSize(size) : undefined].filter(Boolean).join(DOT),
      };
    });
};
