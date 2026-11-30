import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Button,
  ContextMenu,
  HStack,
  Host,
  Image,
  List,
  RNHostView,
  Section,
  Spacer,
  SwipeActions,
  Text,
  VStack,
} from '@expo/ui/swift-ui';
import {
  accessibilityIdentifier,
  accessibilityLabel,
  background,
  buttonStyle,
  contentShape,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  listRowBackground,
  listRowInsets,
  listRowSeparatorTint,
  listStyle,
  onTapGesture,
  padding,
  scrollContentBackground,
  shapes,
  strokeBorder,
  tint as tintModifier,
} from '@expo/ui/swift-ui/modifiers';
import { EpisodeThumbnail } from '@/components/media/EpisodeThumbnail';
import type { MenuAction } from '@/components/native/context-menu/MenuDialog';
import { MENU_ICONS } from '@/components/native/context-menu/menuIcons';
import { ProgressLine } from '@/components/native/progress/Progress';
import { Image as RNImage } from '@/components/ui/Image';
import type { DownloadGroup } from '@/features/downloads/model';
import { useDownloadRow, type DownloadRowView } from '@/features/downloads/hooks/useDownloadRow';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { infoHref } from '@/utils/routes';
import { DownloadsEmpty } from './DownloadsEmpty';
import { GROUP, ROW, type DownloadListProps } from './shared';

// Swipe buttons take a fill (`tint`, the theme's): their label is always white, so a destructive one keeps the
// system red, which the theme's pale dark-mode danger would leave unreadable. Menu items stay UIKit's own
const menuButtons = (actions: MenuAction[], tint?: string) =>
  actions.map((action) => (
    <Button
      key={action.label}
      label={action.label}
      systemImage={MENU_ICONS[action.icon].ios}
      role={action.destructive ? 'destructive' : undefined}
      onPress={action.onPress}
      modifiers={tint && !action.destructive ? [tintModifier(tint)] : undefined}
    />
  ));

const End = ({ end }: { end: DownloadRowView['end'] }) => {
  const theme = useCurrentTheme();
  if (!end) return null;
  if (end.kind === 'done') {
    return (
      <Image systemName="checkmark" size={17} color={theme.success} modifiers={[accessibilityLabel('Downloaded')]} />
    );
  }
  if (end.kind === 'cancel') {
    return (
      <Button
        onPress={end.onPress}
        modifiers={[
          buttonStyle('plain'),
          accessibilityLabel(end.label),
          accessibilityIdentifier('download-card-cancel'),
        ]}>
        <Image
          systemName="xmark"
          size={13}
          color={theme.foreground}
          modifiers={[frame({ width: ROW.endSize, height: ROW.endSize }), background(theme.segment, shapes.circle())]}
        />
      </Button>
    );
  }
  return (
    <Button
      onPress={end.onPress}
      modifiers={[buttonStyle('plain'), accessibilityLabel(end.label), accessibilityIdentifier('download-card-retry')]}>
      <Text
        modifiers={[
          font({ size: 13, weight: 'semibold' }),
          foregroundStyle(theme.foreground),
          padding({ horizontal: 12 }),
          frame({ height: 32 }),
          contentShape(shapes.roundedRectangle({ cornerRadius: 9 })),
          strokeBorder({ content: theme.border, shape: 'roundedRectangle', cornerRadius: 9 }),
        ]}>
        Retry
      </Text>
    </Button>
  );
};

/** A download: a tap plays it, a swipe or a long press shows its actions */
const Item = ({ id }: { id: string }) => {
  const theme = useCurrentTheme();
  const row = useDownloadRow(id);
  const tone = { muted: theme.muted, subtle: theme.subtle, danger: theme.danger }[row.tone];
  const content = (
    <HStack
      spacing={ROW.gap}
      modifiers={[contentShape(shapes.rectangle()), ...(row.onPress ? [onTapGesture(row.onPress)] : [])]}>
      <RNHostView matchContents>
        <View style={{ opacity: row.imageOpacity }}>
          <EpisodeThumbnail
            image={row.image}
            uniqueId={row.uniqueId}
            width={ROW.thumbnailWidth}
            height={ROW.thumbnailHeight}
            radius={ROW.thumbnailRadius}
          />
        </View>
      </RNHostView>
      {/* The row's id goes on its texts: on the HStack, SwiftUI would give it to the buttons too, over their own */}
      <VStack
        alignment="leading"
        spacing={row.progress ? 5 : 2}
        modifiers={[frame({ maxWidth: Infinity, alignment: 'leading' }), accessibilityIdentifier('download-card')]}>
        <Text
          modifiers={[
            font({ size: ROW.titleSize, weight: 'semibold' }),
            foregroundStyle(theme.foreground),
            lineLimit(1),
          ]}>
          {row.title}
        </Text>
        {row.progress ? <ProgressLine value={row.progress.value} indeterminate={row.progress.indeterminate} /> : null}
        <Text modifiers={[font({ size: ROW.detailSize }), foregroundStyle(tone), lineLimit(1)]}>{row.detail}</Text>
      </VStack>
      <End end={row.end} />
    </HStack>
  );
  return (
    <SwipeActions
      modifiers={[
        listRowBackground(theme.surface),
        listRowInsets({
          top: ROW.paddingVertical,
          bottom: ROW.paddingVertical,
          leading: ROW.paddingHorizontal,
          trailing: ROW.paddingHorizontal,
        }),
        listRowSeparatorTint(theme.separator),
      ]}>
      <ContextMenu>
        <ContextMenu.Items>{menuButtons(row.actions)}</ContextMenu.Items>
        <ContextMenu.Trigger>{content}</ContextMenu.Trigger>
      </ContextMenu>
      <SwipeActions.Actions edge="trailing" allowsFullSwipe={false}>
        {menuButtons(row.actions.filter(({ icon }) => icon !== 'play').reverse(), theme.default)}
      </SwipeActions.Actions>
    </SwipeActions>
  );
};

/** A show above its downloads; a tap opens its page */
const GroupHeader = ({ group }: { group: DownloadGroup }) => {
  const theme = useCurrentTheme();
  const router = useRouter();
  const { info } = group;
  return (
    <HStack
      spacing={10}
      modifiers={[
        contentShape(shapes.rectangle()),
        padding({ bottom: 4 }),
        ...(info ? [onTapGesture(() => router.push(infoHref(info))), accessibilityIdentifier('download-group')] : []),
      ]}>
      <RNHostView matchContents>
        <View
          className="overflow-hidden bg-default"
          style={{ width: GROUP.posterWidth, height: GROUP.posterHeight, borderRadius: GROUP.posterRadius }}>
          {group.image ? <RNImage source={group.image} style={{ width: '100%', height: '100%' }} /> : null}
        </View>
      </RNHostView>
      <VStack alignment="leading" spacing={1}>
        <Text
          modifiers={[
            font({ size: GROUP.titleSize, weight: 'bold' }),
            foregroundStyle(theme.foreground),
            lineLimit(1),
          ]}>
          {group.title}
        </Text>
        <Text modifiers={[font({ size: GROUP.summarySize }), foregroundStyle(theme.subtle), lineLimit(1)]}>
          {group.summary}
        </Text>
      </VStack>
      <Spacer />
      {info ? <Image systemName="chevron.right" size={14} color={theme.subtle} /> : null}
    </HStack>
  );
};

/** Downloads by show in one native list: a section per show, its episodes as rows */
export const DownloadList = ({ groups, header, onBrowse }: DownloadListProps) => {
  if (!groups.length) return <DownloadsEmpty header={header} onBrowse={onBrowse} />;
  return (
    <View testID="downloads-list" className="flex-1">
      <View className="px-4 pt-3">{header}</View>
      <Host style={{ flex: 1 }}>
        <List modifiers={[listStyle('insetGrouped'), scrollContentBackground('hidden')]}>
          {groups.map((group) => (
            <Section key={group.key} header={<GroupHeader group={group} />}>
              {group.ids.map((id) => (
                <Item key={id} id={id} />
              ))}
            </Section>
          ))}
        </List>
      </Host>
    </View>
  );
};
