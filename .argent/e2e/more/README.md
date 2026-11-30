# More e2e tests

The More tab's switches (Incognito, Downloaded only) and the History, Favorites and Statistics screens it opens. Every test starts with `../_shared/start-<platform>.yaml`. Read `../README.md` first.

Since the Phase 6 redesign (2026-11-30) More holds only what's yours: Incognito (`more-row-incognito`, titled "Incognito", was "Incognito mode") and Downloaded only; History, Favorites, Downloads (`more-row-downloads`, trailing "N downloading") and Statistics; then one Settings row (`more-row-settings`, with a red count of extension updates). Data and storage, Extensions, Player settings, About, the episode notifications switch and Example moved to Settings, and their `more-row-*` ids are gone. The Downloads test is `../settings/downloads-*`.

| Flow | Steps | Touches | Back to back? |
|---|---|---|---|
| `toggles` | Incognito on → the "Incognito mode" banner shows on the Anime tab (More's row reads "Incognito", so the banner is the only "Incognito mode" text) → off → banner gone. Downloaded only on → off. Android checks each switch with cropped snapshots; iOS reads the switch value (`0`/`1`) from the accessibility tree | preferences `incognito` and `downloadedOnly`, both end off. Needs: both off at the start. A run that dies midway can leave either on: turn it off in More before the next run | Yes |
| `history` | More → History → Manga → Movies → Anime tabs → (iOS) Clear history dialog → Cancel → back | nothing (the dialog is cancelled) | Yes |
| `favorites` | More → Favorites → Manga → Movies → Anime tabs → back | nothing | Yes |
| `history-tv-android` | Android TV: rail → More → History → the header's Clear history → the dialog holds the D-pad through presses in every direction → Up, OK on its Close → History still open → back | nothing (the dialog is closed from its X) | Yes |
| `statistics` | More → Statistics → Manga ("Chapters read") → Movies → Anime ("Watched duration") → back | nothing | Yes |

Both platforms have each flow, passing twice in a row on 2026-11-14, except `toggles-ios` (one pass: its second run started with the simulator's own Downloaded only switched on, and the test expects both switches off). Android's `toggles`, `history` and `favorites` keep cropped snapshots of the switches and the selected tab in `__baselines__/`.

**Android after Phase 6 (2026-11-30):** `history`, `favorites` and `statistics` pass unchanged (their rows kept their ids). `toggles-android`'s steps still match; its four switch-row baselines were re-taken because the rows changed on purpose: the title is "Incognito", and an off switch now has a dark outlined track with a grey thumb (it was a filled blue track with a white thumb, which read as on). All four pass twice in a row.

**iOS after Phase 6 (2026-11-30):** iOS More is now the logo, then inset-grouped cards: the two switches, History / Favorites / Downloads / Statistics, Settings (all of it fits above the floating tab bar, so nothing scrolls). Run as they were, all four iOS files failed at their first raw tap on a row, which landed on the wrong row or on nothing. One of them did damage: `toggles-ios`' old Incognito tap (0.884, 0.367) landed on the new Downloaded only switch and turned it on (put back through `usePreferencesStore`). The raw taps now use the new frames, and `toggles-ios` handles the two layouts More can have with the banner up (below). Every tab bar tap is repeated once under a `when:` if its screen didn't open, as in `../watch/anime-watch-ios`. `history-ios`, `favorites-ios`, `statistics-ios` and `toggles-ios` each pass twice in a row on the iPhone 18 Pro simulator (iOS 27.2). Row frames with incognito off (x 0.040–0.960): History y 0.438–0.498, Favorites 0.500–0.560, Downloads 0.561–0.621, Statistics 0.622–0.682, Settings 0.710–0.774 (0.064 tall with its red update count, 0.060 without); switches at x 0.769–0.921, Incognito y 0.291–0.323, Downloaded only y 0.360–0.392.

## Bugs found

| Found | Bug | Where | Found by |
|---|---|---|---|
| 2026-11-14 | **More's switches have no accessibility label on iOS**: VoiceOver reads only "0" or "1". **Fixed:** they read "Incognito, 0" and "Downloaded only, 0" (2026-11-30). | `src/components/native/list/List.ios.tsx` (the `Toggle` in `Item`'s toggle branch) | `toggles-ios` |
| 2026-11-14 | **Turning Incognito on while on More leaves a status-bar-tall gap under the banner** on iOS (the content keeps the status bar's inset below a banner that already covers it). Until 2026-11-14 leaving More and coming back cleared it. On 2026-11-30 it sometimes stays after that too, and the Anime tab showed the same gap (the search field a status bar lower than with incognito off). **Fixed** 2026-11-30: iOS native tabs give each tab its own `SafeAreaProvider`, which overrode the banner's top inset of 0 with a native measure (the status bar's height, sometimes stale). Screens now take their top padding from `useScreenTopInset` (`src/hooks/`), which the banner's own context zeroes. The tests' second-layout tap (0.405) stays as a harmless fallback. | `src/app/_layout.tsx` (`IncognitoFrame`), `src/hooks/useScreenTopInset.ts` | `toggles-ios` |
| 2026-11-14 | **The incognito banner has no testID**, so tests can only find it by its exact text, which More's row title shared on Android. Since Phase 6 the row reads "Incognito", so the text no longer collides (`watch/anime-watch-android` checks the banner on More now); still no testID. | `src/app/_layout.tsx` (`IncognitoFrame`) | `toggles-*` |
| 2026-11-14 | **HorizontalTabs' tabs aren't exposed as tabs and have no selected state** (History, Favorites, Statistics, Extensions). Partly fixed by 2026-11-30: on iOS the pill rows (Appearance, Extensions) report the chosen option as selected; the options are still groups, not tabs. | `src/components/ui/HorizontalTabs.tsx:24-31` | `history-ios` |

## Quirks

- iOS: the rows here are SwiftUI, outside the runner's tree. Tests check them with raw `tool: await-ui-element` (`selector: { identifier: <row id> }`) and tap them with raw `tool: gesture-tap` at the describe frame's centre, then prove the destination with its RN screen root (`history-screen`…).
- iOS: row positions depend on layout. Since Phase 6 everything fits above the floating tab bar, but the incognito banner pushes the rows down, by 0.028 of the screen (the banner) or by 0.098 (the banner plus the stale gap above). With the banner up, the Incognito switch is at y 0.335 in the first layout, where 0.405 is the Downloaded only switch; in the second it's at 0.405, where 0.335 is empty space over the logo's padding. So switching incognito off (`toggles-ios`, `../watch/anime-watch-ios`) taps 0.335, again if the banner is still up, then 0.405 if it's still up. Downloaded only shows nothing the runner can read, so its taps aren't repeated: a run that dies between its two taps leaves it on.
- iOS: argent's taps are often dropped on the iOS 27.2 simulator, far more through the recorder (`e2e-add-step`) than in a replay: about one recorded tap in three on 2026-11-30. Each tab bar tap is repeated under a `when:` if its screen didn't open; raw row taps aren't, since a retry sent during a slow push can land on the opened screen's rows.
- iOS: about one tap in 16 is lost within a second of a native push or pop. `await: { idle: true, stableFor: 800 }` after each push, pop and snapshot fixed it.
- Android: before Phase 6, with the incognito banner up, `more-row-settings`' centre sat behind the tab bar. More is shorter now (Settings at about 0.62–0.69 of the screen height, the tab bar from 0.86), so it no longer does; tests still go to Settings first.
- Switch state isn't selectable in YAML on Android; it's checked with cropped snapshots plus a behavioural check (the banner).

## Not tested

- History, Favorites and Continue rows themselves: opening, removing and clearing them would change user data.
- Download queue: see `../downloads/`.
- New episode notifications (the system permission prompt).
