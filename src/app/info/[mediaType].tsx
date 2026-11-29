import React from 'react';
import { InfoHeader, InfoRecommendations } from '@/features/info/components/InfoHeader';
import { InfoPage } from '@/features/info/components/InfoPage';
import { InfoTopBar } from '@/features/info/components/InfoTopBar';
import Chapters from '@/features/info/components/Chapters';
import { usePageScroll } from '@/features/info/hooks/pageScroll';
import { ThemedView } from '@/components/ui/ui-primitives';
import { MediaType } from '@/constants/types';
import { useShowParams } from '@/utils/routes';
import { isTV } from '@/utils/tv';

const Info = () => {
  const { mediaType } = useShowParams();
  const scroll = usePageScroll();

  return (
    <ThemedView testID="info-screen" useSafeArea focusable={isTV ? false : undefined}>
      <InfoTopBar scroll={scroll}>
        {mediaType === MediaType.MANGA ? (
          <Chapters
            header={
              <>
                <InfoHeader />
                <InfoRecommendations />
              </>
            }
            scroll={scroll}
          />
        ) : (
          <InfoPage scroll={scroll} />
        )}
      </InfoTopBar>
    </ThemedView>
  );
};

export default Info;
