# src

The app's code, in feature folders: each area of the app keeps its own pieces together, and only code that several areas use sits in the shared folders.

```
src/
├── app/           routes (expo-router): each file is a screen
├── features/      one folder per area of the app
│   ├── home/        the Anime, Manga and Movies tabs' feeds
│   ├── info/        the info page: header, top bar, episode list, chapters
│   ├── watch/       the player: controls, seek bar, servers, subtitles, Cast
│   ├── reader/      the manga reader
│   ├── downloads/   downloading episodes with FFmpeg, and the Downloads screen's list
│   ├── history/     watch and reading history, Continue watching
│   ├── updates/     app and OTA update checks and their dialogs
│   ├── data/        Settings → Data and storage: backups, cache
│   ├── favorites/   new-episode alerts for favorites
│   ├── network/     Settings → Network: encrypted DNS
│   ├── extensions/  extensions and repositories, the first-run sheet, sending repositories to a TV
│   ├── onboarding/  first-launch setup
│   ├── search/      the search screen
│   ├── settings/    Settings on TV: two panes
│   ├── announcements/ news from the website: Home's card and the list
│   └── more/        the More tab and its badges
├── api/           server data: every TanStack Query hook and fetcher
├── stores/        saved state (what a backup saves) and state several features share
├── components/    shared UI
│   ├── ui/          generic primitives: buttons, dialogs, lists, icons, images
│   ├── media/       media cards and carousels, episode thumbnails
│   ├── tv/          TV focus and rows
│   ├── navigation/  the tab list and the TV rail
│   └── native/      Compose and SwiftUI controls
├── hooks/         shared hooks
├── lib/           files that set up or wrap a library (MMKV, TanStack Query, fetch, files, sharing, haptics, notifications)
├── utils/         pure helpers (TV, formatting, routes, media and episode fields, subtitles, app versions)
├── constants/     config and shared types
├── themes/        CSS themes and the generated theme.ts
├── modules/       native modules, one folder each (Kotlin, Swift and the TS wrapper)
├── perf/          the profiling harness (yarn perf)
└── bootstrap.ts   launch work, run once by the root layout
```

## Rules

- **Imports flow one way: `app/` → `features/` → shared folders.** Shared code never imports a feature or a route, and a feature never imports a route. ESLint enforces both.
- **Features import each other one way, never in a cycle.** Today: `home → history → downloads`, `info → downloads`, `updates → downloads`.
- **Import another folder through `@/…`, the same folder through `./`.** Never `../`.
- **Inside a feature**, components go in `components/`, hooks in `hooks/` and in-memory stores in `stores/`. Everything else (model, services, engines) sits at the feature's root.
- **No `index.ts` barrels.** Import each thing from the file that defines it.

## Where new code goes

1. A new screen is a route in `app/`; its pieces go in the feature it belongs to (or a new `features/<name>/`).
2. Code starts in the feature that uses it.
3. When a second feature needs it, and it depends only on shared code, move it down to the shared folder of its kind: a component to `components/`, a hook to `hooks/`, a store to `stores/`, a pure helper to `utils/`.
4. A TanStack Query hook always goes in `api/`. A store whose state a backup saves always goes in `stores/` (and gets an entry in `features/data/backup.ts`).

## Names

Folders are kebab-case. Components are `PascalCase.tsx`, hooks `useX.ts`, stores `useXStore.ts`, query files `xQueries.ts`. Platform variants `X.android.tsx` and `X.ios.tsx` sit beside a platform-neutral `X.tsx`.
