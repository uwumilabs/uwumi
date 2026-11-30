import React, { memo } from 'react';
import { Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { isTV, tvFocusRingStyle } from '@/utils/tv';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface TVFocusWrapperProps extends PressableProps {
  /** The ring's colour; the theme's foreground by default, which shows on any fill */
  focusBorderColor?: string;
  focusScale?: number;
  /** The wrapper's corner radius, which the ring follows a few points further out */
  focusBorderRadius?: number;
  /** Whether this element should receive initial focus when the screen mounts (TV only). */
  hasTVPreferredFocus?: boolean;
  /** TV only: style around the focus ring, such as room for it to scale into */
  containerStyle?: StyleProp<ViewStyle>;
  /** The pressable's view, to move the focus to it (react-native-tvos's `requestTVFocus`) */
  ref?: React.Ref<React.ComponentRef<typeof Pressable>>;
  children?: React.ReactNode;
}

/** A pressable that D-pad focus can land on, with a focus ring on TV; a plain Pressable on phones */

const TVFocusWrapper: React.FC<TVFocusWrapperProps> = memo(
  ({
    focusBorderColor,
    focusScale = 1.05,
    focusBorderRadius = 10,
    hasTVPreferredFocus,
    containerStyle,
    style,
    children,
    ...pressableProps
  }) => {
    const currentTheme = useCurrentTheme();
    const ringColor = focusBorderColor ?? currentTheme?.foreground;

    if (!isTV) {
      return (
        <Pressable style={style} {...pressableProps}>
          {children}
        </Pressable>
      );
    }

    // TV path: the focus ring is driven natively by the `:focus` pseudo selector
    const focusRing = tvFocusRingStyle({ color: ringColor, scale: focusScale, borderRadius: focusBorderRadius });

    return (
      <AnimatedPressable
        {...pressableProps}
        focusable={true}
        hasTVPreferredFocus={hasTVPreferredFocus}
        style={[style, focusRing, containerStyle]}>
        {children}
      </AnimatedPressable>
    );
  },
);

TVFocusWrapper.displayName = 'TVFocusWrapper';

export default TVFocusWrapper;
