# downloads

Downloading episodes with FFmpeg: `model.ts` (types, status rules, row wording, grouping by show), `stores/useDownloadStore.ts`, `bulk.ts` (downloads without asking for a server: one episode, several, or a retry, trying servers in turn), `ffmpeg.ts` (arguments and probe), `thumbnails.ts` (seek preview sprites), `service.ts` (the background service), `files.ts` (file paths) and the dev-only `devFixtures.ts`.

The Downloads screen is `components/DownloadsScreen.tsx` (route: `app/(settings)/downloads.tsx`): the storage bar, then downloads grouped by show. Each platform draws the list its own way from the same row model (`hooks/useDownloadRow.ts`):

- iOS: one SwiftUI `List`, a section per show, swipe actions and a long-press menu (`DownloadList.ios.tsx`).
- Android: a Compose card per show, a long-press Material menu (`DownloadList.android.tsx`).
- TV: React Native rows, one focus stop each: OK plays, Hold OK lists the actions (`DownloadListTV.tsx`).

Info, history and updates read the store.
