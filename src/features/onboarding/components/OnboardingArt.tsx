import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from 'react-native-reanimated';
import Svg from 'react-native-svg';
import { choiceLabel } from '@/components/ui/ChoiceDialog';
import { AUTO_BACKUP_OPTIONS, RECOMMENDED_BACKUP_DAYS } from '@/features/data/backup';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import type { TitleLanguage } from '@/stores/usePreferencesStore';
import { ARTWORK } from './artwork';

export type SceneId =
  | 'welcome'
  | 'restore'
  | 'repository'
  | 'extensions'
  | 'preferences'
  | 'backup'
  | 'network'
  | 'done';

/** The steps of the pages that tell the illustration themselves */
export interface PageScenes {
  restore?: 'pick' | 'confirm' | 'busy' | 'done' | 'failed';
  /** Days between automatic backups */
  backup?: number;
}

/** What a scene shows beyond being built */
export interface SceneStates extends PageScenes {
  repository: 'idle' | 'checking' | 'verified' | 'untrusted' | 'failed';
  /** How many tiles are ticked */
  extensions: number;
  titles: TitleLanguage;
  network: 'blocked' | 'working';
}

type Theme = ReturnType<typeof useCurrentTheme>;

/** The words a scene draws */
interface Texts {
  titleMain: string;
  titleAlt: string;
  backup: string;
}

/** One piece of a scene: drawn in its own box of the 320 × 220 canvas, and built over its part of the scene's build */
export interface Layer {
  box: [x: number, y: number, width: number, height: number];
  at?: readonly [number, number];
  dx?: number;
  dy?: number;
  from?: number;
  /** Degrees it turns in from */
  spin?: number;
  /** For a layer only some steps show */
  show?: (states: SceneStates) => boolean;
  draw: (theme: Theme, texts: Texts) => React.ReactElement;
}

const W = 320;
const H = 220;

const EASE = Easing.bezierFn(0.2, 0, 0, 1);
// For what a page's step changes: Reanimated's CSS transitions, on Animated views only
const FADE = { transitionProperty: 'opacity', transitionDuration: 260 } as const;

const TITLES = { english: 'Attack on Titan', romaji: 'Shingeki no Kyojin', native: '進撃の巨人' };

/** A layer that comes in as its scene builds and leaves as it unwinds */
const Piece = ({
  layer,
  build,
  scale,
  theme,
  texts,
  states,
}: {
  layer: Layer;
  build: SharedValue<number>;
  scale: number;
  theme: Theme;
  texts: Texts;
  states: SceneStates;
}) => {
  const { box, at = [0, 1], dx = 0, dy = 14, from = 0.9, spin = 0, show } = layer;
  const [x, y, width, height] = box;
  const animated = useAnimatedStyle(() => {
    const t = EASE(interpolate(build.get(), at, [0, 1], Extrapolation.CLAMP));
    return {
      opacity: t,
      transform: [
        { translateX: dx * scale * (1 - t) },
        { translateY: dy * scale * (1 - t) },
        { scale: from + (1 - from) * t },
        { rotate: `${spin * (1 - t)}deg` },
      ],
    };
  });
  const drawn = (
    <Svg width="100%" height="100%" viewBox={`${x} ${y} ${width} ${height}`}>
      {layer.draw(theme, texts)}
    </Svg>
  );
  return (
    <Animated.View
      style={[styles.abs, { left: x * scale, top: y * scale, width: width * scale, height: height * scale }, animated]}>
      {show ? (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: show(states) ? 1 : 0 }, FADE]}>
          {drawn}
        </Animated.View>
      ) : (
        drawn
      )}
    </Animated.View>
  );
};

/** One page's scene, built as the pager nears its page and unwound as it leaves (half a page each way) */
const Scene = ({
  id,
  index,
  position,
  scale,
  theme,
  states,
}: {
  id: SceneId;
  index: number;
  position: SharedValue<number>;
  scale: number;
  theme: Theme;
  states: SceneStates;
}) => {
  const build = useDerivedValue(() => Math.min(Math.max(1 - Math.abs(position.get() - index) * 2, 0), 1));
  const { titles } = states;
  const texts = {
    titleMain: TITLES[titles],
    titleAlt: titles === 'english' ? TITLES.romaji : TITLES.english,
    backup: choiceLabel(AUTO_BACKUP_OPTIONS, states.backup ?? RECOMMENDED_BACKUP_DAYS) ?? '',
  };
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {ARTWORK[id].map((layer, i) => (
        <Piece key={i} layer={layer} build={build} scale={scale} theme={theme} texts={texts} states={states} />
      ))}
    </View>
  );
};

/**
 * The onboarding's illustration: one scene per page, laid over each other above the pager. `position` is the pager's
 * place in pages (1.5 is halfway between the second and third), so the scene of the page being left unwinds and the
 * next one builds as the finger moves, on the UI thread. Only the scenes beside `current` are mounted: each layer is a
 * picture of its own.
 */
export const OnboardingArt = ({
  scenes,
  current,
  position,
  width,
  states,
}: {
  scenes: SceneId[];
  current: number;
  position: SharedValue<number>;
  width: number;
  states: SceneStates;
}) => {
  const theme = useCurrentTheme();
  const scale = width / W;
  return (
    <View
      style={{ width, height: H * scale }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {scenes.map((id, index) =>
        Math.abs(index - current) <= 1 ? (
          <Scene key={id} id={id} index={index} position={position} scale={scale} theme={theme} states={states} />
        ) : null,
      )}
    </View>
  );
};

export const ART_ASPECT = H / W;

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
});
