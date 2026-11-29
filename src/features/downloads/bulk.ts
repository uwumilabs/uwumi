import { episodeTarget, fetchEpisodeServers, fetchServerSources, type PlayableSource } from '@/api/watchQueries';
import { lastServerKey, useLastServerStore } from '@/stores/useLastServerStore';
import { useProviderSelectionStore } from '@/stores/useProviderStore';
import { episodeSeason, type EpisodeContext, type EpisodeItem } from '@/utils/episodes';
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

/** One episode's sources, from the server that played last on this provider, else the first that answers */
const sourcesFor = async (episode: EpisodeItem, context: EpisodeContext) => {
  const target = episodeTarget({
    mediaType: context.mediaType,
    provider: context.provider,
    episodeId: episode.id ?? '',
    mediaId: context.mediaId,
    dub: useProviderSelectionStore.getState().dub,
  });
  const servers = await fetchEpisodeServers(target);
  const remembered = useLastServerStore.getState().servers[lastServerKey(context.mediaType, context.provider)];
  const ordered = [...servers].sort((a, b) => Number(b.name === remembered) - Number(a.name === remembered));
  for (const server of ordered) {
    try {
      return await fetchServerSources(target, server);
    } catch {
      // The next server
    }
  }
  return undefined;
};

export interface BulkDownloadResult {
  started: number;
  /** Episodes no server had sources for, or that aren't on the provider */
  failed: EpisodeItem[];
}

/**
 * Downloads several episodes without asking for each one's server and quality: the server that played last, else the
 * first that answers, and its best quality. One after another, as the download queue runs them anyway.
 */
export const downloadEpisodes = async (
  episodes: EpisodeItem[],
  context: EpisodeContext,
  showName?: string,
): Promise<BulkDownloadResult> => {
  const { downloads, download } = useDownloadStore.getState();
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
      const source = await sourcesFor(episode, context);
      const best = source && bestSource(source);
      if (!source || !best) {
        result.failed.push(episode);
        continue;
      }
      const season = episodeSeason(episode);
      const started = await download({ episode, context, showName, season, url: best.url, source });
      if (started?.status === 'failed') result.failed.push(episode);
      else result.started++;
    } catch {
      result.failed.push(episode);
    }
  }
  return result;
};
