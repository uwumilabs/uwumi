import { InfoHeader, InfoRecommendations } from '@/features/info/components/InfoHeader';
import { InfoTopBar } from '@/features/info/components/InfoTopBar';
import { useShowParams } from '@/utils/routes';
import { EpisodeList } from '@/features/info/components/EpisodeList';
import { ThemedView } from '@/components/ui/ui-primitives';
import React from 'react';
import { MediaType } from '@/constants/types';
import { isTV } from '@/utils/tv';
import Chapters from '@/features/info/components/Chapters';
import { usePageScroll } from '@/features/info/hooks/pageScroll';

const Info = () => {
  const { mediaType } = useShowParams();
  const scroll = usePageScroll();

  // Episodes scroll in their own window inside the page, with "More like this" after it. Manga chapters are still
  // one scrolling list with everything above it as its header.
  const isManga = mediaType === MediaType.MANGA;
  const header = <InfoHeader withRecommendations={isManga} />;

  return (
    <ThemedView testID="info-screen" useSafeArea focusable={isTV ? false : undefined}>
      <InfoTopBar scroll={scroll}>
        {isManga ? (
          <Chapters header={header} scroll={scroll} />
        ) : (
          <EpisodeList header={header} footer={<InfoRecommendations />} scroll={scroll} />
        )}
      </InfoTopBar>
    </ThemedView>
  );
};

export default Info;
