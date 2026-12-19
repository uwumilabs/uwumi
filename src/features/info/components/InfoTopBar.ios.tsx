import React, { useState } from 'react';
import { Stack } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import Animated, { useAnimatedReaction, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useShownTitle } from '@/api/infoQueries';
import { useInfoActions } from '@/features/info/hooks/useInfoActions';
import { useSelectionActions } from '@/features/info/hooks/useSelectionActions';
import { useIsSelecting } from '@/features/info/stores/useEpisodeSelectionStore';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import type { InfoTopBarProps } from './InfoTopBar';
import { headerFollowsScroll } from '@/modules/header-scroll/headerScroll';
import { useBarReveal, useBarTitleStyle } from '@/features/info/hooks/pageScroll';

// Both headers' standard look, which UIKit shows once the page scrolls under the bar: glass on a see-through bar
const GLASS = { headerStyle: { backgroundColor: 'transparent' }, headerBlurEffect: 'systemChromeMaterial' } as const;

/** While episodes are selected: the header says how many, with a way out and Select all; a toolbar acts on them */
const SelectionHeader = () => {
  const actions = useSelectionActions();
  const theme = useCurrentTheme();
  return (
    <>
      <Stack.Screen
        options={{
          title: `${actions.count.toLocaleString()} selected`,
          headerBackVisible: false,
          headerTitle: undefined,
          ...GLASS,
          headerLargeStyle: { backgroundColor: 'transparent' },
        }}
      />
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button
          tintColor={theme.foreground}
          icon="xmark"
          accessibilityLabel="End selection"
          onPress={actions.clear}
        />
      </Stack.Toolbar>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button tintColor={theme.foreground} onPress={actions.selectAll}>
          Select all
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      {/* The bottom toolbar doesn't take headerTintColor: unset, its items are the window's system blue */}
      <Stack.Toolbar>
        <Stack.Toolbar.Button tintColor={theme.foreground} icon="checkmark" onPress={actions.watched}>
          Mark watched
        </Stack.Toolbar.Button>
        <Stack.Toolbar.Spacer />
        <Stack.Toolbar.Button tintColor={theme.foreground} icon="circle.slash" onPress={actions.unwatched}>
          Mark unwatched
        </Stack.Toolbar.Button>
        <Stack.Toolbar.Spacer />
        <Stack.Toolbar.Button tintColor={theme.foreground} icon="checkmark.circle" onPress={actions.upToHere}>
          Mark watched up to here
        </Stack.Toolbar.Button>
        <Stack.Toolbar.Spacer />
        <Stack.Toolbar.Button tintColor={theme.foreground} icon="arrow.down.circle" onPress={actions.download}>
          Download
        </Stack.Toolbar.Button>
        <Stack.Toolbar.Spacer />
        <Stack.Toolbar.Button
          tintColor={theme.foreground}
          icon="ellipsis.circle"
          disabled={!actions.more}
          onPress={actions.more}>
          More
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
    </>
  );
};

// Rendered in the native header, outside the screen's ShownScreenLayout: a header shows only with its screen
const BarTitle = ({ title, shown }: { title: string; shown: SharedValue<number> }) => {
  const theme = useCurrentTheme();
  // Clear of the toolbar's buttons
  const maxWidth = useWindowDimensions().width * 0.55;
  const style = useBarTitleStyle(shown);
  return (
    <Animated.Text
      numberOfLines={1}
      style={[{ color: theme.foreground, fontSize: 17, fontWeight: '600', maxWidth }, style]}>
      {title}
    </Animated.Text>
  );
};

/**
 * The native header, see-through over the artwork. As the page scrolls under it the header turns to frosted glass and
 * shows the title, so the page's pinned tabs sit below a bar rather than below the rows scrolling behind it. UIKit
 * switches the bar itself between its scroll-edge look (see-through) and its standard one (the glass), following the
 * list the page marks with `HeaderFollowsScroll`; a binary without that module switches it from here.
 */
export const InfoTopBar = ({ scroll, children }: InfoTopBarProps) => {
  const { share, favorite } = useInfoActions();
  const { title } = useShownTitle();
  const [solid, setSolid] = useState(false);
  const selecting = useIsSelecting();

  const { fill, title: titleShown } = useBarReveal(scroll);
  useAnimatedReaction(
    () => !headerFollowsScroll && fill.get() > 0,
    (now, before) => {
      if (now !== before) scheduleOnRN(setSolid, now);
    },
  );

  return (
    <>
      {selecting ? (
        <SelectionHeader />
      ) : (
        <>
          <Stack.Screen
            options={{
              title: title ?? '',
              headerTitle: () => <BarTitle title={title ?? ''} shown={titleShown} />,
              headerBackVisible: true,
              ...GLASS,
              // The scroll-edge look, while the page is at the top: an empty style leaves it the glass
              headerLargeStyle: headerFollowsScroll || !solid ? { backgroundColor: 'transparent' } : {},
            }}
          />
          <Stack.Toolbar placement="right">
            {share && (
              <Stack.Toolbar.Button
                icon="square.and.arrow.up"
                accessibilityLabel={share.label}
                onPress={share.onPress}
              />
            )}
            <Stack.Toolbar.Button
              icon={favorite.active ? 'heart.fill' : 'heart'}
              tintColor={favorite.tint}
              accessibilityLabel={favorite.label}
              onPress={favorite.onPress}
            />
          </Stack.Toolbar>
        </>
      )}
      {children}
    </>
  );
};
