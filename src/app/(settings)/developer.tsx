import React, { useState } from 'react';
import { Platform, ScrollView, Share, Text } from 'react-native';
import * as Application from 'expo-application';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Accordion, useToast } from '@/components/ui/heroui';
import { IoniconsIcon } from '@/components/ui/Icons';
import { ListEmptyState } from '@/components/ui/ListEmptyState';
import { Separator } from '@/components/native/separator/Separator';
import { showUndoToast } from '@/components/ui/UndoToast';
import { HUXStack, HUYStack, ThemedView } from '@/components/ui/ui-primitives';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { APP_VERSION } from '@/features/updates/hooks/useUpdateChecker';
import { runningOtaVersion } from '@/features/updates/hooks/useOtaUpdates';
import { clearErrorLog, restoreErrorLog, useErrorLogStore, type LogEntry } from '@/stores/useErrorLogStore';
import { isTV } from '@/utils/tv';

// Longer than three lines of the row's text
const LONG_MESSAGE = 120;
// Where a row's text starts: its trigger's margin (m-1.5) plus padding (px-2)
const TEXT_INSET = 14;
const MONO = Platform.select({ ios: 'Menlo', default: 'monospace' });

const pad = (n: number) => String(n).padStart(2, '0');

const timestamp = (at: number) => {
  const date = new Date(at);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

const shortTime = (at: number) =>
  new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

const system = () =>
  Platform.OS === 'android'
    ? `Android ${String(Platform.constants.Release)} (API ${Platform.Version})`
    : `iOS ${Platform.Version}`;

// The device's name is left out: it's often its owner's
const report = (entries: LogEntry[]) =>
  [
    `uwumi ${APP_VERSION}${Application.nativeBuildVersion ? ` (${Application.nativeBuildVersion})` : ''} · bundle ${__DEV__ ? 'Metro' : (runningOtaVersion ?? 'built-in')}`,
    `${system()}${isTV ? ' · TV' : ''}`,
    '',
    ...entries.map((entry) =>
      [
        `[${timestamp(entry.at)}] ${entry.level} · ${entry.source}${entry.count > 1 ? ` ×${entry.count}` : ''}`,
        entry.message,
        ...(entry.detail ? [entry.detail.replace(/^/gm, '  ')] : []),
        '',
      ].join('\n'),
    ),
  ].join('\n');

// No animations: the list mounts up to 100 items at once and Clear drops them all, which layout animations can't take
// (Fabric's addViewAt crash)
const EntryItem = ({ entry }: { entry: LogEntry }) => {
  const theme = useCurrentTheme();
  const error = entry.level === 'error';
  const expandable = !!entry.detail || entry.message.length > LONG_MESSAGE;

  return (
    <Accordion.Item value={entry.id}>
      {({ isExpanded }) => (
        <>
          <Accordion.Trigger asChild>
            {/* Inset by a margin, so the TV ring is drawn inside the item the accordion clips */}
            <TVFocusWrapper
              testID="developer-entry"
              focusScale={1}
              focusBorderRadius={12}
              className="m-1.5 flex-col items-stretch gap-1.5 rounded-xl px-2 py-1.5">
              <HUXStack className="items-center gap-2">
                <IoniconsIcon
                  name={error ? 'alert-circle' : 'warning'}
                  size={16}
                  color={error ? theme.danger : theme.warning}
                />
                <Text className="flex-1 text-xs text-subtle" numberOfLines={1}>
                  {`${error ? 'Error' : 'Warning'} · ${entry.source} · ${shortTime(entry.at)}`}
                </Text>
                {entry.count > 1 && <Text className="text-xs text-subtle">{`×${entry.count}`}</Text>}
                {expandable && <Accordion.Indicator />}
              </HUXStack>
              <Text className="text-sm text-foreground" numberOfLines={isExpanded ? undefined : 3}>
                {entry.message}
              </Text>
            </TVFocusWrapper>
          </Accordion.Trigger>
          {!!entry.detail && (
            <Accordion.Content className="px-3.5 pb-3">
              <Text selectable className="text-xs text-muted" style={{ fontFamily: MONO }}>
                {entry.detail}
              </Text>
            </Accordion.Content>
          )}
        </>
      )}
    </Accordion.Item>
  );
};

/**
 * The last errors and warnings, for a bug report. What's saved is already redacted (useErrorLogStore), so the screen
 * shows and shares it as it is.
 */
const Developer = () => {
  const entries = useErrorLogStore((state) => state.entries);
  const { toast } = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const errors = entries.filter((entry) => entry.level === 'error').length;
  const warnings = entries.length - errors;

  const clear = () => {
    const before = clearErrorLog();
    showUndoToast(toast, 'Log cleared', () => restoreErrorLog(before));
  };

  return (
    <ThemedView testID="developer-screen">
      <ScrollView contentContainerClassName="gap-3 px-4 pb-24 pt-4" showsVerticalScrollIndicator={false}>
        <HUYStack className="gap-1 pb-1">
          <Text className="px-1 text-xs font-semibold uppercase tracking-wider text-foreground/60">
            Errors and warnings
          </Text>
          <Text className="px-1 text-sm text-muted">
            The last 100, kept on this device. Links keep only their site, and keys, tokens, cookies, addresses and file
            paths are removed before anything is saved. Nothing is recorded in incognito.
          </Text>
        </HUYStack>
        {entries.length === 0 ? (
          <ListEmptyState
            testID="developer-empty"
            icon="checkmark-circle-outline"
            title="No errors or warnings"
            description="When something goes wrong, it shows up here."
          />
        ) : (
          <>
            <HUXStack className="items-center gap-2">
              <Text className="flex-1 px-1 text-sm text-foreground">
                {[
                  errors && `${errors} error${errors === 1 ? '' : 's'}`,
                  warnings && `${warnings} warning${warnings === 1 ? '' : 's'}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
              {/* A TV has nothing to share to */}
              {!isTV && (
                <Button
                  testID="developer-share"
                  size="sm"
                  variant="outline"
                  onPress={() => void Share.share({ message: report(entries) })}>
                  <Button.Label>Share</Button.Label>
                </Button>
              )}
              <Button
                testID="developer-clear"
                size="sm"
                variant="ghost"
                onPress={() => (isTV ? setConfirmOpen(true) : clear())}>
                <Button.Label>Clear</Button.Label>
              </Button>
            </HUXStack>
            <Accordion selectionMode="multiple" variant="surface" animation="disable-all" hideSeparator>
              {entries.flatMap((entry, index) => [
                ...(index > 0 ? [<Separator key={`separator-${entry.id}`} inset={TEXT_INSET} />] : []),
                <EntryItem key={entry.id} entry={entry} />,
              ])}
            </Accordion>
          </>
        )}
      </ScrollView>
      {/* A remote can't reach Undo, so TV asks first */}
      {isTV && (
        <ConfirmDialog
          testID="developer-clear-dialog"
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title="Clear the log?"
          description="Removes every error and warning saved on this device."
          confirmText="Clear"
          onConfirm={() => {
            clearErrorLog();
            setConfirmOpen(false);
          }}
        />
      )}
    </ThemedView>
  );
};

export default Developer;
