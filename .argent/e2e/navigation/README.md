# Navigation e2e tests

The home tabs (Anime, Manga, Movies, More), search, and browsing a feed's full list. Every test starts with `../_shared/start-<platform>.yaml` and ends on the Anime tab. Read `../README.md` first.

| Flow | Steps | Touches | Back to back? |
|---|---|---|---|
| `tabs` | Anime → Manga → Movies → More (snapshot `more-tab`) → Anime, each proven by its screen root | nothing | Yes |
| `search` | Anime: open search → type "naruto" without submitting → results in `search-list` → clear → leave (Android: Back twice, the first closes the keyboard; iOS: edge swipe). Movies: the same with "inception" | network. No recent search is added: nothing is submitted or opened | Yes |
| `browse` | Anime: the first feed's See more → `browse-screen` grid with cards → back. Movies: the same | network | Yes |

| `tabs-tv-android` | Android TV: Left ×6 to the rail (lands on the current tab) → Down, OK → Manga → the same to Movies and More → Up ×3, OK → Anime, each proven by its screen root | nothing | Yes |

Both phone platforms have each flow (`<flow>-android.yaml`, `<flow>-ios.yaml`), passing twice in a row on 2026-11-14. After the Phase 6 More redesign (2026-11-30) `tabs-ios`' `more-tab` baseline was re-taken (the logo, then inset-grouped cards: the two switches, History / Favorites / Downloads / Statistics, Settings) and it passes twice in a row. That baseline holds Settings' red count of extension updates (a 24 pt red circle, 3 on the simulator then; re-taken once more for that circle the same day), so it fails whenever that count changes: re-take it then, or move the check off the badge. `tabs-android`'s `more-tab` baseline (2026-11-14) hasn't been re-taken since the redesign. TV tests (`-tv-android.yaml`) run on the Android TV emulator with `--platform android`; D-pad presses are raw `tool: tv-remote` steps, and a press that lands somewhere unexpected fails the next screen check.

## Bugs found

| Found | Bug | Where | Found by |
|---|---|---|---|
| 2026-11-14 | **The search screen has no way back on iOS** except the edge swipe: no header and no back button. | `src/app/_layout.tsx:183` (`search/[mediaType]` takes the stack's `headerShown: false`), `src/app/search/[mediaType].tsx:59-76` | `search-ios` |
| 2026-11-14 | **Icon-font glyphs leak into accessibility labels**: "See more, ", ", Trailer", ", Webview". Screen readers read the private-use glyphs. | e.g. `src/components/media/MediaCarousel.tsx:87` (`feed-see-more`) | `browse-android` |

## Quirks

- Repeated cards share `media-card`, and actions pick the smallest matching frame, which is often a half-visible card. Anchor on a fixed element: `{ id: media-card, next: { text: { matches: '^Popular$' } } }`, `{ id: media-card, next: { id: BackButton } }`.
- Tapping a search result records a recent search (`onItemPress={recordLiveQuery}`); typing without submitting doesn't. Tests that open a result remove the recent search they added.
- After clearing a search the field keeps focus: on Android the first Back closes the keyboard.

## Not tested

- Submitting a search (it writes a recent search) and the recent-search rows themselves, except where `info/movie-info` and `info/manga-info` remove the one they add.
- Manga search, and the Manga tab's See more.
