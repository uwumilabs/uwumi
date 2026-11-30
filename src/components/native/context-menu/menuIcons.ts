import type { ImageSourcePropType } from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';

/** The icons a card's menu actions can show: SF Symbols on iOS, Material Symbols (vector XML) on Android */
export const MENU_ICONS = {
  play: { ios: 'play.fill', android: require('../../../../assets/icons/play_arrow.xml') },
  info: { ios: 'info.circle', android: require('../../../../assets/icons/info.xml') },
  check: { ios: 'checkmark', android: require('../../../../assets/icons/check.xml') },
  delete: { ios: 'trash', android: require('../../../../assets/icons/delete.xml') },
  open: { ios: 'arrow.up.forward.app', android: require('../../../../assets/icons/open_in_new.xml') },
  retry: { ios: 'arrow.clockwise', android: require('../../../../assets/icons/refresh.xml') },
  cancel: { ios: 'xmark', android: require('../../../../assets/icons/close.xml') },
  more: { ios: 'ellipsis', android: require('../../../../assets/icons/more_vert.xml') },
} satisfies Record<string, { ios: SFSymbol; android: ImageSourcePropType }>;

export type MenuIcon = keyof typeof MENU_ICONS;
