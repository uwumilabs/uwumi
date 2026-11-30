import { episodeTarget, fetchEpisodeServers, fetchServerSources, type PlayableSource } from '@/api/watchQueries';
import { lastServerKey, useLastServerStore } from '@/stores/useLastServerStore';
import { useProviderSelectionStore } from '@/stores/useProviderStore';
import { episodeSeason, type EpisodeContext, type EpisodeItem } from '@/utils/episodes';
import type { EpisodeDownload } from './model';
import { useDownloadStore } from './stores/useDownloadStore';

// "1080p" → 1080; "auto", "default" (an HLS master playlist with every quality) rank above any single one
const qualityRank = (quality?: string) => {
  if (!quality || /auto|default|backup/i.test(quality)) return quality && !/backup/i.test(quality) ? 10_000 : 0;
  const pixels = parseInt(quality, 10);
  return Number.isNaN(pixels) ? 1 : pixels;
};

/** The source a download would pick by hand: the best quality there is */
const bestSource = (source: PlayableSource) =>
  [...source.sources].filter(({ url }) => !!url).sort((a, b) => qualityRank(b.quality) - qualityRank(a.quality))[0];

interface Show {
  name?: string;
  image?: string;
}

/**
 * Downloads one episode from the first server whose stream FFmpeg can save: the server that played last on this
 * provider first, `avoid` (one that just failed) last. A server whose sources or probe fail is skipped for the next,
 * as some (megaplay-hd) serve segments FFmpeg reads as pictures. `dub` defaults to the provider's setting. Resolves
 * with the last try's download.
 */
export const downloadEpisode = async (
  episode: EpisodeItem,
  context: EpisodeContext,
  show: Show,
  { avoid, dub = useProviderSelectionStore.getState().dub }: { avoid?: string; dub?: boolean } = {},
): Promise<EpisodeDownload | undefined> => {
  const target = episodeTarget({
    mediaType: context.mediaType,
    provider: context.provider,
    episodeId: episode.id ?? '',
    mediaId: context.mediaId,
    dub,
  });
  const servers = await fetchEpisodeServers(target);
  const remembered = useLastServerStore.getState().servers[lastServerKey(context.mediaType, context.provider)];
  const rank = (name: string) => (name === avoid ? 1 : name === remembered ? -1 : 0);
  const ordered = [...servers].sort((a, b) => rank(a.name) - rank(b.name));
  let last: EpisodeDownload | undefined;
  for (const server of ordered) {
    let source: PlayableSource;
    try {
      source = await fetchServerSources(target, server);
    } catch {
      continue;
    }
    const best = bestSource(source);
    if (!best) continue;
    last = await useDownloadStore.getState().download({
      episode,
      context,
      showName: show.name,
      showImage: show.image,
      season: episodeSeason(episode),
      url: best.url,
      source,
      server: server.name,
    });
    if (last?.status !== 'failed') return last;
  }
  return last;
};

export interface BulkDownloadResult {
  started: number;
  /** Episodes no server had sources for, or that aren't on the provider */
  failed: EpisodeItem[];
}

/**
 * Downloads several episodes without asking for each one's server and quality (downloadEpisode's server, its best
 * quality), one after another, as the download queue runs them anyway.
 */
export const downloadEpisodes = async (
  episodes: EpisodeItem[],
  context: EpisodeContext,
  show: Show,
): Promise<BulkDownloadResult> => {
  const { downloads } = useDownloadStore.getState();
  const result: BulkDownloadResult = { started: 0, failed: [] };
  for (const episode of episodes) {
    // Already downloaded or on its way
    const existing = episode.uniqueId ? downloads[episode.uniqueId]?.status : undefined;
    if (existing && existing !== 'failed' && existing !== 'cancelled') continue;
    if (!episode.id) {
      result.failed.push(episode);
      continue;
    }
    try {
      const started = await downloadEpisode(episode, context, show);
      if (!started || started.status === 'failed') result.failed.push(episode);
      else result.started++;
    } catch {
      result.failed.push(episode);
    }
  }
  return result;
};

/**
 * Tries a failed or cancelled download again with fresh sources, since its saved link may have expired: another
 * server first when its own couldn't be downloaded. Downloads made before they kept their episode and show retry
 * their saved link.
 */
export const redownload = async (id: string) => {
  const { downloads, retryDownload } = useDownloadStore.getState();
  const record = downloads[id];
  const params = record?.watchParams;
  if (!record || !params?.episodeId) return retryDownload(id);
  const episode = {
    id: params.episodeId,
    uniqueId: record.uniqueId ?? params.uniqueId,
    number: record.episode,
    title: record.name,
    image: params.poster,
    isDubbed: params.isDubbed === 'true',
    season: record.season,
  } as EpisodeItem;
  const context: EpisodeContext = {
    mediaType: params.mediaType,
    provider: params.provider,
    id: params.id,
    mediaId: params.mediaId,
    type: params.type,
  };
  const unsupported = /try another server/i.test(record.error ?? '');
  try {
    await downloadEpisode(
      episode,
      context,
      { name: record.showName, image: record.showImage },
      { avoid: unsupported ? record.server : undefined, dub: params.isDubbed === 'true' },
    );
  } catch {
    // No servers (offline, or the provider failed): the saved link is all there is
    await retryDownload(id);
  }
};
