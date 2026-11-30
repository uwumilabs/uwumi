import React, { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { BottomSheet } from '@/components/native/sheet/BottomSheet';
import { Switch } from '@/components/native/switch/Switch';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Button } from '@/components/ui/Button';
import { TabRow } from '@/components/ui/HorizontalTabs';
import { HUYStack } from '@/components/ui/ui-primitives';
import {
  type InvertTapZones,
  type ReaderBackground,
  type ReadingMode,
  type TapZonesLayout,
  READING_MODES,
  useReaderSettingsStore,
} from '@/stores/useReaderSettingsStore';
import { isTV } from '@/utils/tv';
import { useReaderStore } from '@/features/reader/stores/useReaderStore';

// The same choices, in the same words, as Settings › Reader
const BACKGROUNDS: { key: ReaderBackground; label: string }[] = [
  { key: 'theme', label: 'App theme' },
  { key: 'black', label: 'Black' },
  { key: 'gray', label: 'Gray' },
  { key: 'white', label: 'White' },
];
const PADDINGS = [0, 5, 10, 15, 20, 25].map((value) => ({ key: String(value), label: `${value}%` }));
const TAP_ZONES: { value: TapZonesLayout; label: string }[] = [
  { value: 'l-shaped', label: 'L shaped' },
  { value: 'kindlish', label: 'Kindle-ish' },
  { value: 'edge', label: 'Edge' },
  { value: 'right-left', label: 'Right and left' },
  { value: 'disabled', label: 'Disabled' },
];
const INVERTS: { key: InvertTapZones; label: string }[] = [
  { key: 'none', label: 'None' },
  { key: 'horizontal', label: 'Horizontal' },
  { key: 'vertical', label: 'Vertical' },
  { key: 'both', label: 'Both' },
];

const FULL_HEIGHT = ['100%'];

const SectionLabel = ({ children }: { children: string }) => (
  <Text className="pb-2 pt-4 text-xs font-semibold uppercase tracking-wider text-subtle">{children}</Text>
);

const RowLabel = ({ children }: { children: string }) => (
  <Text className="pb-2 pt-1 text-[15px] text-foreground">{children}</Text>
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

interface ReaderSettingsSheetProps {
  readingMode: ReadingMode;
  /** Mode changes go through the reader, which keeps the page on screen */
  onModeChange: (mode: ReadingMode) => void;
}

const SettingsSheet = ({ open, readingMode, onModeChange }: ReaderSettingsSheetProps & { open: boolean }) => {
  const setSettingsOpen = useReaderStore((state) => state.setSettingsOpen);
  const showHint = useReaderStore((state) => state.showHint);
  const background = useReaderSettingsStore((state) => state.background);
  const keepScreenOn = useReaderSettingsStore((state) => state.keepScreenOn);
  const showPageNumber = useReaderSettingsStore((state) => state.showPageNumber);
  const sidePadding = useReaderSettingsStore((state) => state.sidePadding);
  const tapZones = useReaderSettingsStore((state) => state.tapZones);
  const invertTapZones = useReaderSettingsStore((state) => state.invertTapZones);
  const update = useReaderSettingsStore((state) => state.update);
  const { paged, horizontal, rtl, gaps } = READING_MODES[readingMode];

  return (
    <BottomSheet
      open={open}
      onOpenChange={setSettingsOpen}
      // Compose's sheet opens half-expanded, which would leave the tap zones under the navigation bar
      snapPoints={Platform.OS === 'android' && !isTV ? FULL_HEIGHT : undefined}
      testID="reader-settings-sheet">
      <HUYStack className="px-4 pb-4">
        <Text className="pt-1 text-xl font-bold text-foreground">Reader settings</Text>

        <SectionLabel>Reading mode</SectionLabel>
        {paged && horizontal && (
          <>
            <RowLabel>Page direction</RowLabel>
            <TabRow
              look="pill"
              testID="reader-settings-direction"
              tabs={[
                { key: 'paged-ltr', label: 'Left to right' },
                { key: 'paged-rtl', label: 'Right to left' },
              ]}
              value={rtl ? 'paged-rtl' : 'paged-ltr'}
              onChange={(mode) => onModeChange(mode as ReadingMode)}
            />
          </>
        )}
        {!paged && (
          <>
            <ToggleRow
              testID="reader-settings-gaps"
              label="Gaps between pages"
              value={gaps}
              onChange={(value) => onModeChange(value ? 'long-strip-gaps' : 'long-strip')}
            />
            {/* TV lays the strip out in a column of its own */}
            {!isTV && (
              <>
                <RowLabel>Side padding</RowLabel>
                <TabRow
                  look="pill"
                  testID="reader-settings-padding"
                  tabs={PADDINGS}
                  value={String(sidePadding)}
                  onChange={(value) => update({ sidePadding: Number(value) })}
                />
              </>
            )}
          </>
        )}
        {paged && !horizontal && <Text className="text-sm text-muted">Pages turn top to bottom.</Text>}

        <SectionLabel>Display</SectionLabel>
        <RowLabel>Background</RowLabel>
        <TabRow
          look="pill"
          testID="reader-settings-background"
          tabs={BACKGROUNDS}
          value={background}
          onChange={(value) => update({ background: value as ReaderBackground })}
        />
        <ToggleRow
          testID="reader-settings-keep-screen-on"
          label="Keep screen on"
          value={keepScreenOn}
          onChange={(value) => update({ keepScreenOn: value })}
        />
        <ToggleRow
          testID="reader-settings-page-number"
          label="Show page number"
          value={showPageNumber}
          onChange={(value) => update({ showPageNumber: value })}
        />

        {/* TV turns pages with the remote, not taps */}
        {!isTV && (
          <>
            <SectionLabel>Tap zones</SectionLabel>
            {TAP_ZONES.map(({ value, label }) => {
              const selected = value === tapZones;
              return (
                <TVFocusWrapper
                  key={value}
                  testID="reader-settings-tap-zones"
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => update({ tapZones: value })}
                  className="flex-row items-center gap-3.5 py-2.5">
                  <View
                    className={`size-[22px] items-center justify-center rounded-full border-2 ${selected ? 'border-accent' : 'border-subtle'}`}>
                    {selected && <View className="size-2.5 rounded-full bg-accent" />}
                  </View>
                  <Text className="text-base text-foreground">{label}</Text>
                </TVFocusWrapper>
              );
            })}
            {tapZones !== 'disabled' && (
              <>
                <RowLabel>Invert</RowLabel>
                <TabRow
                  look="pill"
                  testID="reader-settings-invert"
                  tabs={INVERTS}
                  value={invertTapZones}
                  onChange={(value) => update({ invertTapZones: value as InvertTapZones })}
                />
                <Button
                  testID="reader-settings-show-zones"
                  variant="ghost"
                  className="mt-2 self-start px-0"
                  onPress={showHint}>
                  <Button.Label className="text-[15px] font-semibold text-accent">Show the tap zones</Button.Label>
                </Button>
              </>
            )}
          </>
        )}
      </HUYStack>
    </BottomSheet>
  );
};

/**
 * The reader settings, over the pages: the ones Settings › Reader keeps, changed without leaving the chapter. The
 * page direction and the strip's gaps are the reading mode's details; the bar picks the mode itself.
 */
export const ReaderSettingsSheet = (props: ReaderSettingsSheetProps) => {
  const open = useReaderStore((state) => state.settings);
  // Mounted at the first open, and kept for the sheet's closing
  const [opened, setOpened] = useState(open);
  if (open && !opened) setOpened(true);
  return opened ? <SettingsSheet {...props} open={open} /> : null;
};
