import { useShownTitle } from '@/api/infoQueries';
import { useToast } from '@/components/ui/heroui';
import { showUndoToast } from '@/components/ui/UndoToast';
import { downloadEpisodes } from '@/features/downloads/bulk';
import { useEpisodeSelectionStore } from '@/features/info/stores/useEpisodeSelectionStore';
import { useEpisodeList } from '@/hooks/useEpisodeList';
import { haptics } from '@/lib/haptics';
import { useWatchProgressStore } from '@/stores/useWatchProgressStore';
import { episodeNumber, type EpisodeItem } from '@/utils/episodes';

/** The same key the list uses for a row */
export const episodeKey = (item: EpisodeItem) => item.id ?? item.uniqueId ?? String(episodeNumber(item));

const count = (n: number) => `${n.toLocaleString()} episode${n === 1 ? '' : 's'}`;
const idsOf = (items: EpisodeItem[]) => items.flatMap(({ uniqueId }) => (uniqueId ? [uniqueId as string] : []));

/**
 * What the selection's toolbar does, on every platform: mark the episodes watched or not (with Undo), mark everything
 * up to the last one watched, download them, or open one's actions
 */
export const useSelectionActions = () => {
  const { toast } = useToast();
  const { episodes, context } = useEpisodeList();
  const { title: showTitle, image: showImage } = useShownTitle();
  const selected = useEpisodeSelectionStore((state) => state.selected);
  const clear = useEpisodeSelectionStore((state) => state.clear);
  const selectAll = useEpisodeSelectionStore((state) => state.selectAll);
  const requestMore = useEpisodeSelectionStore((state) => state.requestMore);
  const chosen = selected ? episodes.filter((episode) => selected[episodeKey(episode)]) : [];

  const mark = (items: EpisodeItem[], watched: boolean, message: string) => {
    const previous = useWatchProgressStore.getState().setWatched(idsOf(items), watched);
    haptics.success();
    clear();
    showUndoToast(toast, message, () => useWatchProgressStore.getState().restore(previous));
  };

  return {
    count: selected ? Object.keys(selected).length : 0,
    clear,
    selectAll,
    watched: () => mark(chosen, true, `Marked ${count(chosen.length)} watched`),
    unwatched: () => mark(chosen, false, `Marked ${count(chosen.length)} unwatched`),
    /** Every episode from the first up to the last one selected, in the show's order */
    upToHere: () => {
      const last = Math.max(...chosen.map((episode) => episodes.indexOf(episode)));
      const through = episodes.slice(0, last + 1);
      mark(through, true, `Marked ${count(through.length)} watched`);
    },
    download: () => {
      const items = chosen;
      clear();
      toast.show({ label: `Downloading ${count(items.length)}`, description: showTitle });
      downloadEpisodes(items, context, { name: showTitle, image: showImage }).then(({ failed }) => {
        if (!failed.length) return;
        toast.show({
          variant: 'danger',
          label: `Couldn't download ${count(failed.length)}`,
          description: 'No server had them. Try one from its own menu.',
        });
      });
    },
    /** One episode's actions sheet; only with one selected */
    more: chosen.length === 1 ? () => requestMore(episodeKey(chosen[0])) : undefined,
  };
};
