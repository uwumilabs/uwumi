import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { BottomSheet } from '@/components/native/sheet/BottomSheet';
import { Progress } from '@/components/native/progress/Progress';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Button } from '@/components/ui/Button';
import { IoniconsIcon } from '@/components/ui/Icons';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useWatchProgressStore } from '@/stores/useWatchProgressStore';
import { episodeNumber, type EpisodeItem } from '@/utils/episodes';
import { isTV } from '@/utils/tv';
import type { EpisodeRange } from './EpisodeStrip';

const FULL_HEIGHT = ['100%'];
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

/** The episode a typed number or title points at: by number first, else the first title containing it */
const findEpisode = (episodes: EpisodeItem[], text: string) => {
  const term = text.trim().toLowerCase();
  if (!term) return undefined;
  if (/^\d+$/.test(term)) return episodes.find((episode) => String(episodeNumber(episode)) === term);
  return episodes.find((episode) => episode.title?.toLowerCase().includes(term));
};

const QuickChip = ({ label, accent, onPress }: { label: string; accent?: boolean; onPress: () => void }) => (
  <TVFocusWrapper
    testID="goto-quick"
    focusScale={1}
    focusBorderRadius={10}
    onPress={onPress}
    className={`h-9 justify-center rounded-[10px] px-3 ${accent ? 'bg-accent/15' : 'bg-segment'}`}>
    <Text className={`text-[13px] font-semibold ${accent ? 'text-accent' : 'text-foreground'}`}>{label}</Text>
  </TVFocusWrapper>
);

interface GoToEpisodeSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  episodes: EpisodeItem[];
  ranges: EpisodeRange[];
  upNext?: EpisodeItem;
  onGo: (episode: EpisodeItem) => void;
}

/** Go to an episode by number or title, with a preview of what it finds, or jump to up next, the latest or a range */
export const GoToEpisodeSheet = ({ open, onOpenChange, episodes, ranges, upNext, onGo }: GoToEpisodeSheetProps) => {
  const theme = useCurrentTheme();
  const [text, setText] = useState('');
  const found = findEpisode(episodes, text);
  const foundIndex = found ? episodes.indexOf(found) : -1;
  const upNextIndex = upNext ? episodes.indexOf(upNext) : -1;
  const latest = episodes[episodes.length - 1];
  const first = episodes[0];

  // As a string, so progress saves don't re-render the grid unless a count changes
  const watchedKey = useWatchProgressStore((state) =>
    open
      ? ranges
          .map(({ start, end }) => {
            let count = 0;
            for (let i = start; i <= end; i++) {
              const id = episodes[i]?.uniqueId;
              if (id && state.progresses[id]?.isCompleted) count++;
            }
            return count;
          })
          .join(',')
      : '',
  );
  const watched = watchedKey.split(',').map(Number);
  const watchedTotal = watched.reduce((sum, count) => sum + (count || 0), 0);

  const go = (episode?: EpisodeItem) => {
    if (!episode) return;
    onOpenChange(false);
    setText('');
    onGo(episode);
  };
  const aired = found?.releaseDate ? new Date(found.releaseDate) : undefined;

  return (
    // Full height on phones, the number field at the top above the keyboard; Compose's sheet only skips its half-open
    // state for a full-height snap point
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      snapPoints={isTV ? undefined : FULL_HEIGHT}
      scrollable={false}
      testID="goto-sheet">
      <HUYStack className="gap-3 px-4 pb-4">
        <HUXStack className="h-9 items-center justify-between">
          <Text className="text-[17px] font-semibold text-foreground">Go to episode</Text>
          <Pressable
            testID="goto-close"
            accessibilityLabel="Close"
            className="size-11 items-center justify-center"
            style={{ marginRight: -10 }}
            onPress={() => onOpenChange(false)}>
            <IoniconsIcon name="close" size={22} color={theme.muted} />
          </Pressable>
        </HUXStack>

        <HUYStack className="gap-2">
          <Text className="text-xs text-subtle">Episode number or title</Text>
          <HUXStack className="gap-2">
            <TextInput
              testID="goto-input"
              value={text}
              onChangeText={setText}
              onSubmitEditing={() => go(found)}
              autoFocus
              returnKeyType="go"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder={upNext ? String(episodeNumber(upNext) ?? '') : '1'}
              placeholderTextColor={theme.subtle}
              className="h-[52px] min-w-0 flex-1 rounded-xl border-2 border-accent bg-segment px-3.5 text-[22px] font-bold text-foreground"
            />
            <Button
              testID="goto-go"
              className="h-[52px] w-[72px] rounded-xl"
              isDisabled={!found}
              onPress={() => go(found)}>
              <Button.Label className="text-base font-bold">Go</Button.Label>
            </Button>
          </HUXStack>
          <Text className="text-[13px] leading-[18px] text-muted" numberOfLines={2}>
            {found ? (
              <>
                <Text className="font-bold text-foreground">Ep {episodeNumber(found)}</Text>
                {[found.title, aired && !Number.isNaN(aired.getTime()) ? dateFormat.format(aired) : undefined]
                  .filter(Boolean)
                  .map((part) => ` · ${part}`)
                  .join('')}
              </>
            ) : text.trim() ? (
              'No episode by that number or title'
            ) : (
              ' '
            )}
          </Text>
        </HUYStack>

        <HUXStack className="flex-wrap gap-2">
          {upNext && <QuickChip accent label={`Up next · ${episodeNumber(upNext)}`} onPress={() => go(upNext)} />}
          {latest && <QuickChip label={`Latest · ${episodeNumber(latest)}`} onPress={() => go(latest)} />}
          {first && <QuickChip label={`First · ${episodeNumber(first)}`} onPress={() => go(first)} />}
        </HUXStack>

        {ranges.length > 0 && (
          <>
            <HUXStack className="mt-1 items-baseline justify-between">
              <Text className="text-[13px] font-semibold uppercase tracking-wider text-subtle">Ranges</Text>
              <Text className="text-xs text-subtle" style={{ fontVariant: ['tabular-nums'] }}>
                {watchedTotal.toLocaleString()} of {episodes.length.toLocaleString()} watched
              </Text>
            </HUXStack>
            <View className="flex-row flex-wrap" style={{ gap: 8 }}>
              {ranges.map((range, index) => {
                const typed = foundIndex >= range.start && foundIndex <= range.end;
                const current = upNextIndex >= range.start && upNextIndex <= range.end;
                const size = range.end - range.start + 1;
                const done = watched[index] ?? 0;
                return (
                  <TVFocusWrapper
                    key={range.start}
                    testID="goto-range"
                    focusScale={1}
                    focusBorderRadius={12}
                    onPress={() => go(episodes[range.start])}
                    className={`h-14 justify-center gap-1.5 rounded-xl px-3 ${current ? 'bg-accent/15' : 'bg-segment'} ${typed ? 'border-2 border-accent' : ''}`}
                    style={{ width: '31.5%' }}>
                    <HUXStack className="items-baseline justify-between">
                      <Text
                        className={`text-sm ${current ? 'font-bold text-accent' : typed ? 'font-bold text-foreground' : 'font-semibold text-muted'}`}
                        style={{ fontVariant: ['tabular-nums'] }}>
                        {range.label}
                      </Text>
                      {current && done < size && (
                        <Text className="text-[11px] font-semibold text-accent">
                          {done}/{size}
                        </Text>
                      )}
                    </HUXStack>
                    <Progress value={(done / size) * 100} />
                  </TVFocusWrapper>
                );
              })}
            </View>
          </>
        )}
      </HUYStack>
    </BottomSheet>
  );
};
