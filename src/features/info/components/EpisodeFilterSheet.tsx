import React from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { BottomSheet } from '@/components/native/sheet/BottomSheet';
import { Switch } from '@/components/native/switch/Switch';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { TabRow } from '@/components/ui/HorizontalTabs';
import { IoniconsIcon } from '@/components/ui/Icons';
import { HUXStack, HUYStack, RippleButton } from '@/components/ui/ui-primitives';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import {
  type EpisodeOrder,
  type EpisodeRows,
  type FillerFilter,
  type ShowFilterControls,
} from '@/stores/useEpisodeFilterStore';
import { useProviders, useProviderStore } from '@/stores/useProviderStore';
import type { EpisodeContext } from '@/utils/episodes';
import { isTV } from '@/utils/tv';
import { useExtensionStatuses, type ExtensionStatus } from '@/features/info/hooks/useExtensionStatus';
import { MediaType } from '@/constants/types';

const SectionLabel = ({ children }: { children: string }) => (
  <Text className="pb-2 pt-4 text-xs font-semibold uppercase tracking-wider text-subtle">{children}</Text>
);

const ToggleRow = ({
  label,
  value,
  onChange,
  testID,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  testID: string;
}) => (
  // On TV the whole row toggles, so the D-pad lands on the row; on phones the switch takes the tap itself
  <TVFocusWrapper
    testID={testID}
    focusScale={1}
    focusBorderRadius={12}
    onPress={isTV ? () => onChange(!value) : undefined}
    className="h-[52px] flex-row items-center justify-between">
    <Text className="text-base text-foreground">{label}</Text>
    <Switch value={value} onValueChange={isTV ? undefined : onChange} testID={`${testID}-switch`} />
  </TVFocusWrapper>
);

interface EpisodeFilterSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  context: EpisodeContext;
  /** Rows by default for this media type */
  defaultRows: EpisodeRows;
  /** Anime mark filler episodes; TMDB's don't */
  hasFiller: boolean;
  /** A manga's chapters: unread only, the order and the source */
  chapters?: boolean;
  /** The show's filters (`useShowFilters`) */
  filters: ShowFilterControls;
}

/** The episode list's filters, order, row style and source, in one sheet */
const FULL_HEIGHT = ['100%'];

export const EpisodeFilterSheet = ({
  open,
  onOpenChange,
  context,
  defaultRows,
  hasFiller,
  chapters = false,
  filters,
}: EpisodeFilterSheetProps) => {
  const theme = useCurrentTheme();
  const providers = useProviders()[context.mediaType];
  const setProvider = useProviderStore((state) => state.setProvider);
  // Only while open: closed, it would keep a query observer per extension, re-rendering with each
  const statuses = useExtensionStatuses(context, open ? providers.map(({ value }) => value) : []);
  const rows = filters.rows ?? defaultRows;

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      // Compose's sheet opens half-expanded, which leaves the Rows choice under the navigation bar
      snapPoints={Platform.OS === 'android' ? FULL_HEIGHT : undefined}
      testID="episode-filter-sheet">
      <HUYStack className="px-4 pb-4">
        <HUXStack className="items-center justify-between pt-1">
          <Text className="text-xl font-bold text-foreground">{chapters ? 'Chapters' : 'Episodes'}</Text>
          <HUXStack className="items-center gap-4">
            <Pressable testID="episode-filter-reset" onPress={filters.reset} hitSlop={8}>
              <Text className="text-base font-semibold text-accent">Reset</Text>
            </Pressable>
            {/* Android closes it with Back */}
            {Platform.OS === 'ios' && (
              <RippleButton
                testID="episode-filter-close"
                accessibilityRole="button"
                accessibilityLabel="Close"
                className="size-10 items-center justify-center rounded-full bg-surface p-0"
                onPress={() => onOpenChange(false)}>
                <IoniconsIcon name="close" size={20} color={theme.muted} />
              </RippleButton>
            )}
          </HUXStack>
        </HUXStack>

        <SectionLabel>Show</SectionLabel>
        <ToggleRow
          testID="episode-filter-unwatched"
          label={chapters ? 'Unread only' : 'Unwatched only'}
          value={filters.unwatchedOnly}
          onChange={(unwatchedOnly) => filters.set({ unwatchedOnly })}
        />
        {!chapters && (
          <ToggleRow
            testID="episode-filter-downloaded"
            label="Downloaded only"
            value={filters.downloadedOnly}
            onChange={(downloadedOnly) => filters.set({ downloadedOnly })}
          />
        )}
        {hasFiller && !chapters && (
          <HUXStack className="h-[52px] items-center justify-between">
            <Text className="text-base text-foreground">Filler</Text>
            <View className="w-[180px]">
              <TabRow
                look="pill"
                testID="episode-filter-filler"
                tabs={[
                  { key: 'show', label: 'Show' },
                  { key: 'hide', label: 'Hide' },
                  { key: 'only', label: 'Only' },
                ]}
                value={filters.filler}
                onChange={(filler) => filters.set({ filler: filler as FillerFilter })}
              />
            </View>
          </HUXStack>
        )}

        <SectionLabel>Order</SectionLabel>
        <TabRow
          look="pill"
          testID="episode-filter-order"
          tabs={[
            { key: 'oldest', label: 'Oldest first' },
            { key: 'newest', label: 'Newest first' },
          ]}
          value={filters.order}
          onChange={(order) => filters.set({ order: order as EpisodeOrder })}
        />

        {!chapters && <SectionLabel>Rows</SectionLabel>}
        {!chapters && (
          <HUXStack className="gap-2">
            {(['compact', 'thumbnails'] as const).map((style) => {
              const selected = rows === style;
              return (
                <TVFocusWrapper
                  key={style}
                  testID="episode-filter-rows"
                  focusScale={1}
                  focusBorderRadius={12}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => filters.set({ rows: style })}
                  className={`flex-1 gap-2.5 rounded-xl border-2 bg-surface p-3 ${selected ? 'border-accent' : 'border-transparent'}`}>
                  {/* A sketch of the rows: number bars, or stills beside the lines */}
                  <HUYStack className="gap-1.5">
                    {[0, 1, 2].slice(0, style === 'compact' ? 3 : 2).map((line) => (
                      <HUXStack key={line} className="items-center gap-1.5">
                        <View
                          className="rounded-sm bg-foreground/30"
                          style={style === 'compact' ? { width: 22, height: 4 } : { width: 34, height: 18 }}
                        />
                        <View className="h-1 flex-1 rounded-sm bg-foreground/20" />
                      </HUXStack>
                    ))}
                  </HUYStack>
                  <Text className={`text-[13px] font-semibold ${selected ? 'text-foreground' : 'text-muted'}`}>
                    {style === 'compact' ? 'Compact' : 'With thumbnails'}
                  </Text>
                </TVFocusWrapper>
              );
            })}
          </HUXStack>
        )}

        {providers.length > 1 && (
          <>
            <SectionLabel>{context.mediaType === MediaType.MANGA ? 'Source' : 'Extension'}</SectionLabel>
            {providers.map(({ name, value }) => {
              const selected = value === context.provider;
              const status = statuses[value] as ExtensionStatus | undefined;
              return (
                <TVFocusWrapper
                  key={value}
                  testID="episode-filter-source"
                  focusScale={1}
                  focusBorderRadius={12}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => setProvider(context.mediaType, value)}
                  className="flex-row items-center gap-3.5 py-2.5">
                  <View
                    className={`size-[22px] items-center justify-center rounded-full border-2 ${selected ? 'border-accent' : 'border-subtle'}`}>
                    {selected && <View className="size-2.5 rounded-full bg-accent" />}
                  </View>
                  <HUYStack className="flex-1">
                    <Text className="text-base text-foreground">{name}</Text>
                    {/* Statuses are read only while the sheet is open */}
                    {status && (
                      <Text
                        className={`text-[13px] ${status.tone === 'found' ? 'text-success' : status.tone === 'failed' ? 'text-danger' : 'text-subtle'}`}>
                        {status.text}
                      </Text>
                    )}
                  </HUYStack>
                </TVFocusWrapper>
              );
            })}
          </>
        )}
      </HUYStack>
    </BottomSheet>
  );
};
