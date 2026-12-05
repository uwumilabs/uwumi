import React, { useEffect, useState } from 'react';
import { Text, TVEventHandler, View } from 'react-native';
import { DialogContent } from '@/components/ui/DialogContent';
import { Dialog } from '@/components/ui/heroui';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { IoniconsIcon } from '@/components/ui/Icons';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { useMinutesLeft } from '@/features/info/hooks/useContinueTarget';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { episodeNumber, type EpisodeItem } from '@/utils/episodes';
import { focusOnMount } from '@/utils/tv';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'delete', '0', 'go'] as const;

const PadKey = ({
  value,
  focus,
  disabled,
  onPress,
}: {
  value: (typeof KEYS)[number];
  focus?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) => {
  const theme = useCurrentTheme();
  const go = value === 'go';
  return (
    <TVFocusWrapper
      testID={`tv-pad-${value}`}
      ref={focus ? focusOnMount : undefined}
      disabled={disabled}
      focusBorderRadius={12}
      accessibilityLabel={value === 'delete' ? 'Delete' : undefined}
      onPress={onPress}
      className={`h-[42px] w-20 items-center justify-center rounded-xl ${go ? 'bg-accent' : 'bg-segment'}`}
      style={disabled ? { opacity: 0.4 } : undefined}>
      {value === 'delete' ? (
        <IoniconsIcon name="backspace-outline" size={20} color={theme.muted} />
      ) : (
        <Text className={`text-lg font-bold ${go ? 'text-accent-foreground' : 'text-foreground'}`}>
          {go ? 'Go' : value}
        </Text>
      )}
    </TVFocusWrapper>
  );
};

const JumpTo = ({
  label,
  detail,
  accent,
  onPress,
}: {
  label: string;
  detail?: string;
  accent?: boolean;
  onPress: () => void;
}) => (
  <TVFocusWrapper
    testID="tv-pad-jump"
    focusScale={1}
    focusBorderRadius={12}
    onPress={onPress}
    className={`h-[42px] justify-center rounded-xl px-4 ${accent ? 'bg-accent/15' : 'bg-segment'}`}>
    <Text className={`text-[13px] font-bold ${accent ? 'text-accent' : 'text-foreground'}`}>{label}</Text>
    {!!detail && <Text className="text-[11px] text-subtle">{detail}</Text>}
  </TVFocusWrapper>
);

interface GoToEpisodeTVProps {
  open: boolean;
  /** A digit typed on the remote that opened the pad */
  initial: string;
  onClose: () => void;
  episodes: EpisodeItem[];
  upNext?: EpisodeItem;
  onGo: (episode: EpisodeItem) => void;
}

/** Go to an episode by number on TV: a number pad the D-pad moves through, as the remote's number keys type */
export const GoToEpisodeTV = ({ open, initial, onClose, episodes, upNext, onGo }: GoToEpisodeTVProps) => {
  const [typed, setTyped] = useState(initial);
  // Reopened with another digit: start from it. Done while rendering, so the pad never shows the old number
  const [opened, setOpened] = useState(open);
  if (open !== opened) {
    setOpened(open);
    if (open) setTyped(initial);
  }
  // While open, the remote's number keys type into it
  useEffect(() => {
    if (!open) return;
    const subscription = TVEventHandler.addListener(({ eventType }) => {
      if (/^[0-9]$/.test(eventType)) setTyped((text) => (text + eventType).slice(0, 5));
    });
    return () => subscription?.remove();
  }, [open]);
  const theme = useCurrentTheme();
  const upNextLeft = useMinutesLeft(upNext?.uniqueId as string | undefined);
  const found = typed ? episodes.find((episode) => String(episodeNumber(episode)) === typed) : undefined;
  const latest = episodes[episodes.length - 1];
  const aired = found?.releaseDate ? new Date(found.releaseDate) : undefined;

  const press = (key: (typeof KEYS)[number]) => {
    if (key === 'delete') setTyped((text) => text.slice(0, -1));
    else if (key === 'go') {
      if (found) onGo(found);
    } else setTyped((text) => (text + key).slice(0, 5));
  };

  return (
    <Dialog isOpen={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="bg-black/60" />
        <DialogContent className="w-full max-w-[640px] self-center rounded-3xl bg-surface p-6" testID="tv-jump-pad">
          <HUYStack className="gap-4">
            <Dialog.Title className="text-xl font-extrabold text-foreground">Go to episode</Dialog.Title>
            <HUXStack className="h-[52px] items-center gap-0.5 rounded-xl border-2 border-accent bg-segment px-4">
              <Text className="text-[32px] font-bold text-foreground" style={{ fontVariant: ['tabular-nums'] }}>
                {typed}
              </Text>
              <View className="h-[30px] w-0.5 bg-accent" />
              <Text className="ml-auto text-[13px] text-subtle">of {episodes.length.toLocaleString()}</Text>
            </HUXStack>
            <Text className="text-[13px] leading-[18px] text-muted" numberOfLines={1}>
              {found
                ? [
                    `Ep ${episodeNumber(found)}`,
                    found.title,
                    aired && !Number.isNaN(aired.getTime()) && dateFormat.format(aired),
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : typed
                  ? 'No episode by that number'
                  : 'Type a number'}
            </Text>
            <HUXStack className="gap-6">
              <View className="flex-row flex-wrap gap-2" style={{ width: 256 }}>
                {KEYS.map((key) => (
                  <PadKey
                    key={key}
                    value={key}
                    focus={key === (typed ? 'go' : '1')}
                    disabled={key === 'go' && !found}
                    onPress={() => press(key)}
                  />
                ))}
              </View>
              <HUYStack className="flex-1 gap-2">
                <Text className="text-[11px] font-bold uppercase tracking-widest text-subtle">Jump to</Text>
                {upNext && (
                  <JumpTo
                    accent
                    label={`Up next · ${episodeNumber(upNext)}`}
                    detail={upNextLeft ? `${upNextLeft} min left` : undefined}
                    onPress={() => onGo(upNext)}
                  />
                )}
                {latest && <JumpTo label={`Latest · ${episodeNumber(latest)}`} onPress={() => onGo(latest)} />}
                {episodes[0] && (
                  <JumpTo label={`First · ${episodeNumber(episodes[0])}`} onPress={() => onGo(episodes[0])} />
                )}
                <Text className="mt-auto text-xs leading-4 text-subtle" style={{ color: theme.subtle }}>
                  Number keys on the remote type here too.
                </Text>
              </HUYStack>
            </HUXStack>
          </HUYStack>
        </DialogContent>
      </Dialog.Portal>
    </Dialog>
  );
};
