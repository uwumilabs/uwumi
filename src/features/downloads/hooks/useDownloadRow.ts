import { useRouter } from 'expo-router';
import { useShallow } from 'zustand/react/shallow';
import type { MenuAction } from '@/components/native/context-menu/MenuDialog';
import { useToast } from '@/components/ui/heroui';
import { redownload } from '@/features/downloads/bulk';
import { showUndoToast } from '@/components/ui/UndoToast';
import {
  canRetry,
  downloadFailureText,
  downloadProgressText,
  downloadRowTitle,
  downloadSize,
  isActive,
} from '@/features/downloads/model';
import { downloadedFileUri, useDownloadRunStore, useDownloadStore } from '@/features/downloads/stores/useDownloadStore';
import { openVideoInOtherApp } from '@/lib/share';
import { useWatchProgressStore } from '@/stores/useWatchProgressStore';
import { watchHref } from '@/utils/routes';

/** What a Downloads row shows and does, the same on every platform's list */
export interface DownloadRowView {
  title: string;
  /** Under the title: size and time left to watch, progress, why it failed */
  detail: string;
  tone: 'muted' | 'subtle' | 'danger';
  image?: string;
  uniqueId?: string;
  /** Stills of episodes that can't play yet are dimmed */
  imageOpacity: number;
  progress?: { value: number; indeterminate: boolean };
  /** The row's end: a tick once it's downloaded, else the one thing to do */
  end?: { kind: 'done' } | { kind: 'cancel' | 'retry'; label: string; onPress: () => void };
  /** Plays a finished download */
  onPress?: () => void;
  /** Swipe, long press or Hold OK */
  actions: MenuAction[];
}

/** Progress ticks change none of these fields, so they don't re-render the row */
const useDownload = (id: string) =>
  useDownloadStore(
    useShallow((state) => {
      const d = state.downloads[id];
      return {
        name: d?.name,
        showName: d?.showName,
        season: d?.season,
        episode: d?.episode,
        uniqueId: d?.uniqueId,
        watchParams: d?.watchParams,
        fileSize: d?.fileSize,
        status: d?.status,
        error: d?.error,
      };
    }),
  );

/** "14 min left", "Watched", or nothing before it's started */
const useWatchedText = (uniqueId?: string) =>
  useWatchProgressStore((state) => {
    const progress = uniqueId ? state.progresses[uniqueId] : undefined;
    if (progress?.isCompleted) return 'Watched';
    if (!progress?.duration || !progress.currentTime) return undefined;
    return `${Math.max(1, Math.round((progress.duration - progress.currentTime) / 60))} min left`;
  });

export const useDownloadRow = (id: string): DownloadRowView => {
  const router = useRouter();
  const { toast } = useToast();
  const download = useDownload(id);
  // Only running downloads have a run, so finished rows don't re-render on others' progress
  const progress = useDownloadRunStore((runs) => runs[id]?.progress);
  const watched = useWatchedText(download.status === 'completed' ? download.uniqueId : undefined);
  const { status, watchParams } = download;
  const title = downloadRowTitle(download);

  const remove: MenuAction = {
    label: 'Delete',
    icon: 'delete',
    destructive: true,
    onPress: () => showUndoToast(toast, `Deleted ${title}`, useDownloadStore.getState().removeDownloads([id])),
  };
  const base = { title, image: watchParams?.poster, uniqueId: download.uniqueId };

  if (status === 'completed') {
    const play = watchParams ? () => router.push(watchHref(watchParams)) : undefined;
    const openElsewhere = async () => {
      const uri = downloadedFileUri(useDownloadStore.getState().downloads[id]);
      if (!uri) return;
      try {
        await openVideoInOtherApp(uri, download.name);
      } catch {
        toast.show({ variant: 'danger', label: 'No app could open it' });
      }
    };
    return {
      ...base,
      detail: [download.fileSize ? downloadSize(download.fileSize) : undefined, watched].filter(Boolean).join(' · '),
      tone: 'muted',
      imageOpacity: 1,
      end: { kind: 'done' },
      onPress: play,
      actions: [
        ...(play ? [{ label: 'Play', icon: 'play' as const, onPress: play }] : []),
        { label: 'Open in another app', icon: 'open', onPress: openElsewhere },
        remove,
      ],
    };
  }

  if (isActive(status)) {
    const cancel = () => useDownloadStore.getState().cancelDownload(id);
    const text = downloadProgressText({ status, progress });
    const waiting = status === 'pending';
    return {
      ...base,
      detail: waiting ? 'Waiting to start' : text.caption,
      tone: waiting ? 'subtle' : 'muted',
      imageOpacity: waiting ? 0.45 : 0.6,
      progress: waiting ? undefined : { value: progress?.percentage ?? 0, indeterminate: text.preparing },
      end: { kind: 'cancel', label: `Cancel ${title}`, onPress: cancel },
      actions: [{ label: 'Cancel download', icon: 'cancel', onPress: cancel }, remove],
    };
  }

  const retry = () => redownload(id);
  return {
    ...base,
    detail: downloadFailureText({ status: status ?? 'failed', error: download.error }),
    tone: status === 'cancelled' ? 'subtle' : 'danger',
    imageOpacity: 0.45,
    end: canRetry(status) ? { kind: 'retry', label: `Retry ${title}`, onPress: retry } : undefined,
    actions: [{ label: 'Retry', icon: 'retry', onPress: retry }, remove],
  };
};
