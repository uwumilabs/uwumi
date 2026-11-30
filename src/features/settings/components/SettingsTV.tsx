import React, { startTransition, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TVFocusGuideView, View } from 'react-native';
import { Stack, useIsFocused } from 'expo-router';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { IoniconsIcon, type IoniconProps } from '@/components/ui/Icons';
import { HUYStack, ThemedView } from '@/components/ui/ui-primitives';
import { useBackHandler } from '@/hooks/useBackHandler';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { SettingsPaneContext } from '@/features/settings/settingsPane';

// react-native-tvos adds requestTVFocus to views; its types don't list it
type FocusableView = { requestTVFocus?: () => void };
type PressableElement = React.ComponentRef<typeof Pressable>;
// Its types leave out the ref it passes on to its view
const FocusGuide = TVFocusGuideView as React.ComponentType<
  React.ComponentProps<typeof TVFocusGuideView> & { ref?: React.Ref<FocusableView> }
>;

export interface SettingsPane {
  key: string;
  title: string;
  icon: IoniconProps['name'];
  description?: string;
  /** The screen's own content, shown in the right pane */
  Content: React.ComponentType;
}

const ROW_RADIUS = 14;

const PaneRow = ({
  pane,
  selected,
  rowRef,
  onFocus,
  onBlur,
  onPress,
}: {
  pane: SettingsPane;
  selected: boolean;
  rowRef: (view: PressableElement | null) => void;
  onFocus: () => void;
  onBlur: () => void;
  onPress: () => void;
}) => {
  const theme = useCurrentTheme();
  return (
    <TVFocusWrapper
      ref={rowRef}
      testID={`settings-row-${pane.key}`}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={pane.title}
      focusScale={1}
      focusBorderRadius={ROW_RADIUS}
      onFocus={onFocus}
      onBlur={onBlur}
      onPress={onPress}
      className={`flex-row items-center gap-4 rounded-[14px] px-4 py-3 ${selected ? 'bg-surface' : ''}`}>
      <IoniconsIcon name={pane.icon} size={24} color={theme.accent} />
      <HUYStack className="flex-1">
        <Text className="text-[17px] font-semibold text-foreground" numberOfLines={1}>
          {pane.title}
        </Text>
        {!!pane.description && (
          <Text className="text-[13px] text-muted" numberOfLines={1}>
            {pane.description}
          </Text>
        )}
      </HUYStack>
    </TVFocusWrapper>
  );
};

/**
 * TV: Settings as two panes, as TV apps' settings are. The rows sit on the left and the focused row's screen shows on
 * the right; Right or OK moves into it, and Left or Back comes back to its row. Back on the rows leaves.
 */
export const SettingsTV = ({ panes }: { panes: SettingsPane[] }) => {
  const [shown, setShown] = useState(panes[0]?.key);
  const rowRefs = useRef(new Map<string, FocusableView>());
  const paneRef = useRef<FocusableView | null>(null);
  const firstFocused = useRef(false);
  // Read from the rows rather than the pane: Compose rows in the pane send no focus events
  const rowFocused = useRef(false);
  const pane = panes.find(({ key }) => key === shown) ?? panes[0];

  // Registered before any dialog in the pane opens, so a dialog's own Back comes first
  useBackHandler(useIsFocused(), () => {
    if (rowFocused.current || !pane) return false;
    rowRefs.current.get(pane.key)?.requestTVFocus?.();
    return true;
  });

  return (
    <ThemedView testID="settings-screen">
      <Stack.Screen options={{ headerShown: false }} />
      {/* The pane first, though it shows on the right: a dialog that closes hands the focus to the first that can
          take it, which keeps it in the pane rather than on the rows */}
      <View className="flex-1 flex-row-reverse gap-6 pl-10 pr-6 pt-8">
        {pane && (
          <HUYStack className="flex-1">
            <Text className="px-4 pb-2 pt-2 text-[22px] font-bold text-foreground">{pane.title}</Text>
            {/* Entering lands on the screen's first item, and again on the one it left from */}
            <FocusGuide ref={paneRef} autoFocus trapFocusUp trapFocusDown trapFocusRight style={{ flex: 1 }}>
              <SettingsPaneContext value>
                <pane.Content key={pane.key} />
              </SettingsPaneContext>
            </FocusGuide>
          </HUYStack>
        )}
        <TVFocusGuideView autoFocus trapFocusUp trapFocusDown trapFocusLeft style={{ width: 300 }}>
          <Text className="px-4 pb-4 text-[30px] font-bold text-foreground">Settings</Text>
          {/* Padded for the focus ring, which the scroll view clips at its edges */}
          <ScrollView className="-mx-1.5" contentContainerClassName="gap-1 p-1.5 pb-10">
            {panes.map((item, index) => (
              <PaneRow
                key={item.key}
                pane={item}
                selected={item.key === pane?.key}
                rowRef={(view) => {
                  if (!view) return void rowRefs.current.delete(item.key);
                  rowRefs.current.set(item.key, view as FocusableView);
                  if (index === 0 && !firstFocused.current) {
                    firstFocused.current = true;
                    (view as FocusableView).requestTVFocus?.();
                  }
                }}
                onFocus={() => {
                  rowFocused.current = true;
                  // A transition, so moving quickly down the rows skips the screens passed on the way
                  startTransition(() => setShown(item.key));
                }}
                onBlur={() => {
                  rowFocused.current = false;
                }}
                onPress={() => paneRef.current?.requestTVFocus?.()}
              />
            ))}
          </ScrollView>
        </TVFocusGuideView>
      </View>
    </ThemedView>
  );
};
