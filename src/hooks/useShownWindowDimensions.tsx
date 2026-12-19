import React, { createContext, useContext, useState } from 'react';
import { Dimensions, useWindowDimensions, View, type DisplayMetrics, type LayoutChangeEvent } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from 'expo-router';
import { SharedTransitionBoundary } from 'react-native-reanimated';

const ShownWindowContext = createContext<DisplayMetrics | null>(null);
const FILL = { flex: 1 };

/**
 * Each root stack screen's `screenLayout`: keeps a hidden screen as it was last shown, its size, its safe-area insets
 * and the window size its layouts read. The player turns the window to landscape and hides the system bars over the
 * screens below it, which relaid out for both, and again on the way back, their lists and pictures blank for a moment.
 * Nothing in the stack can be frozen instead (CLAUDE.md). It's also the screen's shared-transition boundary: Reanimated
 * moves a tagged view only between the screens of the boundaries that become active and inactive.
 */
export const ShownScreenLayout = ({ children }: { children: React.ReactNode }) => {
  const focused = useIsFocused();
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [shown, setShown] = useState({ window, insets });
  if (focused && (shown.window !== window || shown.insets !== insets)) setShown({ window, insets });
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const measure = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    if (layout.width !== size?.width || layout.height !== size?.height) {
      setSize({ width: layout.width, height: layout.height });
    }
  };
  return (
    <ShownWindowContext.Provider value={shown.window}>
      <SafeAreaInsetsContext.Provider value={shown.insets}>
        <SharedTransitionBoundary isActive={focused}>
          <View style={focused || !size ? FILL : size} onLayout={focused ? measure : undefined}>
            {children}
          </View>
        </SharedTransitionBoundary>
      </SafeAreaInsetsContext.Provider>
    </ShownWindowContext.Provider>
  );
};

/**
 * The window's size while this screen is shown, for layouts that size themselves by it: a hidden screen keeps the size
 * it was last shown at (`ShownScreenLayout`). Outside a screen, the window's size as it reads it, without updates.
 */
export const useShownWindowDimensions = (): DisplayMetrics =>
  useContext(ShownWindowContext) ?? Dimensions.get('window');
