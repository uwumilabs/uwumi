import React from 'react';
import { View } from 'react-native';
import { INSET } from '@/components/native/card/card';
import { Button } from '@/components/ui/Button';
import { ListEmptyState } from '@/components/ui/ListEmptyState';
import { isTV } from '@/utils/tv';
import { EMPTY, type DownloadListProps } from './shared';

/** No downloads: the storage bar, then what to do, the same on every platform */
export const DownloadsEmpty = ({ header, onBrowse }: Omit<DownloadListProps, 'groups'>) => (
  <View className="flex-1" style={{ paddingHorizontal: isTV ? 48 : INSET, paddingTop: isTV ? 24 : 12 }}>
    {header}
    <ListEmptyState
      testID="downloads-empty"
      icon="arrow-down-circle-outline"
      title={EMPTY.title}
      description={EMPTY.description}>
      <Button testID="downloads-browse" hasTVPreferredFocus={isTV} onPress={onBrowse}>
        <Button.Label>{EMPTY.action}</Button.Label>
      </Button>
    </ListEmptyState>
  </View>
);
