import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { EpisodeThumbnail } from '@/components/media/EpisodeThumbnail';
import { MenuDialog } from '@/components/native/context-menu/MenuDialog';
import { useHoldSelect } from '@/components/native/context-menu/useHoldSelect';
import { Progress } from '@/components/native/progress/Progress';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { IoniconsIcon } from '@/components/ui/Icons';
import { useDownloadRow, type DownloadRowView } from '@/features/downloads/hooks/useDownloadRow';
import { DownloadGroupHeader } from './DownloadGroupHeader';
import { DownloadsEmpty } from './DownloadsEmpty';
import type { DownloadListProps } from './shared';

// The phone rows, larger for the distance
const TV_ROW = { thumbnailWidth: 128, thumbnailHeight: 72, radius: 10, cardRadius: 18 } as const;
const PAGE_GUTTER = 48;

const TONES = { muted: 'text-muted', subtle: 'text-subtle', danger: 'text-danger' } as const;

const EndHint = ({ end }: { end: DownloadRowView['end'] }) => {
  if (end?.kind === 'done') return <IoniconsIcon name="checkmark" size={24} className="text-success" />;
  if (end?.kind === 'retry') return <Text className="text-[15px] font-semibold text-foreground">Retry</Text>;
  return null;
};

/**
 * A download as one focus stop: OK plays it (or tries a failed one again), Hold OK lists its actions. `onRemoved`
 * hands the focus on once it's deleted.
 */
const Item = ({ id, focus, onRemoved }: { id: string; focus: boolean; onRemoved: () => void }) => {
  const row = useDownloadRow(id);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const select = row.onPress ?? (row.end?.kind === 'retry' ? row.end.onPress : () => setMenuOpen(true));
  const { returnFocus, ...holdSelect } = useHoldSelect(select, () => setMenuOpen(true));
  // A remote can't reach the toast's Undo, so deleting asks first
  const remove = row.actions.find(({ destructive }) => destructive);
  const actions = row.actions.map((action) =>
    action === remove ? { ...action, onPress: () => setConfirmOpen(true) } : action,
  );
  return (
    // One view with its dialogs: a heroui Dialog leaves a view in place, which the card's gap would space out
    <View>
      <TVFocusWrapper
        testID="download-card"
        {...holdSelect}
        hasTVPreferredFocus={focus || holdSelect.hasTVPreferredFocus}
        focusScale={1}
        focusBorderRadius={14}
        accessibilityRole="button"
        accessibilityLabel={`${row.title}, ${row.detail}`}
        className="flex-row items-center gap-4 rounded-[14px] px-4 py-3">
        <View style={{ opacity: row.imageOpacity }}>
          <EpisodeThumbnail
            image={row.image}
            uniqueId={row.uniqueId}
            width={TV_ROW.thumbnailWidth}
            height={TV_ROW.thumbnailHeight}
            radius={TV_ROW.radius}
          />
        </View>
        <View className="flex-1 gap-1.5">
          <Text className="text-lg font-semibold text-foreground" numberOfLines={1}>
            {row.title}
          </Text>
          {row.progress && (
            <Progress value={row.progress.indeterminate ? 0 : row.progress.value} className="max-w-[420px]" />
          )}
          <Text className={`text-[15px] ${TONES[row.tone]}`} numberOfLines={1}>
            {row.detail}
          </Text>
        </View>
        <EndHint end={row.end} />
      </TVFocusWrapper>
      <MenuDialog
        open={menuOpen}
        onClose={() => {
          setMenuOpen(false);
          returnFocus();
        }}
        title={row.title}
        actions={actions}
        testID="download-card-menu"
      />
      <ConfirmDialog
        testID="download-card-delete-dialog"
        open={confirmOpen}
        onOpenChange={(open) => {
          setConfirmOpen(open);
          if (!open) returnFocus();
        }}
        title={`Delete ${row.title}?`}
        description="The file is deleted from this device."
        confirmText="Delete"
        onConfirm={() => {
          setConfirmOpen(false);
          onRemoved();
          remove?.onPress();
        }}
      />
    </View>
  );
};

/** TV's Downloads: each show's header, then its episodes as rows the focus moves down */
export const DownloadListTV = ({ groups, header, onBrowse }: DownloadListProps) => {
  const ids = groups.flatMap((group) => group.ids);
  // The row after a deleted one takes the focus, as it would in a list the remote scrolls
  const [focusId, setFocusId] = useState<string | undefined>(ids[0]);
  const handOn = (id: string) => setFocusId(ids[ids.indexOf(id) + 1] ?? ids[ids.indexOf(id) - 1]);

  if (!groups.length) return <DownloadsEmpty header={header} onBrowse={onBrowse} />;
  return (
    <ScrollView
      testID="downloads-list"
      contentContainerStyle={{ paddingHorizontal: PAGE_GUTTER, paddingTop: 24, paddingBottom: 48, gap: 28 }}>
      {header}
      {groups.map((group) => (
        <View key={group.key} className="gap-3">
          <DownloadGroupHeader group={group} />
          <View className="gap-1 bg-surface p-2" style={{ borderRadius: TV_ROW.cardRadius }}>
            {group.ids.map((id) => (
              <Item key={id} id={id} focus={focusId === id} onRemoved={() => handOn(id)} />
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
};
