import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { EXTERNAL_LINKS, IS_PLAY_BUILD } from '@/constants/config';
import { fetchJson } from '@/lib/http';
import { APP_VERSION, compareVersions, isPreRelease, versionParts } from '@/utils/version';

type UpdateKind = 'major' | 'minor' | 'patch' | 'stable';

const UPDATE_LABELS: Record<UpdateKind, string> = {
  major: 'A major update',
  minor: 'A minor update',
  patch: 'A patch update',
  stable: 'The stable release',
};

const updateKind = (local: string, remote: string): UpdateKind | null => {
  if (compareVersions(local, remote) >= 0) return null;
  const [localParts, remoteParts] = [versionParts(local).numbers, versionParts(remote).numbers];
  const kinds: UpdateKind[] = ['major', 'minor', 'patch'];
  const changed = kinds.find((_, index) => (localParts[index] ?? 0) !== (remoteParts[index] ?? 0));
  return changed ?? (isPreRelease(remote) ? null : 'stable');
};

/**
 * Whether GitHub has a newer stable release than this binary. Closing the update dialog dismisses it for the
 * session, in this hook's caller only.
 */
export function useUpdateChecker() {
  const [dismissed, setDismissed] = useState(false);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['updateChecker'],
    // Pre-releases aren't "latest", so only a stable release is offered
    queryFn: () => fetchJson<{ tag_name: string }>(EXTERNAL_LINKS.GITHUB_LATEST_RELEASE_API),
    staleTime: 1000 * 60 * 15,
    retry: 2,
    // Play builds update only through Google Play
    enabled: !IS_PLAY_BUILD,
  });
  const newVersion = data?.tag_name.replace('v', '') ?? '';
  const kind = newVersion ? updateKind(APP_VERSION, newVersion) : null;

  return {
    hasUpdate: !!kind,
    isUpdateAvailable: !!kind && !dismissed,
    dismiss: () => setDismissed(true),
    updateInfo: { currentVersion: APP_VERSION, newVersion, label: kind ? UPDATE_LABELS[kind] : '' },
    checkForUpdates: refetch,
    isLoading,
    isError,
  };
}
