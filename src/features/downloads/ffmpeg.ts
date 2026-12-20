import { FFprobeKit, Level, ReturnCode, type FFmpegSession } from 'react-native-ffmpeg-kit';
import { subtitleLanguageCode } from '@/utils/subtitles';
import type { ExternalSubtitle } from './model';

/** What FFprobe found in a stream, as much as the download needs */
export interface StreamInfo {
  duration: number;
  isHls: boolean;
  videoTracks: { codecs?: string; width?: number; height?: number }[];
  audioCodecs: string[];
  /** The text subtitles, by their place among the input's subtitles */
  textTracks: { index: number; language?: string }[];
}

const IMAGE_CODECS = new Set(['png', 'mjpeg', 'gif', 'webp', 'bmp']);
// MP4's mov_text takes only text subtitles: FFmpeg fails the whole download on a picture one (a Blu-ray rip's PGS,
// "Subtitle encoding currently only possible from text to text or bitmap to bitmap"), so those stay out
const TEXT_SUBTITLE_CODECS = new Set([
  'subrip',
  'ass',
  'ssa',
  'webvtt',
  'mov_text',
  'text',
  'microdvd',
  'subviewer',
  'subviewer1',
  'sami',
  'mpl2',
  'pjs',
  'realtext',
  'stl',
  'vplayer',
  'jacosub',
]);

const headerString = (headers?: Record<string, string>) =>
  headers && Object.keys(headers).length > 0
    ? Object.entries(headers)
        .map(([k, v]) => `${k}: ${v}`)
        .join('\r\n') + '\r\n'
    : undefined;

const probe = async (url: string, headers: Record<string, string> | undefined, persistent: boolean) => {
  const args: string[] = ['-allowed_extensions', 'ALL'];
  if (!persistent) args.push('-http_persistent', '0');
  const header = headerString(headers);
  if (header) args.push('-headers', header);
  args.push('-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', url);
  const session = await FFprobeKit.executeWithArguments(args);
  const returnCode = await session.getReturnCode();

  if (!ReturnCode.isSuccess(returnCode)) {
    const output = await session.getOutput();
    const logs = await session.getAllLogsAsString();
    console.error('[FFprobe] returnCode:', returnCode?.getValue(), '\noutput:', output, '\nlogs:', logs);
    throw new Error(
      `FFprobe exited with code ${returnCode?.getValue()}: ${logs?.slice(0, 300) || output?.slice(0, 300)}`,
    );
  }

  // getOutput() mixes in what the decoders log, which can land inside the JSON (h264's "non-existing SPS");
  // ffprobe prints the JSON itself at the STDERR level
  const output = (await session.getAllLogs())
    .filter((log) => log.getLevel() === Level.AV_LOG_STDERR)
    .map((log) => log.getMessage())
    .join('');
  const info = JSON.parse(output);

  const videoTracks: StreamInfo['videoTracks'] = [];
  const audioCodecs: StreamInfo['audioCodecs'] = [];
  const textTracks: StreamInfo['textTracks'] = [];
  let subtitles = 0;
  info.streams?.forEach((stream: any) => {
    if (stream.codec_type === 'video') {
      videoTracks.push({ codecs: stream.codec_name, width: stream.width, height: stream.height });
    } else if (stream.codec_type === 'audio') {
      audioCodecs.push(stream.codec_name ?? '');
    } else if (stream.codec_type === 'subtitle') {
      if (TEXT_SUBTITLE_CODECS.has(stream.codec_name))
        textTracks.push({ index: subtitles, language: stream.tags?.language || 'und' });
      subtitles += 1;
    }
  });

  return {
    duration: info.format?.duration ? parseFloat(info.format.duration) : 0,
    isHls: String(info.format?.format_name ?? '')
      .split(',')
      .includes('hls'),
    videoTracks,
    audioCodecs,
    textTracks,
  } satisfies StreamInfo;
};

/**
 * What the stream holds, and whether FFmpeg needs a fresh connection per request. Throws a message fit to show when
 * there's nothing it can save.
 */
export const probeStream = async (url: string, headers?: Record<string, string>) => {
  // Some CDNs (NetflixMirror's) answer only the first request on a reused connection, so FFmpeg loads one
  // audio playlist and no video; those get a fresh connection per request
  let persistent = true;
  let stream = await probe(url, headers, persistent);
  if (!stream.videoTracks.length) {
    persistent = false;
    stream = await probe(url, headers, persistent);
  }
  if (!stream.videoTracks.length)
    throw new Error("Couldn't load this quality's video. Try again, or another quality or server");
  // Some servers (megaplay-hd) put a 1×1 PNG before each HLS segment's MPEG-TS data. Players resync past
  // it, but FFmpeg 6 takes the segments for pictures, so there's no audio or real video to save
  if (stream.isHls && stream.videoTracks.every(({ codecs }) => IMAGE_CODECS.has(codecs ?? '')))
    throw new Error("This server's stream can't be downloaded. Try another server");
  return { stream, persistent };
};

/** The FFmpeg arguments that save every track: the video and audio copied, subtitles as switchable mov_text */
export const downloadArgs = ({
  url,
  headers,
  externalSubtitles,
  stream,
  persistent,
  outputFile,
}: {
  url: string;
  headers?: Record<string, string>;
  externalSubtitles?: ExternalSubtitle[];
  stream: StreamInfo;
  persistent: boolean;
  outputFile: string;
}) => {
  const header = headerString(headers);
  const external = externalSubtitles ?? [];
  const args: string[] = [];
  // HLS demuxer options. FFmpeg rejects them for a direct file ("Option allowed_extensions not found")
  if (stream.isHls) {
    // Providers disguise HLS segments with fake extensions (.jpg/.js); allow them all
    args.push('-allowed_extensions', 'ALL');
    if (!persistent) args.push('-http_persistent', '0');
  }
  if (header) args.push('-headers', header);
  args.push('-i', url);
  // External subtitles come from the same CDN, which needs the same headers
  external.forEach((sub) => {
    if (header) args.push('-headers', header);
    args.push('-i', sub.uri);
  });

  args.push('-map', '0:v:0', '-map', '0:a');
  stream.textTracks.forEach(({ index }) => args.push('-map', `0:s:${index}`));
  // `?`: a subtitle file may hold no subtitles
  external.forEach((_, index) => args.push('-map', `${index + 1}:s?`));
  args.push('-c:v', 'copy', '-c:a', 'copy', '-c:s', 'mov_text');
  // FFmpeg labels copied HEVC `hev1`, which AVPlayer refuses; it plays `hvc1` (a label: the video isn't touched)
  if (stream.videoTracks[0]?.codecs === 'hevc') args.push('-tag:v', 'hvc1');
  // Only AAC takes the filter: on MP3 (Tears of Steel's .mov) FFmpeg fails the whole download
  stream.audioCodecs.forEach((codec, index) => {
    if (codec === 'aac') args.push(`-bsf:a:${index}`, 'aac_adtstoasc');
  });

  // FFmpeg 6.0 writes the source's own subtitles as "und" once converted to mov_text (players then list
  // "Track 1, 2"), so give them the languages the probe read
  stream.textTracks.forEach((track, index) => {
    const code = subtitleLanguageCode(track.language);
    if (code && code !== 'und') args.push(`-metadata:s:s:${index}`, `language=${code}`);
  });

  // Players that start on the default track get the English one
  const codes = external.map((sub) => subtitleLanguageCode(sub.language));
  const defaultIndex = Math.max(codes.indexOf('eng'), 0);
  external.forEach((sub, index) => {
    const streamIndex = stream.textTracks.length + index;
    if (codes[index]) args.push(`-metadata:s:s:${streamIndex}`, `language=${codes[index]}`);
    // Arguments go to FFmpeg as they are, so a title with spaces needs no quotes
    if (sub.title) args.push(`-metadata:s:s:${streamIndex}`, `title=${sub.title}`);
    args.push(`-disposition:s:${streamIndex}`, index === defaultIndex ? 'default' : '0');
  });

  args.push('-threads', '4', '-y', outputFile);
  return args;
};

export const failureReason = async (session: FFmpegSession) => {
  const returnCode = await session.getReturnCode();
  const logs = (await session.getAllLogsAsString()) ?? '';
  console.error(`[FFmpeg] failed with code ${returnCode?.getValue()}:\n${logs.slice(-1500)}`);
  // The log opens with FFmpeg's banner; why it stopped is at the end
  const reason = logs
    .split('\n')
    .reverse()
    .find((line) => /error|invalid|no streams|failed|forbidden|not found/i.test(line))
    ?.trim();
  return reason || `FFmpeg failed with code ${returnCode?.getValue()}`;
};
