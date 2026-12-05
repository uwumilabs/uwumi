import { useInfoParams } from '@/utils/routes';
import { useFavoriteToggle } from '@/stores/useFavoriteStore';
import { useShownTitle } from '@/api/infoQueries';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { shareMedia } from '@/lib/share';
import { isTV } from '@/utils/tv';

/** The info screen's header actions, which each platform's bar renders (tests select on the labels) */
export const useInfoActions = () => {
  const { mediaType, type, id } = useInfoParams();
  const { title, image } = useShownTitle();
  const activeColor = useCurrentTheme().default;
  const { isFavorited, toggle: toggleFavorite } = useFavoriteToggle({ id, type, mediaType, title, image });

  return {
    // Android TV has no share targets
    share: isTV ? undefined : { label: 'Share', onPress: () => shareMedia({ mediaType, id, type, title }) },
    favorite: {
      active: isFavorited,
      label: isFavorited ? 'Remove from favorites' : 'Add to favorites',
      tint: isFavorited ? activeColor : undefined,
      onPress: toggleFavorite,
    },
  };
};
