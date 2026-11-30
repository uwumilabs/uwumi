# Downloads e2e tests

Downloading an episode from its row's download button on the info page, then the Downloads screen: the show's group, the row, cancelling and deleting. Every test starts with `../_shared/start-<platform>.yaml`. Read `../README.md` first.

**Only run these tests with an empty download queue.** Both start by opening Downloads and stop unless the empty state is there, before anything is downloaded or deleted. Past that check, Android deletes the first row it finds and iOS presses Clear all, which deletes every download on the device.

| Flow | Steps | Touches | Back to back? |
|---|---|---|---|
| `download-episode` | More › Downloads must be empty (`downloads-empty`) → first Trending (Android) / Popular (iOS) anime → episode 1's download button (`episode-download` in the row whose label starts `1, `) → server `MegaPlay · Vidstream 1` → quality `auto` → (iOS) the "Download started" toast comes and goes → back → More › Downloads → the show's group (`download-group`, Android) and the row (`download-card`) → Android: the row's ✕ (`download-card-cancel`) → "Cancelled" with Retry (`download-card-retry`) → long-press the row → Delete (`download-card-action`) → Undo toast (`undo-toast`); iOS: the header's ⋯ → Clear all → confirm (`downloads-clear-all-dialog`) → `downloads-empty` and `downloads-browse` → back | network, FFmpeg and (Android) the download foreground service for a few seconds, a partial file that Delete (10 s later) or Clear all removes along with its empty show and season folders. The queue ends empty | Yes |

Android: two passes in a row on 2026-11-30 after the redesign (73 steps, about a minute each); one earlier run failed when MegaPlay Vidstream 1 didn't answer ("This server didn't answer"), a provider failure rather than an app bug. iOS: rewritten for the redesign on 2026-11-30 but **not run** (the simulator held real downloads); it last passed twice on 2026-11-22, before the redesign. Needs an anime provider that lists MegaPlay · Vidstream 1 (AniKoto). The test picks vidstream because megaplay-hd downloads fail early (it puts a PNG in front of each HLS segment; see CLAUDE.md).

`../settings/downloads-<platform>.yaml` opens the Downloads screen from More (Settings has no Downloads row since the Phase 6 redesign).

iOS after Phase 6 (2026-11-30): More's Downloads row moved (the raw tap is now y 0.591). `download-episode-ios` was run up to its safety check, which stopped it as it should: the simulator holds the user's 5 downloads. So the More › Downloads step is proven again, the rest still isn't.

## Bugs found

| Found | Bug | Where | Found by |
|---|---|---|---|
| 2026-11-14 | **"Storage Used" stayed at the cancelled download's size after removing it** (59.66 MB with nothing in the queue), until the screen was opened again. The size was only re-measured when the set of completed downloads changed. **Fixed:** it re-measures when any download is added, removed or changes status. | `src/features/downloads/stores/useDownloadStore.ts` (`useDownloadsSize`) | `download-episode-android` |
| 2026-11-14 | **Removing a download left its show and season folders behind, empty** (`Inception/Season 1`, `JUJUTSU KAISEN`, …). **Fixed:** the last episode's folders go with it. Folders left by earlier removals stay until removed by hand. | `src/features/downloads/files.ts` (`deleteOutputFile`) | `download-episode-android` (checked with `adb shell run-as … ls`) |
| 2026-11-14 | **The download card's Remove (trash) button has no accessibility label.** Gone with the redesign: the rows' ✕ and Retry are labelled ("Cancel 1 · Legendary Class"). | `src/features/downloads/components/DownloadList.*.tsx` | `download-episode-*` |
| 2026-11-14 | **On Android TV the empty queue says "Long press an episode"**; on TV that's holding OK. **Fixed** by the redesign: TV says "hold OK on an episode". | `src/features/downloads/components/shared.ts` (`EMPTY`) | TV pass |
| 2026-11-22 | **On iOS the native rows' buttons had no accessible name, and their ids were replaced by the row's** (every element read `download-card`). **Fixed:** the row id sits on its texts, and each button has its own label and id. | `src/features/downloads/components/DownloadList.ios.tsx` | `describe` while updating `download-episode-ios` |
| 2026-11-22 | **On iOS a tap on the tab bar is lost while a bottom toast is up** ("Download started"): More didn't open until the toast left. Open: the test waits for the toast to go. | toasts at `placement: 'bottom'` in `src/app/_layout.tsx` | `download-episode-ios` |
| 2026-11-30 | **The storage bar keeps a deleted download's size while Downloads stays open** ("uwumi 23 MB" with the file gone and the queue empty; 0 B once the screen is opened again). Delete takes the row away at once, which re-measures the folder, but the file is only deleted when the 10 s Undo window ends, and nothing measures it again then. The same stale size was on screen at the start of the session (225 MB over an empty queue and a 40 KB folder). Open. | `src/features/downloads/stores/useDownloadStore.ts`: `useDownloadsSize` keys on ids and statuses; `removeDownloads` deletes the files in a `setTimeout` (`UNDO_WINDOW_MS`) | `download-episode-android` (checked with `adb shell run-as … du`) |

## Quirks

- **Cancel has no confirm.** The row's ✕ cancels at once, and the row reads "Cancelled" with a Retry button. The download can already have failed by the time Downloads opens (a provider or FFmpeg error); it then shows Retry with its reason, so the cancel steps are under a `when:` and the test goes on from Retry either way.
- **Delete has Undo, not a confirm.** It's in the row's long-press menu (Android: Material's dropdown, items `download-card-action`). The row goes at once and an Undo toast (`undo-toast`) shows for 8 s; the file is deleted when it ends, or at the next launch if the app closes first. argent taps don't reach heroui toasts, so Undo itself isn't tested.
- **Clear completed and Clear all are in the native header's ⋯ menu** ("More actions"), shown only while there's something to clear. Clear all asks first (`downloads-clear-all-dialog`, `-confirm` / `-cancel`); Clear completed acts at once with Undo (on TV it asks first, `downloads-clear-completed-dialog`).
- **Android's row menu is a popup in a window of its own.** While it's open the runner sees only its items, and an item's text sits on a child of its testTag node, so `{ id: download-card-action, text: Delete }` matches nothing: tap `{ text: Delete, within: { id: download-card-action } }`. The row's own text ("Cancelled") is on its children too; the test checks it with a raw `await-ui-element`, which reads `describe`'s tree, where the row's label holds all of it.
- `describe` on Android leaves out the screen roots and `downloads-empty` (layout-only views), but the runner finds them.
- **The download rows are native** (Compose / SwiftUI, `src/features/downloads/components/DownloadList`). The iOS runner doesn't see SwiftUI, so their testIDs can't be selected there: iOS checks the row with a raw `await-ui-element` on the identifier `download-card`, which sits on the row's texts in every state. A partial download can't be removed through React Native on iOS (the episode actions sheet offers "Delete download" only for a finished one), so iOS empties the queue with Clear all. The rows' ✕, Retry and Delete are only tested on Android.
- Long-pressing an episode row on the info page now starts selection; the row's own download button (`episode-download`) opens the episode sheet on its server list.
- Server and quality rows share `episode-action-server` / `episode-action-quality`; pick one by its text (`MegaPlay · Vidstream 1`, `auto`). Server names are display names now, not `megaplay-vidstream-1`.
- iOS: More's Downloads row is SwiftUI, so it's a raw tap at its describe frame (y 0.561–0.621 with incognito off, measured on 2026-11-30 after the Phase 6 redesign).

## Not tested

- iOS since the redesign: the whole of `download-episode-ios`, including whether the runner reaches the header's ⋯ ("More actions") and its menu's Clear all by text. If it doesn't, check them with a raw `await-ui-element` and tap them at their describe frames.
- A row's ✕, Retry and Delete on iOS (SwiftUI, or its swipe actions).
- Retry, the Undo toast's Undo, and the group header opening the show.
- A download running to completion (minutes per episode), playing it from Downloads, opening it in another app, and the downloaded badge on the episode row.
- Clear completed, Clear all on Android, several downloads queued at once, a bulk download moving past a server FFmpeg can't save, and downloads surviving an app restart.
- The background notification and its "Getting ready…" text.
