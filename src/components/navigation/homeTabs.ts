import { Platform, type ImageSourcePropType } from 'react-native';

/**
 * What the phone's native tab bar takes above the bottom safe area: Material's 80 dp navigation bar, or iOS's floating
 * bar with its margin. It takes every touch over its area, so toasts sit above it.
 */
export const TAB_BAR_HEIGHT = Platform.select({ ios: 54, default: 80 });

/** The home tabs, for the phone tab bar and the TV rail */
export const TABS: {
  name: string;
  href: '/' | '/manga' | '/movies' | '/more';
  label: string;
  icon: ImageSourcePropType;
  testID: string;
}[] = [
  { name: 'index', href: '/', label: 'Anime', icon: require('../../../assets/images/anime.png'), testID: 'tab-anime' },
  {
    name: 'manga',
    href: '/manga',
    label: 'Manga',
    icon: require('../../../assets/images/manga.png'),
    testID: 'tab-manga',
  },
  {
    name: 'movies',
    href: '/movies',
    label: 'Movies',
    icon: require('../../../assets/images/movies.png'),
    testID: 'tab-movies',
  },
  { name: 'more', href: '/more', label: 'More', icon: require('../../../assets/images/more.png'), testID: 'tab-more' },
];
