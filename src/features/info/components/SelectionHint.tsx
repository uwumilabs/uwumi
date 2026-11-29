import React from 'react';
import { Text, View } from 'react-native';
import { IoniconsIcon } from '@/components/ui/Icons';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';

/** Under the selection's bar: how to select a run of episodes */
export const SelectionHint = ({ top }: { top: number }) => {
  const theme = useCurrentTheme();
  return (
    <View
      pointerEvents="none"
      className="absolute inset-x-0 flex-row items-center gap-2 px-4 py-2"
      style={{ top, backgroundColor: theme.screenBackground, zIndex: 20, elevation: 20 }}>
      <IoniconsIcon name="information-circle-outline" size={16} color={theme.muted} />
      <Text className="flex-1 text-[13px] leading-[18px] text-muted">
        Long-press another episode to select everything between.
      </Text>
    </View>
  );
};
