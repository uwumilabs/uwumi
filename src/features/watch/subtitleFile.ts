import { File as FsFile } from 'expo-file-system';
import { CACHE_DIR, ensureDirectory } from '@/lib/files';
import { srtToVtt, subtitleFormat } from '@/utils/subtitles';
import type { SubtitleTrack } from '@/constants/types';

/** A subtitle file the viewer picked, as a track the player reads: a SubRip file becomes a WebVTT copy in the cache */
export const pickedSubtitleTrack = async ({ name, uri }: { name: string; uri: string }): Promise<SubtitleTrack> => {
  const format = subtitleFormat(name);
  if (format !== 'srt') return { title: name, format, uri };
  const vtt = new FsFile(ensureDirectory(`${CACHE_DIR}/subtitles`), `${name.replace(/\.srt$/i, '')}.vtt`);
  if (vtt.exists) vtt.delete();
  vtt.create();
  vtt.writeSync(srtToVtt(await new FsFile(uri).text()));
  return { title: name, format: 'vtt', uri: vtt.uri };
};
