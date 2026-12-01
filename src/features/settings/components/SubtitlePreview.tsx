import { useState } from 'react';
import { View } from 'react-native';
import { useVideoPlayer, VideoView } from 'react-native-video';
import { CACHE_DIR, fsFile } from '@/lib/files';
import { useSubtitleStyle } from '@/stores/usePlayerSettingsStore';
import { subtitlesTheme } from '@/utils/subtitleStyle';

// 2 s, 16:9, a light half and a dark half, so the style shows over both
const CLIP = require('../../../../assets/videos/subtitle-preview.mp4');

const CUES = 'WEBVTT\n\n00:00.000 --> 00:02.000\nThis is how subtitles will look\n';

// react-native-video reads subtitle files only from a URI
const writeCueFile = () => {
  const file = fsFile(`${CACHE_DIR}/subtitle-preview.vtt`);
  if (!file.exists) file.create();
  file.writeSync(CUES);
  return file.uri;
};

const RADIUS = 12;

/** The style drawn by the player's own subtitle renderer, over the paused clip */
export const SubtitlePreview = () => {
  const style = useSubtitleStyle();
  const [cueUri] = useState(writeCueFile);
  const player = useVideoPlayer(
    { uri: CLIP, externalSubtitles: [{ uri: cueUri, label: 'Preview', language: 'en', type: 'vtt' }] },
    (video) => {
      video.muted = true;
      video.mixAudioMode = 'mixWithOthers';
      // Android doesn't turn a subtitle file on by itself. Setup runs as loading starts, so this can't miss the load
      // the way a useEvent would for a file this small
      const showCue = () => {
        const [track] = video.getAvailableTextTracks();
        if (track && !track.selected) video.selectTextTrack(track);
      };
      if (video.status === 'readyToPlay') showCue();
      video.addEventListener('onLoad', showCue);
    },
  );

  return (
    <View
      testID="subtitle-style-preview"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: RADIUS, overflow: 'hidden' }}>
      <VideoView
        player={player}
        style={{ flex: 1 }}
        resizeMode="cover"
        keepScreenAwake={false}
        // Android's default SurfaceView ignores the rounded corners
        surfaceType="texture"
        subtitleStyle={subtitlesTheme(style)}
      />
    </View>
  );
};
