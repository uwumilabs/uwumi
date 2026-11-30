import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Column,
  DropdownMenu,
  FilledTonalIconButton,
  Icon,
  OutlinedButton,
  RNHostView,
  Row,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  combinedClickable,
  fillMaxWidth,
  padding,
  size,
  testID as testTag,
  weight,
} from '@expo/ui/jetpack-compose/modifiers';
import { EpisodeThumbnail } from '@/components/media/EpisodeThumbnail';
import { INSET, RADIUS } from '@/components/native/card/card';
import { NativeCard } from '@/components/native/card/NativeCard';
import { ComposeMenuItems } from '@/components/native/context-menu/ComposeMenuItems';
import { MENU_ICONS } from '@/components/native/context-menu/menuIcons';
import { ProgressLine } from '@/components/native/progress/Progress';
import { useDownloadRow, type DownloadRowView } from '@/features/downloads/hooks/useDownloadRow';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { haptics } from '@/lib/haptics';
import { innerRadius } from '@/utils/layout';
import { DownloadGroupHeader } from './DownloadGroupHeader';
import { DownloadsEmpty } from './DownloadsEmpty';
import { ROW, type DownloadListProps } from './shared';

// The thumbnail's corner, concentric with the card's across the row's padding
const THUMBNAIL_RADIUS = innerRadius(RADIUS, ROW.paddingHorizontal);

const End = ({ end }: { end: DownloadRowView['end'] }) => {
  const theme = useCurrentTheme();
  if (!end) return null;
  if (end.kind === 'done') {
    return <Icon source={MENU_ICONS.check.android} size={22} tint={theme.success} />;
  }
  if (end.kind === 'cancel') {
    return (
      <FilledTonalIconButton
        onClick={end.onPress}
        colors={{ containerColor: theme.segment, contentColor: theme.foreground }}
        modifiers={[size(ROW.endSize, ROW.endSize), testTag('download-card-cancel')]}>
        <Icon source={MENU_ICONS.cancel.android} size={18} tint={theme.foreground} contentDescription={end.label} />
      </FilledTonalIconButton>
    );
  }
  return (
    <OutlinedButton
      onClick={end.onPress}
      colors={{ contentColor: theme.foreground }}
      contentPadding={{ start: 12, end: 12, top: 0, bottom: 0 }}
      modifiers={[testTag('download-card-retry')]}>
      <Text style={{ fontSize: 13, fontWeight: '600' }}>Retry</Text>
    </OutlinedButton>
  );
};

/** A download: a tap plays it (or opens its menu while it can't play), a long press opens Material's menu */
const Item = ({ id }: { id: string }) => {
  const theme = useCurrentTheme();
  const row = useDownloadRow(id);
  const [menuOpen, setMenuOpen] = useState(false);
  const openMenu = () => {
    haptics.medium();
    setMenuOpen(true);
  };
  const tone = { muted: theme.muted, subtle: theme.subtle, danger: theme.danger }[row.tone];
  return (
    <DropdownMenu expanded={menuOpen} onDismissRequest={() => setMenuOpen(false)} color={theme.overlay}>
      <DropdownMenu.Trigger>
        <Row
          verticalAlignment="center"
          horizontalArrangement={{ spacedBy: ROW.gap }}
          modifiers={[
            fillMaxWidth(),
            combinedClickable({ onClick: row.onPress ?? openMenu, onLongClick: openMenu }),
            padding(ROW.paddingHorizontal, ROW.paddingVertical, ROW.paddingHorizontal, ROW.paddingVertical),
            testTag('download-card'),
          ]}>
          <RNHostView matchContents>
            <View style={{ opacity: row.imageOpacity }}>
              <EpisodeThumbnail
                image={row.image}
                uniqueId={row.uniqueId}
                width={ROW.thumbnailWidth}
                height={ROW.thumbnailHeight}
                radius={THUMBNAIL_RADIUS}
              />
            </View>
          </RNHostView>
          <Column verticalArrangement={{ spacedBy: row.progress ? 5 : 2 }} modifiers={[weight(1)]}>
            <Text
              color={theme.foreground}
              maxLines={1}
              overflow="ellipsis"
              style={{ fontSize: ROW.titleSize, fontWeight: '600' }}>
              {row.title}
            </Text>
            {row.progress ? (
              <ProgressLine value={row.progress.value} indeterminate={row.progress.indeterminate} />
            ) : null}
            <Text color={tone} maxLines={1} overflow="ellipsis" style={{ fontSize: ROW.detailSize }}>
              {row.detail}
            </Text>
          </Column>
          <End end={row.end} />
        </Row>
      </DropdownMenu.Trigger>
      <DropdownMenu.Items>
        <ComposeMenuItems actions={row.actions} onClose={() => setMenuOpen(false)} testID="download-card" />
      </DropdownMenu.Items>
    </DropdownMenu>
  );
};

/** Downloads by show: each show's header, then its episodes in a native card */
export const DownloadList = ({ groups, header, onBrowse }: DownloadListProps) => {
  const insets = useSafeAreaInsets();
  if (!groups.length) return <DownloadsEmpty header={header} onBrowse={onBrowse} />;
  return (
    <ScrollView
      testID="downloads-list"
      contentContainerStyle={{ padding: INSET, paddingBottom: 32 + insets.bottom, gap: 24 }}>
      {header}
      {groups.map((group) => (
        <View key={group.key} className="gap-2">
          <DownloadGroupHeader group={group} />
          <NativeCard>
            {group.ids.map((id) => (
              <Item key={id} id={id} />
            ))}
          </NativeCard>
        </View>
      ))}
    </ScrollView>
  );
};
