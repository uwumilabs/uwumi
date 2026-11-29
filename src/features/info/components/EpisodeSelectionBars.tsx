import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IoniconsIcon } from '@/components/ui/Icons';
import { HUXStack } from '@/components/ui/ui-primitives';
import { useSelectionActions } from '@/features/info/hooks/useSelectionActions';
import { useIsSelecting } from '@/features/info/stores/useEpisodeSelectionStore';
import { useBackHandler } from '@/hooks/useBackHandler';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { SelectionHint } from './SelectionHint';

type IconName = React.ComponentProps<typeof IoniconsIcon>['name'];

const ToolbarButton = ({
  icon,
  label,
  testID,
  onPress,
}: {
  icon: IconName;
  label: string;
  testID: string;
  onPress?: () => void;
}) => {
  const theme = useCurrentTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      className="flex-1 items-center justify-center gap-1.5"
      style={{ opacity: onPress ? 1 : 0.4 }}>
      <IoniconsIcon name={icon} size={22} color={theme.foreground} />
      <Text className="text-[11px] font-semibold text-foreground">{label}</Text>
    </Pressable>
  );
};

/**
 * While episodes are selected: a bar over the header with the count, Select all and a way out, a hint under it, and
 * a floating toolbar of what to do with them. iOS shows the bar and toolbar natively (`EpisodeSelectionBars.ios.tsx`).
 */
export const EpisodeSelectionBars = ({ headerHeight }: { headerHeight: number }) => {
  const theme = useCurrentTheme();
  const insets = useSafeAreaInsets();
  const selecting = useIsSelecting();
  const actions = useSelectionActions();
  // Back leaves the selection rather than the page
  useBackHandler(selecting, () => {
    actions.clear();
    return true;
  });
  if (!selecting) return null;

  return (
    <>
      <View
        className="absolute inset-x-0 top-0 justify-end"
        style={{ height: headerHeight, backgroundColor: theme.barBackground, zIndex: 20, elevation: 20 }}>
        <HUXStack className="h-11 items-center gap-1 px-2" style={{ marginTop: insets.top }}>
          <Pressable
            testID="selection-close"
            accessibilityLabel="End selection"
            onPress={actions.clear}
            className="size-11 items-center justify-center">
            <IoniconsIcon name="close" size={22} color={theme.foreground} />
          </Pressable>
          <Text className="flex-1 text-[17px] font-semibold text-foreground" style={{ fontVariant: ['tabular-nums'] }}>
            {actions.count.toLocaleString()} selected
          </Text>
          <Pressable testID="selection-all" onPress={actions.selectAll} className="h-11 justify-center px-3">
            <Text className="text-[15px] font-semibold text-accent">Select all</Text>
          </Pressable>
        </HUXStack>
      </View>
      <SelectionHint top={headerHeight} />
      <View
        className="absolute inset-x-3 h-[72px] flex-row rounded-[20px] bg-surface shadow-lg"
        style={{ bottom: insets.bottom + 16, zIndex: 20, elevation: 20 }}>
        <ToolbarButton testID="selection-watched" icon="checkmark" label="Watched" onPress={actions.watched} />
        <ToolbarButton testID="selection-unwatched" icon="ban-outline" label="Unwatched" onPress={actions.unwatched} />
        <ToolbarButton testID="selection-up-to" icon="checkmark-done" label="Up to here" onPress={actions.upToHere} />
        <ToolbarButton
          testID="selection-download"
          icon="download-outline"
          label="Download"
          onPress={actions.download}
        />
        <ToolbarButton testID="selection-more" icon="ellipsis-horizontal" label="More" onPress={actions.more} />
      </View>
    </>
  );
};
