import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { Paths } from 'expo-file-system';
import { useDownloadsSize } from '@/features/downloads/stores/useDownloadStore';
import { downloadSize } from '@/features/downloads/model';
import { isTV } from '@/utils/tv';

/** The device's space, read again whenever what uwumi takes changes */
const useDiskSpace = (used: number | undefined) =>
  useMemo(() => {
    try {
      return { free: Paths.availableDiskSpace, total: Paths.totalDiskSpace, used };
    } catch {
      return undefined;
    }
  }, [used]);

// Visible however little uwumi takes
const MIN_SEGMENT = 0.01;

/** What downloads take beside the rest of the device's used space, and what's free */
export const StorageBar = () => {
  const used = useDownloadsSize();
  const space = useDiskSpace(used);
  if (!space?.total) return null;
  const share = (bytes: number) => Math.min(Math.max(bytes / space.total, 0), 1);
  const ours = used ? Math.max(share(used), MIN_SEGMENT) : 0;
  const others = Math.max(share(space.total - space.free) - ours, 0);
  const label = [used !== undefined && `uwumi uses ${downloadSize(used)}`, `${downloadSize(space.free)} free`]
    .filter(Boolean)
    .join(', ');

  return (
    <View testID="downloads-storage" accessible accessibilityLabel={label} className="gap-[7px]">
      <View className="h-2 flex-row overflow-hidden rounded bg-segment">
        <View className="bg-accent" style={{ width: `${ours * 100}%` }} />
        <View className="bg-border" style={{ width: `${others * 100}%` }} />
      </View>
      <View className="flex-row justify-between">
        <Text className={`${isTV ? 'text-[15px]' : 'text-[13px]'} text-muted`}>
          {used !== undefined && (
            <>
              <Text className="text-accent">● </Text>
              {`uwumi ${downloadSize(used)}`}
            </>
          )}
        </Text>
        <Text
          className={`${isTV ? 'text-[15px]' : 'text-[13px]'} text-muted`}>{`${downloadSize(space.free)} free`}</Text>
      </View>
    </View>
  );
};
