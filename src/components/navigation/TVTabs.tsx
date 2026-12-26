import React, { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Image, type ImageSourcePropType, Pressable, Text, TVFocusGuideView, View } from 'react-native';
import { TABS } from './homeTabs';
import { Tabs, TabList, TabSlot, TabTrigger, useTabTrigger } from 'expo-router/ui';
import { useIsFocused, useRouter } from 'expo-router';
import { IoniconsIcon, type IoniconProps } from '@/components/ui/Icons';
import { SETTINGS_SCREENS } from '@/utils/routes';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useBackHandler } from '@/hooks/useBackHandler';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { hexToRGB } from '@/utils/format';
import { TVRailContext } from '@/components/tv/TVRow';

const COLLAPSED_WIDTH = 88;
const EXPANDED_WIDTH = 232;

const HOME_TAB = TABS[0].name;

const currentTab = (getTrigger: ReturnType<typeof useTabTrigger>['getTrigger']) =>
  TABS.find(({ name }) => getTrigger(name)?.isFocused)?.name ?? HOME_TAB;

// react-native-tvos adds requestTVFocus to views; its types don't list it
type FocusableView = { requestTVFocus?: () => void };
type PressableElement = React.ComponentRef<typeof Pressable>;

interface RailItemProps {
  label: string;
  testID: string;
  /** A tab's image, or `glyph`'s icon */
  icon?: ImageSourcePropType;
  glyph?: IoniconProps['name'];
  expanded: boolean;
  itemRef: (view: PressableElement | null) => void;
  /** From TabTrigger: whether this is the current tab */
  isFocused?: boolean;
  onPress?: () => void;
  badge?: number;
}

const RailItem = ({
  label,
  testID,
  icon,
  glyph,
  expanded,
  itemRef,
  isFocused: selected,
  onPress,
  badge,
}: RailItemProps) => {
  const theme = useCurrentTheme();
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      ref={itemRef}
      testID={testID}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={badge ? `${label}, ${badge}` : label}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        height: 56,
        // Collapsed, an item is the rail's 88 less its 12 each side: 2 of border and 16 of padding leave the 28 icon
        paddingHorizontal: 16,
        borderRadius: 28,
        // The current tab keeps its indicator; focus adds the soft fill native lists use
        backgroundColor: selected ? theme.default : focused ? hexToRGB(theme.foreground, 0.14) : 'transparent',
        borderWidth: 2,
        borderColor: focused ? theme.foreground : 'transparent',
      }}>
      <View>
        {glyph ? (
          <IoniconsIcon name={glyph} size={28} color={theme.foreground} />
        ) : (
          <Image source={icon} style={{ width: 28, height: 28, tintColor: theme.foreground }} />
        )}
        {!!badge && (
          <View
            style={{
              position: 'absolute',
              left: 14,
              top: -10,
              minWidth: 20,
              height: 20,
              borderRadius: 10,
              paddingHorizontal: 5,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.danger,
            }}>
            <Text style={{ color: theme.dangerForeground, fontSize: 12, fontWeight: '700' }}>{badge}</Text>
          </View>
        )}
      </View>
      {expanded && (
        <Text numberOfLines={1} style={{ color: theme.foreground, fontSize: 16, fontWeight: '700' }}>
          {label}
        </Text>
      )}
    </Pressable>
  );
};

/**
 * Back from a tab's content goes to the rail; Back on the rail goes to Anime, then leaves the app, as the big TV
 * apps do. Inside Tabs, so it can switch tabs.
 */
const RailBackHandler = ({ railFocused, focusTab }: { railFocused: boolean; focusTab: (name: string) => void }) => {
  const screenFocused = useIsFocused();
  const { switchTab, getTrigger } = useTabTrigger({ name: HOME_TAB });
  useBackHandler(screenFocused, () => {
    const current = currentTab(getTrigger);
    if (!railFocused) {
      focusTab(current);
      return true;
    }
    if (current !== HOME_TAB) {
      switchTab(HOME_TAB, {});
      focusTab(HOME_TAB);
      return true;
    }
    return false;
  });
  return null;
};

/**
 * Android TV's tabs: a rail on the left, icons only, that widens to show labels while it has focus. Entering it
 * lands on the current tab, and OK switches tabs (moving through it doesn't). Phones keep NativeTabs.
 */
export const TVTabs = ({
  badges = {},
  settingsBadge,
}: {
  badges?: Partial<Record<string, number>>;
  settingsBadge?: number;
}) => {
  const theme = useCurrentTheme();
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const itemRefs = useRef<Record<string, PressableElement | null>>({});
  const [destination, setDestination] = useState<PressableElement | null>(null);

  const railStyle = useAnimatedStyle(() => ({
    width: withTiming(expanded ? EXPANDED_WIDTH : COLLAPSED_WIDTH, { duration: 180 }),
  }));

  return (
    <TVRailContext.Provider value>
      <Tabs>
        {/* The routes; the rail below draws its own triggers */}
        <TabList style={{ display: 'none' }}>
          {TABS.map(({ name, href }) => (
            <TabTrigger key={name} name={name} href={href} />
          ))}
        </TabList>
        <View style={{ flex: 1, marginLeft: COLLAPSED_WIDTH }}>
          <TabSlot />
        </View>
        <Animated.View
          style={[
            {
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: 0,
              overflow: 'hidden',
              backgroundColor: theme.railBackground,
            },
            railStyle,
          ]}>
          <TVFocusGuideView
            destinations={destination ? [destination] : undefined}
            onFocusEnter={() => setExpanded(true)}
            onFocusLeave={() => setExpanded(false)}
            style={{ flex: 1, gap: 8, paddingHorizontal: 12, paddingBottom: 40 }}>
            <View style={{ flex: 1 }} />
            {TABS.map(({ name, label, icon, testID }) => (
              <TabTrigger key={name} name={name} asChild>
                <RailItem
                  label={label}
                  testID={testID}
                  icon={icon}
                  badge={badges[name]}
                  expanded={expanded}
                  itemRef={(view) => {
                    itemRefs.current[name] = view;
                  }}
                />
              </TabTrigger>
            ))}
            {/* Settings at the rail's foot, as TV apps keep it: a screen of its own rather than a tab */}
            <View style={{ flex: 1 }} />
            <RailItem
              label={SETTINGS_SCREENS.settings.title}
              testID="tab-settings"
              glyph="settings-outline"
              badge={settingsBadge}
              expanded={expanded}
              itemRef={() => {}}
              onPress={() => router.push(SETTINGS_SCREENS.settings.href)}
            />
          </TVFocusGuideView>
        </Animated.View>
        <RailDestination onCurrent={(name) => setDestination(itemRefs.current[name] ?? null)} />
        <RailBackHandler
          railFocused={expanded}
          focusTab={(name) => (itemRefs.current[name] as FocusableView | null)?.requestTVFocus?.()}
        />
      </Tabs>
    </TVRailContext.Provider>
  );
};

/** Reports the current tab, for the rail's focus guide to point at, so Left from anywhere lands on it */
const RailDestination = ({ onCurrent }: { onCurrent: (name: string) => void }) => {
  const { getTrigger } = useTabTrigger({ name: HOME_TAB });
  const current = currentTab(getTrigger);
  const report = useEffectEvent(onCurrent);
  useEffect(() => report(current), [current]);
  return null;
};
