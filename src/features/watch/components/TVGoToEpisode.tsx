import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TVEventHandler, View } from 'react-native';
import { HUYStack } from '@/components/ui/ui-primitives';
import { useBackHandler } from '@/hooks/useBackHandler';
import { episodeNumber, episodeTitle, type EpisodeItem } from '@/utils/episodes';

const DIGITS = new Set(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
// As a TV takes a channel number: the episode opens once the digits stop
const COMMIT_MS = 1500;
const MAX_DIGITS = 4;
const NOT_FOUND_MS = 2000;

const findEpisode = (episodes: EpisodeItem[], digits: string) =>
  episodes.find((episode) => String(episodeNumber(episode)) === digits);

/**
 * TV, in the player: the remote's number keys type an episode number, which opens once they stop. Back clears it. The
 * episodes are the list on screen: the playing season of a show, every episode of an anime.
 */
export const TVGoToEpisode = ({
  episodes,
  currentUniqueId,
  enabled,
  onOpen,
}: {
  episodes: EpisodeItem[];
  currentUniqueId?: string;
  enabled: boolean;
  onOpen: (episode: EpisodeItem) => void;
}) => {
  const [typed, setTyped] = useState('');
  const [notFound, setNotFound] = useState<string | null>(null);
  const typedRef = useRef('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef({ episodes, currentUniqueId, onOpen });
  useEffect(() => {
    latest.current = { episodes, currentUniqueId, onOpen };
  });

  // The remote's keys come from outside React
  useEffect(() => {
    if (!enabled) return;
    const commit = () => {
      const digits = typedRef.current;
      typedRef.current = '';
      setTyped('');
      const match = findEpisode(latest.current.episodes, digits);
      if (!match) {
        setNotFound(digits);
        timer.current = setTimeout(() => setNotFound(null), NOT_FOUND_MS);
        return;
      }
      if (match.uniqueId !== latest.current.currentUniqueId) latest.current.onOpen(match);
    };
    const subscription = TVEventHandler.addListener(({ eventType }) => {
      if (!DIGITS.has(eventType)) return;
      clearTimeout(timer.current);
      setNotFound(null);
      typedRef.current = (typedRef.current + eventType).replace(/^0+/, '').slice(-MAX_DIGITS);
      setTyped(typedRef.current);
      if (typedRef.current) timer.current = setTimeout(commit, COMMIT_MS);
    });
    return () => {
      subscription?.remove();
      clearTimeout(timer.current);
    };
  }, [enabled]);

  useBackHandler(!!typed, () => {
    clearTimeout(timer.current);
    typedRef.current = '';
    setTyped('');
    return true;
  });

  if (!typed && !notFound) return null;
  const match = typed ? findEpisode(episodes, typed) : undefined;

  return (
    <View testID="watch-go-to-episode" pointerEvents="none" style={[StyleSheet.absoluteFill, styles.layer]}>
      <HUYStack className="min-w-[320px] items-center gap-2 rounded-3xl bg-surface px-10 py-7">
        <Text className="text-lg text-muted">Go to episode</Text>
        <Text className="text-6xl font-extrabold text-foreground" style={{ fontVariant: ['tabular-nums'] }}>
          {typed || notFound}
        </Text>
        <Text className="text-xl font-bold text-foreground" numberOfLines={1}>
          {notFound ? `There's no episode ${notFound}` : match ? episodeTitle(match) : 'Keep typing'}
        </Text>
        {!notFound && <Text className="text-base text-subtle">Opens when you stop typing · Back clears</Text>}
      </HUYStack>
    </View>
  );
};

const styles = StyleSheet.create({
  // Over the player's views, which are flattened into the screen's (its centre controls sit at zIndex 9999)
  layer: { zIndex: 10000, alignItems: 'center', justifyContent: 'center' },
});
