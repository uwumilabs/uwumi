import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { IoniconsIcon } from '@/components/ui/Icons';
import { Image } from '@/components/ui/Image';
import type { DownloadGroup } from '@/features/downloads/model';
import { infoHref } from '@/utils/routes';
import { isTV } from '@/utils/tv';
import { GROUP } from './shared';

/** A show above its downloads: its poster, name and summary; on phones it opens the show's page */
export const DownloadGroupHeader = ({ group }: { group: DownloadGroup }) => {
  const router = useRouter();
  const { info } = group;
  const content = (
    <>
      <View
        className="overflow-hidden bg-default"
        style={{ width: GROUP.posterWidth, height: GROUP.posterHeight, borderRadius: GROUP.posterRadius }}>
        {group.image ? <Image source={group.image} style={{ width: '100%', height: '100%' }} /> : null}
      </View>
      <View className="flex-1">
        <Text className="font-bold text-foreground" style={{ fontSize: GROUP.titleSize }} numberOfLines={1}>
          {group.title}
        </Text>
        <Text className="text-subtle" style={{ fontSize: GROUP.summarySize }} numberOfLines={1}>
          {group.summary}
        </Text>
      </View>
    </>
  );
  // On TV the rows are the focus stops; the show is a step away on its own page anyway
  if (!info || isTV) return <View className="flex-row items-center gap-2.5">{content}</View>;
  return (
    <Pressable
      testID="download-group"
      accessibilityRole="button"
      accessibilityHint="Opens the show"
      className="flex-row items-center gap-2.5"
      onPress={() => router.push(infoHref(info))}>
      {content}
      <IoniconsIcon name="chevron-forward" size={16} className="text-subtle" />
    </Pressable>
  );
};
