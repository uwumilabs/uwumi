import React, { useState } from 'react';
import { Stack } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useAnimatedReaction } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useShownTitle } from '@/api/infoQueries';
import { useInfoActions } from '@/features/info/hooks/useInfoActions';
import { useSelectionActions } from '@/features/info/hooks/useSelectionActions';
import { useIsSelecting } from '@/features/info/stores/useEpisodeSelectionStore';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { INFO_HERO_HEIGHT } from './InfoHeader';
import { showsTwoPanes } from '@/utils/layout';
import { useShownWindowDimensions } from '@/hooks/useShownWindowDimensions';
import type { InfoTopBarProps } from './InfoTopBar';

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
          headerStyle: { backgroundColor: theme.screenBackground },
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

/**
 * The native header, see-through over the artwork. Once the artwork has scrolled under it the header turns solid and
 * shows the title, as Android's top app bar does, so the page's pinned tabs sit below a bar rather than below the
 * rows scrolling behind it. Share and favorite are its toolbar buttons; while episodes are selected it shows the
 * selection instead, with a native toolbar at the bottom.
 */
export const InfoTopBar = ({ scroll, children }: InfoTopBarProps) => {
  const { share, favorite } = useInfoActions();
  const { title } = useShownTitle();
  const theme = useCurrentTheme();
  const headerHeight = useHeaderHeight();
  const [solid, setSolid] = useState(false);
  const selecting = useIsSelecting();

  // Two panes keep it see-through: the details' pane shows the title, and the list's pane starts below the header
  const twoPanes = showsTwoPanes(useShownWindowDimensions().width);
  const solidAt = INFO_HERO_HEIGHT - headerHeight;
  useAnimatedReaction(
    () => !twoPanes && scroll.y.get() > solidAt,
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
              title: solid ? (title ?? '') : '',
              headerBackVisible: true,
              headerStyle: { backgroundColor: solid ? theme.screenBackground : 'transparent' },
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
