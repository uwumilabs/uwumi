# history

Watch and reading history (`hooks/useHistory.ts`) and the home tabs' Continue watching row. Routes: `app/(settings)/history.tsx`, `data.tsx` (clear history).

`continueWatchingElsewhere.ts` (started in `bootstrap.ts`) puts Continue watching outside the app: the phone launcher's long-press shortcuts (the two latest shows, Search, Downloads) and Android TV's Watch Next row (Play next), each opening the app's own link (`appLink`). The native sides are `src/modules/app-shortcuts/` and `src/modules/watch-next/`.
