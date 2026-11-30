# uwumi

Keep this file current: when a session finds a lasting gotcha, rule or workflow, add it to the matching section in the same turn, as a short bullet, and say so in the reply.

Anime, manga and movie/TV streaming app. Expo SDK 58 on `react-native-tvos` 0.88 (New Architecture), expo-router, for Android phones, Android TV (the same APK, via `plugins/withAndroidTV.js`) and iOS (sideloaded IPA). tvOS is shelved: several pods have no tvOS support.

Main libraries:
- **UI:** heroui-native, `@expo/ui` (Compose and SwiftUI, in `src/components/native`), uniwind (Tailwind `className`).
- **Animation and gestures:** Reanimated 4.7 with worklets, Gesture Handler v3 hooks.
- **Lists:** FlashList v2.
- **State and data:** zustand + MMKV, TanStack Query.
- **Media:** react-native-video (npm, set up by its Expo plugin in `app.json`) with react-native-video-toolkit for the player, and `react-native-ffmpeg-kit` for downloads.

Content comes from `react-native-consumet` extensions.

## Sibling repos (the user maintains all of them)

- `../react-native-consumet`: the providers. Extensions load at runtime from a signed registry, so a provider fix ships through the registry (CI signs it after the user approves the `registry-signing` environment), with no app build.
- `../react-native-video-toolkit`: the player UI (`VideoProvider`, `useVideoSelector`, settings sheets).
- `../ffmpeg-kit/react-native`: the `react-native-ffmpeg-kit` fork (FFmpeg n6.0). Fix bugs in its source and bump its version so the user can publish a beta. Don't use patch-package or a `file:` dependency for it.

## Commands

```sh
yarn start                  # Metro on 127.0.0.1:8081 (LAN-IP URLs don't load here)
yarn android | yarn ios     # dev build
yarn prebuild:phone | yarn prebuild:tv
npx tsc --noEmit -p .       # typecheck
npx eslint <files>          # lint (yarn lint runs --fix over the whole repo)
npx prettier --check <files>
yarn perf                   # profiling harness (src/perf/perfHarness.tsx)
yarn dash                   # Next.js site in dash/ (own yarn install, excluded from root configs)
```

`android/` and `ios/` are generated (`expo prebuild --clean` wipes them). Native config belongs in `app.json` and `plugins/`.

## How the user wants work done

- **Git:**
  - Commit only when asked.
  - Never push, tag, release (`yarn release`) or publish an OTA (`yarn ota`). The user does those.
  - Commits are one line: `type(scope): subject`, lower-case, no body. The subject must be at least 10 chars with no trailing period, and the header at most 100 chars (types in `commitlint.config.js`).
  - No AI attribution in commits or PRs.
- **The pre-commit hook takes the whole tree.** It runs lint and format, then `git add .`.
  - To split commits, stash the other files first. Check for staged work, and use `git stash pop --index`.
  - Don't stash `ios/` or `android/` while a native build is running.
- **Secrets:** `.env` holds `GITHUB_TOKEN` and `UWUMI_KEYSTORE_PASSWORD`, and the release keystore lives outside the repo. Never print, copy or commit them.
- **Code style:**
  - Match the surrounding code.
  - Keep comments minimal: only a short *why* for code that isn't obvious, never on simple props.
  - Don't rename existing components.
- **Code layout** (feature folders, as bulletproof-react and most large React apps do it; `src/README.md` has the full map):
  - No barrel (`index.ts`) files: import each thing from the file that defines it. They made every UI primitive depend on every store.
  - **Layers.** Imports flow one way: `src/app/` (routes) → `src/features/` → the shared folders. ESLint (`.eslintrc.js`) fails shared code that imports a feature or a route, and a feature that imports a route.
    - `src/app/`: routes only. expo-router registers every file there as a screen, so a route's pieces live in its feature.
    - `src/features/<feature>/`: code one area of the app uses, named after its route or screen: `home`, `info`, `watch`, `reader`, `downloads`, `history`, `updates`, `data` (Settings → Data and storage: backup, cache) and `favorites` (episode alerts). Inside, components go in `components/`, hooks in `hooks/` and in-memory stores in `stores/`; the rest (model, services, engines) sits at the feature root (`features/downloads/model.ts`, `ffmpeg.ts`, `service.ts`). Each feature has a short README.
    - `src/api/`: every TanStack Query hook and fetcher, one file per kind of data (`infoQueries`, `watchQueries`, `mediaQueries`, `mangaQueries`, `favoriteQueries`).
    - `src/stores/`: saved state (the zustand + MMKV stores a backup saves) and in-memory state several features share (`useEpisodesStore`).
    - `src/components/`: `ui/` (generic primitives: `Button`, `heroui`, `ui-primitives`, dialogs, `Select`, `List`, …), `media/` (media cards and carousels, episode thumbnails), `tv/` (focus wrapper, rows), `navigation/` (the tab list and the TV rail) and `native/` (Compose and SwiftUI controls).
    - `src/hooks/`: hooks no feature owns (`useCurrentTheme`, `useBackHandler`, `useEpisodeList`, `useListJump`, …).
    - `src/lib/`: files that set up or wrap a library: `MMKV.ts`, `queryClient.ts`, `http.ts`, `files.ts` (app folders, file URIs), `share.ts`, `haptics.ts` (skips TV), `notifications.ts`, `network.ts` (NetInfo into TanStack's `onlineManager`, `useIsOnline`).
    - `src/utils/`: pure helpers by topic: `tv.ts`, `format.ts`, `layout.ts` (corner radii), `routes.ts` (every route's params, hooks and hrefs, the share link, `SETTINGS_SCREENS`), `media.ts` (`MediaItem`, titles, meta providers, `MEDIA_TABS`), `episodes.ts` (episode fields and labels, uniqueId format), `manga.ts`, `subtitles.ts`, `subtitleStyle.ts` (the subtitle style settings and their `theme.captions`), `seekPreview.ts`, `errors.ts` (`describeError`, `queryError`).
    - `src/constants/` (config, shared types), `src/themes/` (the CSS themes and the generated `theme.ts`), `src/modules/` (native modules) and `src/perf/` (the profiling harness).
  - **Where new code goes.** Code starts in the feature that uses it. When a second feature needs it and it depends only on shared code, move it down to the shared folder of its kind (that's why `MediaCarousel`, `WavyAnimation` and `useEpisodeList` are shared); otherwise the other feature imports it from its owner. Features import each other one way, never in a cycle: today `home → history → downloads`, `info → downloads` and `updates → downloads`.
  - **Imports.** Another folder through `@/…`, the same folder through `./`, never `../` (ESLint). The two files outside `src/` that code imports (`global.css`, `package.json`) carry a commented `eslint-disable`; assets use `require()`, which the rule doesn't check.
  - **Names.** Folders are kebab-case; components `PascalCase.tsx`, hooks `useX.ts`, stores `useXStore.ts`, query files `xQueries.ts`; platform variants `X.android.tsx`/`X.ios.tsx` sit beside a platform-neutral `X.tsx`.
  - Downloads are one feature folder, `src/features/downloads/` (`model.ts` types and status rules, `stores/useDownloadStore.ts`, FFmpeg arguments and probe, sprites, background service, file paths, and the Downloads list in `components/`).
  - Inline native modules live in `src/modules` (Expo `inlineModules`), one folder per module (`launch-animation/`, `cast-proxy/`, `sheet-width/`, …) holding its Kotlin and Swift sides, their helper files and the TS file JS imports (`@/modules/cast-proxy/castProxy`). Expo scans the folder recursively. Every Kotlin file keeps the package `com.x2004durgesh.uwumi.modules` whatever its folder: `MainApplication`, `MainActivity` and the plugins call `LaunchAnimation` by that name. On Android a Kotlin inline module is exposed to JS under its class name, which is its file name, and `Name()` is ignored. So give the Swift side the same name (`@ExpoModule("CastProxyModule")` in `CastProxyModule.swift`) and look it up by that name. Kotlin inline modules compile in the `expo` Gradle project, not the app, so they see only expo's dependencies: a library one needs goes in from the root `build.gradle`, as `plugins/withLaunchAnimation.js` does for Lottie. Swift ones build in the app target, which links every pod. Helper types and extensions get files of their own there (`LaunchAnimation.kt`, `CastProxyServer.swift`, `UIColor+hex.swift`): only a file with a module definition is registered as a module, and the rest compile beside it. Native work that blocks (sockets, network interfaces, file I/O) is an async function, off the JS thread.
  - Launch work goes in `src/bootstrap.ts`, which the root layout imports once. It must be safe to run twice (Fast Refresh).
  - Build and release scripts live in `scripts/` at the repo root, not in `src/`.
- **Argent e2e tests** go in a folder per area: `.argent/e2e/<area>/<flow>-android.yaml` and `<flow>-ios.yaml` (`navigation/`, `info/`, `watch/`, `reader/`, `more/`, `settings/`, `downloads/`), never loose in `.argent/e2e/`. Each starts with `- run: ../_shared/start-<platform>.yaml` (cold start on the Anime tab). Baselines sit in `<area>/__baselines__/`. Each folder's README lists its tests and the bugs found; the root README is the runbook. Run one by path: `argent e2e run .argent/e2e/<area>/<file>.yaml --device <id> --platform ios|android`. Android TV has no e2e runner; its screenshots and focus review are in `.argent/e2e/tv/`.
  - Check a screen with its root id (`more-screen`, `anime-screen`): both runners see those. On iOS the runner tree doesn't include SwiftUI content, so `NativeList` rows, the Downloads rows (`DownloadList`) and their text can't be selected there; tests that tap them are Android only. A raw `await-ui-element` can still check them by identifier (it reads the accessibility tree); act through RN controls instead, as `download-episode-ios` does with Clear all.
  - In SwiftUI, an `accessibilityIdentifier` on a stack replaces the identifiers of everything inside it. Put a row's id on its texts, not on a stack that holds its buttons, and give each SwiftUI `Button` its own `accessibilityLabel`.
  - On Android a Compose `DropdownMenu` is a popup window: while it's open the runner sees only its items, and an item's text sits on a child of its testTag node. Tap `{ text: Delete, within: { id: download-card-action } }`, not `{ id: …, text: … }` (`downloads/download-episode-android`).
- **testIDs** (for argent e2e tests in `.argent/e2e/`), kebab-case:
  - Every screen's root view: `<screen>-screen` (`anime-screen`, `info-screen`, `watch-screen`, `downloads-screen`, …).
  - Controls: `<screen>-<what>` (`downloads-clear-all`, `search-input`). A shared component uses its own name (`media-card`, `episode-row`), not a screen's.
  - Repeated items (cards, rows, chips) share one id. Never put an index, a data id, a title or a count in a testID; a test picks one item by id plus text.
  - `NativeList.Item`, `Select`, `ChoiceRow` and `ConfirmDialog` take a `testID` prop. `Select` options get `<testID>-option`, a dialog's buttons `<testID>-confirm`/`-cancel`, a row's action button `<testID>-action`.
  - A component that renders a pressable for its caller accepts `testID` and passes it on. Tabs are `tab-anime`, `tab-manga`, `tab-movies`, `tab-more` (phone and TV).
  - The player's own parts have the toolkit's ids (`video-play-button`, `video-settings-rate`, `video-up-next`, …; listed in the toolkit's docs/content/docs/testing.mdx). Rows uwumi adds to its settings menu use the same `video-settings-` prefix (`video-settings-server`); uwumi's other player buttons are `watch-<what>` (`watch-back`, `watch-next`).
- **UI primitives:**
  - Build dialogs with `DialogContent` (`src/components/ui/DialogContent.tsx`), not heroui's `Dialog.Content`: it keeps the TV D-pad inside the dialog. Give the safe button `hasTVPreferredFocus`.
  - The app's `Chip` (`src/components/ui/heroui.tsx`) is a label: never focusable on TV. Icons (`src/components/ui/Icons.tsx`) are hidden from screen readers, so every icon-only button needs an `accessibilityLabel`.
  - Use heroui-native first (`Button` with `size`/`variant`; RN `ActivityIndicator` for spinners). Use the components in `src/components/native` for native controls; a new native list of cards builds on `native/card` (`NativeCard`, `HostedIcon`, `HostedIconButton`, `RADIUS`/`INSET`), as `NativeList` and `DownloadList` do.
  - Nested rounded corners: a view inset by padding `p` inside a container with radius `r` gets `innerRadius(r, p)` (`src/utils/layout.ts`), so both corners share a centre. Copying the container's radius looks too round. Keep `r` and `p` as named constants next to each other, as the Downloads rows and the episode list's card do. The formula assumes the same inset on both sides of the corner.
  - In uwumi's themes, heroui's `primary` is the accent (pale in dark themes), and `secondary` and `tertiary` fill with the theme's `default` colour (a deep blue in default dark). For a quiet button on a dark surface, use `outline` or `ghost`.
  - For player panels, use the toolkit's `gestureProps`.
  - No hand-rolled Pressable chips, and no BottomSheet or portal hacks.
- **Visible behaviour:**
  - Don't change or remove existing animations as part of perf work. Report the trade-off instead.
  - Don't redesign the tabs. Phones keep NativeTabs; TV has the left rail in `src/components/navigation/TVTabs.tsx`. Both draw from `TABS` in `src/components/navigation/homeTabs.ts`.
- **Aniyomi and Mihon** are the UI reference (screenshots in `docs/aniyomi-reference/`). Copy the look but keep uwumi's data model: anime / manga / movies (TMDB), favorites instead of a library, no trackers or categories.
- **TV testing:** report anything that feels unintuitive compared with mainstream TV apps (focus, Back, press count), not just bugs.

## Gotchas

**Dependencies and patches**
- Any `yarn add`/`remove`/`install` puts back the npm copy of a package you copied in from a sibling repo (consumet, the toolkit) to test an unreleased change. Copy it in again afterwards.
- `expo prebuild` can clear `ios/` and `android/` even without `--clean` (it deletes `ios/Podfile.lock`, the workspace and Pods). Restore the lockfile and workspace from git before `pod install`, so pods keep their versions.
- `yarn remove` (and some other dependency changes) skips `postinstall`, which silently reverts `patches/`. Run `npx patch-package`, then check each patch with `patch --dry-run -R -p1 -s -f < patches/<file>`.
- After bumping a patched package, check the patch still applies (the dry run above) and whether the new version already has the fix. Then rename `patches/<package>+<version>.patch` to the installed version, or patch-package warns of a version mismatch on every install.
- `react-native-video` comes from npm (6.19.3 since 2026-11-22; it was a git fork before, needing hand-written patches and a `tsconfig` path). Import it from `react-native-video`, which ships its own types, never `react-native-video/src`. Its Expo plugin in `app.json` turns on Android picture-in-picture and the iOS `audio` background mode (which iOS picture-in-picture needs), and picks the ExoPlayer extensions that get built (HLS and DASH).
- Expo modules marked 📦 in the Android build log link prebuilt AARs, so patches to their Kotlin do nothing. Add the module to `expo.autolinking.android.buildFromSource` in `package.json` (`expo-ui` is already there).
- Import icon families directly (`@expo/vector-icons/Ionicons`): the package entry requires all 15 families, their glyph maps and fonts (about 450 KB of JS and 4 MB of TTFs).
- heroui-native loads its optional peers with `try { require() }`, so an installed optional peer is bundled even when unused. `@gorhom/bottom-sheet` was removed on 2026-11-14 (152 KB of JS); uwumi's sheets are `@expo/ui`. Don't add it back for heroui.
- RN 0.86+ removed `StyleSheet.absoluteFillObject`. A library that spreads it collapses to 0 size without a warning.

**Android builds**
- R8 is on. Classes reached through reflection or JNI need keep rules in `app.json` → expo-build-properties `extraProguardRules`; `proguard-rules.pro` gets regenerated. After changing dependencies, launch a release APK to check.
- `react-native-google-cast`'s plugin defaults the Cast framework to `+`, which resolves to `play-services-cast-framework` 23.x, built with Kotlin 2.4. The app compiles with Kotlin 2.2, which can't read it ("incompatible version of Kotlin"). Keep `androidPlayServicesCastFrameworkVersion` pinned in `app.json` (22.3.1) until the Kotlin version moves.
- `scripts/build-android.sh` re-signs release APKs with key rotation (lineage file in `signing/`).
- A dev build can crash on a cold start or reload (about 1 in 15, 2026-11-30) with `UnsatisfiedLinkError … NativeStatePropsGetter.clearAllContentOriginsImpl()` from `ExpoUIModule`'s `OnDestroy` while React tears down; the dev launcher then says "There was a problem loading the project". Likely `@expo/ui` built from source against expo-modules-core 58.1.0. Relaunch; check a release build before treating it as an app bug.
- If a release build fails while configuring CMake with "no such file or directory: …/CMakeTmp/testCCompiler.c" (ffmpeg-kit and nitro-ota for armeabi-v7a, 2026-11-15), delete that library's `android/.cxx/RelWithDebInfo` and build again.
- After a `metro.config.js` change, a release build run while the user's Metro is up fails in `createBundleReleaseJsAndAssets` with `ENOTEMPTY` on `$TMPDIR/metro-cache`: it resets the cache folder the running Metro shares. Give the build its own: `TMPDIR=<dir> ./gradlew --no-daemon :app:assembleRelease` (a running daemon keeps the environment it started with). Chain the APK copy with `&&`, or a failed build leaves the previous APK in place.

**iOS builds**
- Keep `usePrecompiledModules: false`. Expo's precompiled modules crash on react-native-tvos.
- After `yarn install`, run `bash node_modules/expo-modules-jsi/apple/scripts/create-stub-xcframework.sh`, then `pod install`. Yarn deletes the ffmpeg-kit xcframeworks and the stub.
- If linking fails on `RCTPackagerConnection`, or launch crashes on a missing `CDPDebugAPI`, Release core or Hermes frameworks were left in Pods. See `plugins/withRnCoreFlavorMarker.js`; `build-ios.sh` restores Debug on exit.
- A build that breaks right after an Xcode update with "Please submit a bug report" is a compiler crash. Check the expo-modules-core changelog before patching anything.
- After a `react-native` (react-native-tvos) bump, `pod install` updates the React pods but keeps the old prebuilt core, because `Podfile.lock` pins `React-Core-prebuilt`. Run `pod update React-Core-prebuilt --no-repo-update` and check the lock shows the new version. A stale core shows up as missing React symbols, for example expo-modules-core 58.1.0's "cannot find 'RCTStatusBarAppearance'", which needs react-native-tvos 0.88.1-0 or later.

**Metro and Fast Refresh**
- When you add a new `X.ios.tsx` or `X.android.tsx`, the running Metro doesn't pick it up. `touch` the importing file or restart with `--clear`. Keep the base file platform-neutral.
- Inside `X.android.tsx` or `X.ios.tsx`, `import … from './X'` resolves to the file itself, so what it needs from the base file comes back `undefined` (a render error, "Element type is invalid"). Put shared pieces in a file of their own, as `native/context-menu/MenuDialog.tsx` is.
- `babel-plugin-module-resolver` (just `@` → `src`) stays only for `scripts/build-android.sh`'s `npx react-native bundle`: the community CLI doesn't read tsconfig paths, while Expo's CLI does. That path's Metro cache (`$TMPDIR/metro-cache`) also ignores `babel.config.js` changes, so clear it after editing the Babel config.
- Fast Refresh can keep stale code for zustand store modules (`src/stores/*`, `src/features/downloads/stores/useDownloadStore.ts`). After editing one, do a full reload (double R, or dev menu → Reload) before testing. A LogBox frame pointing at a comment line means the app is running old code.

**UI**
- No Reanimated layout animations (`entering`, `exiting`, `layout`, `sharedTransitionTag`) on FlashList cells or on views that mount and unmount in bulk. They crash Fabric with `addViewAt IndexOutOfBounds`.
  - Use heroui `Skeleton` with `animation={false}`.
  - For fire-and-forget effects, prefer Reanimated CSS animations (`css.keyframes`).
- Import `Easing` from `react-native-reanimated`, not `react-native`, inside worklets.
- Read and write shared values with `.get()` / `.set()` in components: the React Compiler lint (`react-hooks/immutability`) rejects assigning `.value`.
- The native splash image is a blank PNG on purpose (black screen). The launch animation is native, so it plays from the first frame instead of once JS has loaded: `src/modules/launch-animation/`, shown from `MainActivity.onPostCreate` and `SceneDelegate` by `plugins/withLaunchAnimation.js`, which also bundles `assets/animations/uwumi-splash.json`. It stays smooth while React Native mounts on the main thread: Android parses it as the process starts (`MainApplication` calls `LaunchAnimation.preload`) and `LaunchAnimationRenderer` draws it, exit included, on a thread of its own into a `SurfaceView`; iOS decodes it off the main thread and plays it with Lottie's Core Animation engine. Android's renderer uses a software canvas: a hardware one crashed the emulator tearing the surface down after the exit. Its frame 0 is black (the strokes start at frame 10), so the black launch screen already matches it and needs no still (lottie-react-native supplies the native Lottie libraries, and JS no longer imports it). The root layout's `useFinishLaunchAnimation` (`launchAnimation.ts` there) lets it leave once the home feed has answered; if JS never does (a bundle that failed to load), it leaves 8 s after playing. A change to it needs a binary release; an OTA reaching an older binary just has no animation. Don't put a logo back in `app.json`'s splash, and keep every e2e start fragment's `await hidden id=splash-overlay` step (the native view carries that id).
- The home feeds (`['feed', …]` queries) are saved to their own MMKV instance by `src/lib/queryClient.ts` (TuneHub's approach: restored synchronously before the first render, first page only, dropped when the app or OTA version changes), so a launch shows the home rows at once. Feed queries refetch on mount once stale.
- Nothing in the root stack is frozen. expo-router's stack passes react-native-screens `freezeOnBlur: false` whatever the option says, and freezing through `unstable_nativeProps` (`freezeOnBlur` plus `shouldFreeze`) resets the native tabs to the first tab when you come back to them (`info/movie-info-android` caught it). So hidden screens keep rendering. Layouts that size themselves by the window use `useShownWindowDimensions` (`src/hooks/`), not `useWindowDimensions`: a hidden screen keeps the size it was last shown at while the player turns the window to landscape. FlashList still relays its rows out natively.
- uniwind only styles RN core views and `withUniwind` wrappers. A third-party native view styled with `className` renders 0×0, so wrap it.
- `scripts/generate-themes.ts` writes lowercase hex and one-line shadows, unlike the committed `src/themes/theme.ts` (written by an older version), so its first run rewrites every colour's case. Run it only when a theme's CSS changes, and run Prettier on the result.
- Every inline iOS SwiftUI `Host` in a scrolling screen needs `ignoreSafeArea="container"`.
- An `aspectRatio` box in a flex column can be sized by its height and come out narrower than the row. Give it `width: '100%'` inside a padded wrapper (the Subtitle style preview).
- uwumi's iOS sheets differ from Android's in three ways. SwiftUI centres the content of a sheet taller than it (snap points), and draws the drag handle over the content, so `src/components/native/sheet/sheetPlatform.ios.ts` top-aligns it and pads it by 16 (`sheetPlatform.ts` is Android's, which needs neither). And an iPhone sheet spans the screen in landscape, so `sheet/BottomSheet.tsx` renders `SheetWidthLimit` (`src/modules/sheet-width/`), which attaches it to the bottom edge and caps it at `SHEET_MAX_WIDTH` (640, Material's width, which Compose applies itself); SwiftUI and `@expo/ui` can't change that width. UIKit may still pick a narrower sheet, so on iOS the content is `width: '100%'` with vertical-only `matchContents` (`sheetContentLayout`); a fixed width gets clipped.
- On TV the player's settings menu is the toolkit's own side panel (phones use uwumi's native bottom sheet): the native sheet takes Back as "close" (`src/features/watch/components/AppVideoProvider.tsx`).
- Google's Cast dialogs only follow the app theme if `themeCastDialog()` (`src/modules/cast-dialog/castDialog.ts`) runs before `CastContext.showCastDialog()`.
  - Android applies the style `plugins/withCastDialogTheme.js` generated for that theme from `src/themes/theme.ts`, so a new theme needs a prebuild. iOS sets `GCKUIStyle`.
  - On iOS, `apply()` only partly restyles a dialog that's already open.
- The toolkit draws subtitle files itself (1.2.0's caption renderer): it takes `source.textTracks`, fetches and parses them in JS, and react-native-video never sees them. So:
  - Only `.srt` and `.vtt` work (no TTML). Adding a track doesn't reload the video, and `subtitleStyle` only reaches tracks embedded in a download.
  - Tracks are found by `uri` in `useSettings().textTracks` (`source: 'file'`). The watch screen turns on a track the viewer added once the toolkit lists it.
  - A file gets only its own `headers` (the toolkit's `CaptionFile`), never the stream's. Provider subtitles carry the stream's headers from `playable()` in `watchQueries`: their hosts answer 403 without the Referer. OpenSubtitles results and picked files get none.
  - The viewer's subtitle style is flat `subtitle*` keys in `usePlayerSettingsStore` (backed up with the player settings). `src/utils/subtitleStyle.ts` holds the settings: `SUBTITLE_CHOICES` (each with its options' `theme.captions` values; the first option inherits the toolkit's default), `SUBTITLE_TOGGLES` and `SUBTITLE_STYLE_ROWS`, the one ordered list (with sections and testID suffixes) that Settings → Player → Subtitle style and the player menu's Captions › Subtitle style (`SubtitleStyleMenu.tsx`) both render. Read and write a setting with `useSubtitleSetting(key)`; `captionsTheme()` feeds `AppVideoProvider`. The screen's preview is the toolkit's `CaptionsPreview` in the applied theme; its text size is the fullscreen one.
  - On phones, subtitles hide while the player's controls show, on purpose: there's no room between the bottom bar and the play button, so the toolkit hides cues rather than draw them over the button. They lift instead on screens with room (tablets, TV).
  - Load failures arrive through `config.onCaptionError`, which `AppVideoProvider` sets to `reportCaptionError`. It sits above heroui's toasts, so `CaptionErrorToasts` (`src/features/watch/components/CaptionErrorToasts.tsx`), rendered once in the root layout, shows them.
- uwumi renders the player's seek bar itself: it passes its own `Slider` (`src/features/watch/components/slider`) to the toolkit through `videoComponents`. Player additions to the seek bar go there, for example `SeekPreview`.
  - It draws the intro and outro marks the toolkit passes as `segments` (from `progressBarProps`), and shows `SeekPreview` while the TV remote scrubs (`scrubbing`, `scrubTime`).
- Each server try has `ATTEMPT_TIMEOUT_MS` (12 s, `useServerRotation.ts`) from its first request to the video's `onLoad`; a server that neither loads nor errors fails as "no answer" and the next one plays. The watchdog pauses offline. To see the fallback without breaking the network, set it to 1 s for a moment.
- Server names on screen go through consumet's `serverDisplayName(name, label)`; when one extractor serves every server, the watch screen drops its name, so the list reads "HD-1", "Vidstream 2".
- Skip times: the provider's own `intro`/`outro` (kept by `playable()`) come first, AniSkip's (asked with the episode's `aniDbNumber`) otherwise. The skip is the toolkit's `VideoPlayer.SkipButton` in an overlay: on TV it takes the focus as it shows, and one select skips. The "+85s" jump stays a plain button in the controls (`SkipSlot`), so it doesn't take the focus at every episode's start.
  - Seek previews come from `useSeekPreviewStore`: the provider's `thumbnails.vtt` while streaming, or the sprites saved beside a download.
- The watch screen keeps the toolkit in fullscreen the whole time. Since toolkit 1.2.0, Android's Back exits the toolkit's fullscreen and swallows the press, so the screen treats a drop out of fullscreen as leaving and goes back. Re-entering instead would trap Back in the player.
- The toolkit's `VideoProvider` is global (`src/features/watch/components/AppVideoProvider.tsx`, in the root layout), and its `ended` flag stays true until the next source loads. So the watch screen only renders `VideoPlayer.UpNext` once its own source has loaded (`phase === 'playing'`). Otherwise a new episode counts down to the one after it before it plays.
  - Saved progress that's completed, or within 10 s of the end, starts the episode from 0. Resuming at the end would end it at once and set off the same chain.
  - `@expo/ui`'s Compose `Slider` takes a plain `value` and a JS `onValueChange` (58.0.27). Its `useNativeState` and `useWorkletCallback` only work with `TextField`, `SyncSwitch`, `LoadingIndicator` and some modifiers.
- Read zustand stores with selectors, never `useXStore()` whole. In the player, use `useVideoSelector`, not `useVideo`. Rows read small stores rather than taking new props.
- A hook that takes a store (or any hook) as an argument must name that parameter `useX` (`useShowFilters(useStore, …)` in `src/stores/useEpisodeFilterStore.ts`). The React Compiler treats a call through any other name as a plain function and memoizes it, so later renders skip the store's hooks: "change in the order of Hooks", then "Should have a queue".
- Don't call `openBrowserAsync` directly. Use `openBrowser()` from `src/lib/share.ts`, or Android shows a second task in recents.
- Pure black is resolved once, and only in dark themes: use `useCurrentTheme()`'s `screenBackground`, `sheetBackground`, `barBackground` and `railBackground` for colours, and its `isPureBlack` for `bg-black` classes, rather than reading `usePureBlackBackground`.
- Routes go through `src/utils/routes.ts`: read params with `useShowParams`/`useInfoParams`/`useWatchParams`/`useReaderParams`/`useBrowseParams`, build hrefs with `infoHref`, `watchHref`, `episodeWatchHref`, `readerHref`, `browseHref`, `searchHref`, and settings screens with `SETTINGS_SCREENS` (the stack titles, More and Settings rows). Continue watching and downloads save `watchHref(...).params` to open the episode again.
- Titles go through `infoTitle(info, language)` with `useTitleLanguage()` (Settings → Appearance → Title language, English first, backed up). Pass the language rather than letting `infoTitle` read the store: the React Compiler memoizes the call on `info` alone, so the titles wouldn't change with the setting.
- Long lists mount rows in batches as they scroll: keep each row light. A heroui `Button` per row cost about 1 ms of dev render each, so the episode rows' download is a plain `Pressable` with an icon (fast-scroll commits over 16 ms went from 28 to 17). The heaviest part left is `ReanimatedSwipeable` (swipe to mark watched).
- FlashList v2's `scrollToIndex` moves in five steps across renders; calls that follow each other faster than that (a drag) pile up and leave the list blank until they stop. For a continuous move use one `scrollToOffset` from `getLayout(index).y`, which is measured from below the list's header (add the header's height; `scrollToOffset` doesn't by default), as the info page's fast-scroll thumb does.
- FlashList v2 quirks met on the info page: `stickyHeaderConfig.offset` shifts the sticky row by the offset even before it pins (so the page pins its tabs with an overlay); `scrollToIndex`'s `viewOffset` scrolls further when positive (pass a negative one to leave room for a bar); and when rows are swapped for one taller row, the content is estimated short for a frame, so a scroll past that is clamped (scroll from the new row's `onLayout`, a frame later).
- A FlashList v2 list keeps its first visible row in view when its data changes (`maintainVisibleContentPosition`). A list whose data is replaced (a new search or filter) needs a `key` from what it shows, or it opens scrolled to the old first row (`SearchResults`).
- The info screen's title and poster are `useShownTitle()`: the card's until the info loads (a shared link may carry neither).
- expo-router's `Stack.Toolbar` with `placement="left"` or `"right"` forces the native header on, so `headerShown: false` from the page does nothing while one is rendered. To change the iOS header for a mode (the info page's episode selection), render other toolbars and options instead: `Stack.Toolbar` with no placement is the native bottom toolbar (icons only; a button's label becomes its accessibility label). Options and toolbars from several components on one screen: the last rendered wins, so keep each mode's in one component.
- Compose's sheet (`BottomSheet` on Android) opens half-expanded and sizes to its content; only a full-height snap point (`'100%'`) skips the half state. A sheet with a text field at the top needs it, or the keyboard covers the field (Go to episode), and so does one taller than half the screen, whose end would sit under the navigation bar (the episode filter sheet, Android only). A full-height sheet's scroll area takes the screen's height (`BottomSheet`), not the 500 pt a content-sized one gets.
- On iOS the info screen's header is the native one, see-through over the artwork; `InfoTopBar.ios.tsx` sets its title and a solid background through stack options once the artwork has scrolled under it. Keep it native rather than drawing a title or backdrop in the page.
- On Android (phone and TV) the info screen's header is a Compose `TopAppBar` (`src/features/info/components/InfoTopBar.android.tsx`), which hides the native stack header itself (`<Stack.Screen options={{ headerShown: false }} />`). The bar provides `HeaderHeightContext`, and follows the page through the `PageScroll` (`src/features/info/hooks/pageScroll.ts`: where the page is and how far it can scroll, both written by `trackPageScroll`) that `[mediaType].tsx` passes to `InfoPage`/`MangaPage`. Its fill and title fade on the UI thread, with no React state.
- An `RNHostView` in a Compose `ListItem`'s supporting slot loops layout forever: the app freezes and Android shows "isn't responding". The leading slot is fine. Build such rows from `Row`/`Column`, as `src/features/downloads/components/DownloadList.android.tsx` does. `NativeList` stays minimal; Downloads has its own native list.
- TV focus is one style everywhere (`tvFocusRingStyle` in `src/utils/tv.ts`, used by `TVFocusWrapper`, the TV `Button`, `RippleButton` and `Select`): an outline in the theme's foreground, 3 pt wide and 3 pt outside the view, as the TV boards draw it. The gap keeps it visible on any fill, accent buttons included, and an outline takes no layout space. Give a focusable room around it: TV rows space cards 20 pt apart and pad 16 pt above and below (`ROW`), for a focused card's 5% growth plus the ring. Scroll views and lists clip it at their edges: pad their content by at least 6 pt, and pull the scroll view out by as much to keep the items aligned (the TV episode view's ranges pane and list).
- Progress bars are `Progress` (`src/components/native/progress/`), drawn flat as the boards do: Compose's `LinearProgressIndicator` with `gapSize={0}` and no stop dot (Material 3 draws both by default, which looks broken on a thumbnail), on a grey track; `overImage` gives a see-through track for bars along a picture's edge. A wrapper can pass its own `focusBorderColor` (Appearance's accent cards use their accent).
- Compose buttons from `@expo/ui` show TV D-pad focus only as Material's faint circle, and report no focus events (only text fields do). On TV, put the app's `Button` (with its focus ring) in the Compose slot through `RNHostView`, as the info bar's `BarButton` and the native card kit's `HostedIconButton` (`src/components/native/card/`) do.
- The remote's number keys reach JS as `TVEventHandler` events named `'0'`…`'9'` (react-native-tvos maps `KEYCODE_0`…`9`); test them with `adb shell input keyevent KEYCODE_6`. The TV episode view types them into its number pad.
- A TV button that asks for the first focus (`hasTVPreferredFocus`) while disabled never gets it, and the request isn't repeated while the prop stays true. Enabling it and asking in the same update isn't enough either (the request can land before it's focusable): mount it again once it can take focus (`key={playEpisode ? 'ready' : 'loading'}`), as `InfoTV`'s Continue does.
- Phones and Android TV run one bundle (the same APK), so Metro can't choose TV files by extension: there is no `.tv.tsx`. Give TV its own UI at runtime with `isTV` (`src/utils/tv.ts`), for example a `XTV.tsx` beside `X.tsx` that the parent picks.
- Home rows use `CardRow` (`src/components/tv/TVRow.tsx`) with `ROW` and `rowCardWidth`; media tabs (favorites, history, statistics) map `MEDIA_TABS`.
- Long-press actions on a card are `ContextMenu` (`src/components/native/context-menu/`): iOS is expo-router's `Link.Menu` (UIKit's menu, the card lifted; a tap follows `href`), Android a Compose `DropdownMenu` whose host mounts only while it's open, and TV the app's dialog on Hold OK. Removals in it use the Undo toast. An action names its icon from `menuIcons.ts`: an SF Symbol on iOS, and on Android a Material Symbol as vector XML in `assets/icons/` (Compose's `Icon` takes only that). To add one, take the symbol's SVG path (viewBox `0 -960 960 960`) and add 960 to the y of its absolute commands, as @expo/ui's own `assets/check.xml` is.
- iOS context-menu actions wait for UIKit's menu to close (`MENU_CLOSE_MS` in `ContextMenu.ios.tsx`): a Remove or Mark as watched that unmounts the card while UIKit still holds it lifted fails Fabric's unmount check under expo-router's `NativeLinkPreviewView` (a SIGABRT in debug builds).
- Don't point a `TVFocusGuideView`'s `destinations` at FlashList rows: rows are recycled, the destination goes stale, and a guide whose destination isn't on screen refuses the focus, so the D-pad can't enter it. `destinations={undefined}` also leaves the old native destination in place (pass `[]`), and uniwind ignores `className` on `TVFocusGuideView` (use `style`). To steer the focus into a list, let the row it lands on hand it on (the TV episode view's `fromPane`).
- Move the TV focus with react-native-tvos's `requestTVFocus()` on the target's view (`TVFocusWrapper` takes a `ref`; rows register theirs by key with a React 19 ref cleanup, as `TVEpisodes` does), not by mounting a view with `hasTVPreferredFocus`: a view that mounts asking for the focus can leave the ring drawn on the one it took it from, when that one had only just got it (its `:focus` style never clears). Mounting again with a new `key` is only the fallback for a row that isn't on screen yet.
- On Android TV a Pressable's `onLongPress` never fires: OK reaches it as a click. react-native-tvos reports a held OK as the remote event `longSelect`, which `useHoldSelect` (in `context-menu/`) listens for while the card has focus. To try it on the emulator, `adb shell input keyevent --longpress KEYCODE_DPAD_CENTER`; `--duration` sends no key repeats, so it's a plain press.
- A TV card in a FlashList row that asks for the first focus (`hasTVPreferredFocus`) as it mounts gets it and loses it 5 ms later, to the screen's first focusable (the search field): FlashList replaces the cells of its first pass. Ask once the row is drawn, with `CardRow`'s `onLoad`, as `ContinueWatchingRow` does.
- Pick-one controls outside a list: `TabRow` (`src/components/ui/HorizontalTabs.tsx`, heroui's tabs on every platform; no native segmented control, on the user's call). Its `underline` look is the row `HorizontalTabs` draws over a screen's sections; `look="pill"` is heroui's primary variant drawn as the board's segmented control (9 pt track, 7 pt box indicator, not a capsule), for filters like Search's format and `native/menu`'s `MenuChip` (a SwiftUI menu, a Material dropdown, or the app's dialog on TV, which hands the focus back to the chip when it closes). A Compose popup gives the window's focus back to a text field when it closes, keyboard and all, so `MenuChip` dismisses the keyboard as it opens.
- Pick-one setting rows are `ChoiceRow` inside a `ChoiceRowHost`. A heroui Dialog can't sit inside a `NativeList`: its root `View` would land in the Compose/SwiftUI host.
  - Each platform shows them natively: on iOS the row opens a SwiftUI menu (`NativeList.Item`'s `choice`), on Android Material's radio dialog (`src/components/native/radio-dialog/`), and on TV the app's `ChoiceDialog`, as Compose shows D-pad focus only as a faint ripple.
  - iOS menu items are outside the e2e runner's tree; tests read them with raw `await-ui-element` (`settings/player-ios`).
- Empty, filtered, offline and failed states are all `ListEmptyState` (`src/components/ui/ListEmptyState.tsx`), on iOS too, even on SwiftUI screens (not `ContentUnavailableView`), so the platforms match: `screen` (centred) for a screen or list, `card` for a failed part of a page; `ErrorState` words an error with `describeError` (`src/utils/errors.ts`). Never put an error's own text on screen; it goes behind "Details".
- Offline is real: `src/lib/network.ts` feeds NetInfo into TanStack's `onlineManager`, and queries use `networkMode: 'online'`, so offline they pause and resume on reconnect. A paused query with no data has no `error`: read lists' errors with `queryError(query)`, which counts it as offline. A query that only reads the device sets `networkMode: 'always'` (storage sizes, a download's seek sprites).
- Undo, not confirm, for removals: act, then a heroui toast with `actionLabel: 'Undo'` (8 s; heroui's default 4 s is too short to reach it). On a tab screen the root layout lifts toasts above the native tab bar (`TAB_BAR_HEIGHT` in `homeTabs.ts`).
- Colours follow the design system's roles (the canvas's System board): default dark uses its values, and `text-subtle` / `theme.subtle` is Text 3 (dates, counts, captions). A new theme variable must be set in every theme, heroui's own `light` and `dark` included (`global.css`), or uniwind logs "Theme light is missing variable".
- `applyTheme` (`useThemeStore`) also sets React Native's `Appearance` colour scheme, so native menus, dialogs, the keyboard and the iOS tab bar follow the app's light or dark rather than the system's.
- Watch history keeps its own rules: `useWatchProgressStore.savePlayback` (incognito, forward only, the watched percent setting) and `toggleWatched`, and Continue watching's `record` skips incognito too. Don't write `progresses` from screens.
- Worklet runtimes (`runOnRuntimeAsync`) are only for pure, high-frequency work whose input is already off the JS thread. There are none now: download progress comes from FFmpeg's statistics callback, and `useDownloadStore.initialize()` turns FFmpeg's log lines off (`disableLogs`, `NEVER_PRINT_LOGS`) so they stay native. Sessions still keep their logs for `failureReason`.

**Downloads (FFmpeg n6.0, `src/features/downloads/`)**
- FFmpeg n6.0 has no `-extension_picky`. Use `-allowed_extensions ALL` for disguised HLS segments, but only when the probe says the input is HLS. For a direct file (VegaMovies' MKVs), FFmpeg rejects HLS options with "Option … not found".
- `session.getOutput()` is every log line joined together, so decoder errors land inside FFprobe's JSON. Parse only the `Level.AV_LOG_STDERR` entries.
- `ReturnCode` is an object: use `getValue()` in messages.
- When FFmpeg 6.0 converts a source's own subtitles to `mov_text`, it writes their language as `und`, so players list them as "Track 1, 2". MP4 also drops track titles. The download command sets each subtitle's language explicitly (`-metadata:s:s:N language=…`), from the probe for embedded tracks and from the provider for external ones.
- Some CDNs (NetflixMirror's) break FFmpeg's reused HLS connections, so only the first (audio) playlist loads. When the probe finds no video, it retries with `-http_persistent 0`.
- Some servers (megaplay-hd) put a 1×1 PNG in front of each HLS segment's MPEG-TS data. ExoPlayer resyncs past it, so streaming works. FFmpeg 6 reads the segments as a `png` picture with no audio, and has no option to force the segment format. Such downloads fail early with "Try another server" (megaplay-vidstream works).
- Downloads live in app storage (`UWUMI_DIR/downloads`). There's no migration from the old shared folder.
- A download is `downloading` from the moment its probe starts. A running download's FFmpeg session and progress live in `useDownloadRunStore` (memory only, `DownloadRun` in `model.ts`), apart from the saved records, so a progress tick neither re-saves nor re-reads the list. The session appears once FFmpeg runs; `isPreparing()` (nothing received yet) tells "Getting ready…" from real progress, which `downloadProgressText()` words for the row and the notification, and `isActive()` is running or queued.
- Removing downloads (`removeDownloads`) takes them off the list at once and deletes their files once Undo's toast has gone (10 s); the files wait in the saved `pendingDeletes`, which `initialize()` deletes if the app closed first. TV has no Undo (a remote can't reach a toast), so deleting there asks first.
- Downloads made without picking a server (selection → Download, a row's Retry) go through `bulk.ts`'s `downloadEpisode`: the server that played last first, then the next whenever the probe fails, so a megaplay-hd failure moves on to vidstream. Retry fetches fresh sources (saved links expire) and puts the server that couldn't be downloaded last; each download keeps its `server`.
- `download()` records failures on the download instead of throwing, so read the status it resolves with. FFmpeg sessions outlive a JS reload; `initialize()` cancels them and fails the records they leave behind.
- To work on the Downloads screen without downloading, use the dev-only example screen's "Add fake downloads" (`src/features/downloads/devFixtures.ts`). It covers every status and saves the fakes like real downloads. Their ids start with `fake-`, and "Remove fake downloads" clears only those. The file is only required behind `__DEV__`, so release bundles leave it out.
  - Fast Refresh of the download store re-runs `initialize()`, which turns the downloading and pending fakes into "Interrupted" failures. Add them again.

**Backup**
- `src/features/data/backup.ts` lists every value a backup keeps in its `LIBRARY`, `SETTINGS` and `PREFERENCES` tables. A new persisted setting isn't backed up until it has an entry there. Keep the file format (`FORMAT`) readable by older backups.

**Consumet and extensions**
- Provider failures carry a kind: consumet's `ProviderError` (`network`, `blocked`, `not-found`, `parse`), the `cause` of a provider `MetaError`. Registry bundles throw it as a tagged plain `Error` (`name: 'ProviderError'`), so test with `ProviderError.is`, never `instanceof`. A bundle resolves `src/models` from the app's own library at run time, so bundled provider code may only import types from models: anything new it constructs would crash an app on an older library.
- `matchProviderEpisodes` rejects when the movie provider fails (offline, blocked, broken) instead of returning TMDB's info without ids; `useEpisodeList` then lists TMDB's episodes beside the error card.
- Since consumet 4, server names start with the extractor that reads them (`<extractor>-<label>`). Some name an extractor the registry doesn't have (AniNeko's `vivibebe-…` and `dood-…`, which it extracts itself), so `watchQueries` hands those servers to the provider's `fetchEpisodeSources`.
- A movie or show's info page reads TMDB alone (`META.TMDB.fetchTmdbInfo`, a query key without the provider), so it doesn't wait for the provider's search and scrape; the episode list adds the provider's ids with `matchProviderEpisodes`. Manga chapters are matched from the cached AniList info (`Anilist.Manga.fetchChapters`), so AniList is asked once. Both need consumet past 4.0.0.
- When a provider doesn't find the title, the episode has no `id`. It still opens; the watch screen and the episode actions sheet show "Not on <provider>" (`notOnProvider()` in `src/utils/episodes.ts`).
- Installed extensions are `useExtensionStore`'s `installed` state (with `installedExtensions()` and `updateAvailable()`). Don't read the `ext_` MMKV keys for that; only the store's actions write them.
- Providers' sources come from `watchQueries` already cleaned up (`PlayableSource`: subtitles typed, the thumbnails track split out, headers as strings). The player, the episode sheet and downloads all take that shape.
- Don't rename the registry key `extension_registry_v2`. Keep the watch screen's `listedEpisode` lookup: it maps old Continue Watching keys.
- The app runs providers from the registry cache and checks their sha256, so rsyncing consumet into `node_modules` doesn't change a provider. To try an unpublished provider fix in a dev build:
  1. Build its bundle in a scratch copy of consumet (`tsc -p tsconfig.dist.json && node scripts/build-extensions.js && node scripts/hermes-safe-dist.js`).
  2. Push it to `files/uwumi-dev/dev-extensions/<id>.js` (`adb push`, then `run-as com.x2004durgesh.uwumi cp`).
  3. Reload. `readDevExtension` in `useExtensionStore.ts` runs it unverified.
  - Extractors still come from the registry.
  - Delete the folder when you're done.

**Releases (`yarn release`, release-it 19)**
- `--dry-run` still runs `npm version`, so `package.json` is left bumped. Restore it afterwards.
- Any change to `package.json` makes the running Metro rewrite `src/uniwind-types.d.ts` unformatted, which fails release-it's clean-tree check. Wait a few seconds, restore the file, then start.
- `--config <file>` is merged with `package.json`'s `release-it` block, and the hook arrays are concatenated. To replace the config for one run (for example, Android and iOS builds in parallel), also pass `--configDir` pointing at a folder with no `package.json`.
- release-it reads `GITHUB_TOKEN` from the environment. Load it from `.env` inline (`GITHUB_TOKEN="$(sed -n 's/^GITHUB_TOKEN=//p' .env)" npx release-it …`), never echo it.

**OTA and links**
- OTA bundles are assets on GitHub release `v<version>`. A new bundle only loads in a fresh process (Force stop, open, then Force stop and open again). About shows the stored bundle, not the running one.
- Share links are `https://uwumi.vercel.app/info/<mediaType>?…`, with the same query as `uwumi://info/…`.

## Testing on devices

- **Argent does all device work, unasked:** running, driving, checking, testing and profiling the app on the Pixel, the iOS simulator and the TV emulator.
  - Before the first argent step of a kind in a session, load its skill yourself:

    | Task | Skill |
    |---|---|
    | Start, reload or debug the app; Metro; build failures | `argent-react-native-app-workflow` |
    | Boot or connect a device | `argent-android-emulator-setup`, `argent-ios-simulator-setup` |
    | Tap, type, scroll or screenshot on the phone or simulator | `argent-device-interact` |
    | Android TV (D-pad only, never taps) | `argent-tv-interact` |
    | Check a change on screen | `argent-test-ui-flow` |
    | Before/after visual check | `argent-screenshot-diff` |
    | Write, run or fix a test in `.argent/e2e/` | `argent-create-e2e` (`argent-qa-e2e` for regression tests from acceptance criteria) |
    | JS logs, evaluate JS, component tree, network requests | `argent-metro-debugger` |
    | Perf | `argent-react-native-optimization` first (it measures with `argent-react-native-profiler`) |
    | Native CPU, hangs, memory, iOS launch time | `argent-native-profiler` |
    | Screen video | `argent-screen-recording` |
    | App permissions | `argent-settings-permissions` |

  - When the `mcp__argent__*` tools aren't loaded (as in VS Code sessions so far), call the same tools through the CLI: `argent run <tool> --udid <id> --x 0.5 --y 0.5` or `--args '<json>'`. `argent tools describe <tool>` lists a tool's flags. The skills' steps apply unchanged.
  - Use argent rather than raw `adb input`, `simctl` or osascript for taps and gestures. adb stays for what argent has no tool for: logcat, `reverse`, installs, deep links.
- **Android emulators:**
  - `Pixel_10` (phone) and `Android_TV_14` (D-pad on the Mac keyboard).
  - Emulators can't receive a cast, so Cast needs a real Chromecast or Google TV. Google TV images include the Cast receiver, and with `sudo emulator -avd <tv> -vmnet-bridged en0 -no-snapshot` a real phone finds it on the Wi-Fi. But the receiver has no device credentials ("Cannot get device credentials"), so senders drop it at the authentication step. Without bridging, phones can't even discover it: TV emulators only network over Ethernet, and Android TV refuses Wi-Fi while Ethernet is plugged in.
  - Serials follow boot order, so check with `adb -s <serial> emu avd name` and always pass `-s`.
  - An emulator that shows `unauthorized` or `offline` while the adb keys haven't changed has usually frozen resuming its quick-boot snapshot (`yarn android` starts it from one): `adb -s <serial> emu avd heartbeat` stays at 0. Stop it (`adb -s <serial> emu kill`) and cold-boot it with `emulator -avd <name> -no-snapshot-load`, rather than touching keys. With both running, `adb -s <serial> reverse tcp:8081 tcp:8081`.
  - Package `com.x2004durgesh.uwumi`.
- **Deep link to an info page:** `adb -s <serial> shell "am start -a android.intent.action.VIEW -d 'uwumi://info/movie?id=27205&metaProvider=tmdb&type=Movie&title=Inception' com.x2004durgesh.uwumi"`. The provider is the saved one; switch it from the dropdown.
- **Turn off the dev menu's Tools button** (the floating gear) when testing. It intercepts taps and D-pad focus, and broke iOS player rotation.
- **LogBox toasts** sit over the bottom of the screen and swallow taps. Dismiss them.
- **argent taps don't reach heroui toasts** (their action buttons), on Android or iOS, though a finger does. Check a toast's action by hand, or call its handler through `debugger-evaluate`. Long-press tests that remove Continue watching cards change the user's data: snapshot the store first (`__r.getModules()` → the store module) and restore what the test removed.
- **zsh** expands `ReactNativeJS:*` as a file pattern. Quote logcat filters: `adb logcat -s 'ReactNativeJS:*'`.
- **TV emulator stale clock:** a quick-booted TV can resume with an old clock, which breaks providers' TLS. Fix with `adb -s <serial> shell cmd alarm set-time $(($(date +%s) * 1000))`.
- **iOS simulator:** drive it with argent (`gesture-tap`, `describe`, `screenshot`). Ask the user to navigate only if argent can't reach it.
  - If reload fails with "no permission to save ReactNativeDevBundle.js", delete that file from the app container's `tmp/` and relaunch.
- **Sharing devices:** one session drives an emulator at a time. If the user is tapping, stop driving it, and capture logs instead. A logcat dump can run in the background; logcat keeps its buffer from the last `-c`.
- **Cast proxy from another device:** the work Mac's firewall drops inbound connections to its Wi-Fi IP, so the URL `register()` returns can't be reached from a sim or emulator. Instead:
  1. Register a stream with `argent run debugger-evaluate` (`globalThis.expo.modules.CastProxyModule.register(url, headersJson)`).
  2. For the Pixel, `adb forward` its port; the iOS sim needs nothing, since it shares the Mac's loopback.
  3. From the TV emulator, fetch `10.0.2.2:<port>/p/…`.
  - Toybox `nc` hangs up when stdin ends, which drops the reply. Keep stdin open: `(printf 'GET … HTTP/1.0\r\n\r\n'; sleep 30) | nc 10.0.2.2 <port>`.
- **After a release, rebuild the debug apps before running e2e tests.** A debug build older than GitHub's newest release shows the update dialog on every launch (dismissing it lasts only for the session). It sits over the app, so the tests' taps, on the tab bar first, do nothing, which looks like a broken tab bar. The version comes from `app.json`.
- **argent `network-conditions` on an Android emulator** can leave it without internet after the reset (requests hang; a stream link cached meanwhile stays dead). Check with `fetch` through `debugger-evaluate`, cycle `svc wifi` and `svc data` off and on, and reload the app. Long delays on the iOS simulator stall the app; prefer lowering a timeout in code for a moment.
- **On the iOS 27 simulator the watch screen closes itself** about 10 s after it opens (it reads a drop out of fullscreen as leaving), with or without the current changes; see the iOS 27 rotation note in memory. Check the player on iOS with that in mind.
- **Pause the player before driving its controls in a test:** on a playing video each argent tap waits about 3 s for the screen to settle, which can land after the controls have hidden (5 s). `watch/anime-watch-android` checks the button reads Play and pauses again if not.
- **argent taps in the landscape player land in the wrong place** (the runner keeps portrait coordinates). Turn Settings → Player → Rotate to landscape off before driving the player's controls or menu, and back on after, as `watch/anime-watch-android` does.
- **argent `describe` on Android** can return the previous screen's tree for a few seconds after a change (the registry refresh, an extension update). Check with a screenshot before tapping by coordinates.
- **argent `describe` on iOS leaves out views with a context menu** (`Link.Menu`, so the Continue watching cards). VoiceOver still reaches them; `native-describe-screen` with the bundle id lists them.
- **`uiautomator dump` fails silently on the uwumi TV app** and leaves an older `/sdcard/ui.xml` in place, so its contents can be from another session. Delete the file first, or read focus from argent's `describe`.
- **A failed e2e test leaves its state behind.** The watch and reader tests turn incognito on first and off at the end, so one that fails between leaves incognito on (its banner breaks later snapshots, and the next run's "incognito off" check fails). Search tests can leave a recent search. Before rerunning, turn incognito off in More and remove only the test's own recent search (the others are the user's).
- **The work network blocks some provider hosts:** AnimePahe answers `net::ERR_CONNECTION_RESET` everywhere, so the info page shows "Couldn't load episodes" and the anime info, watch and download tests fail at the episode list. MangaDex gives "Network Error" from the Android emulator (the iOS simulator reaches it), so `manga-info-android` and `reader-android` fail at the chapters. Movies and the TMDB/AniList pages load. Check a screenshot before blaming code.
- **Device-only checks:** say what is still untested (iOS, TV, release builds) rather than implying it works.
