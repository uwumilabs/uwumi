# Reader e2e tests

The manga reader: opening a chapter from manga info, its pages, the menu, the reader settings sheet, the reading modes and the chapter end card. Every test starts with `../_shared/start-<platform>.yaml`. Read `../README.md` first.

| Flow | Steps | Touches | Back to back? | Platforms |
|---|---|---|---|---|
| `reader` | Incognito on (More) → Manga → Popular See more → first manga → chapter 1 → pages (`reader-page`) → tap the middle: the menu (`reader-menu`: slider, previous and next, mode) → Next chapter from the menu → its pages → the settings sheet (`reader-settings-sheet`) → Webtoon → the slider to the last page → down to the end card (`reader-chapter-end`) → Read the next chapter (the strip runs on into it) → Left to right again → back to info → back to Manga → incognito off | network. Incognito is on for the run, so no reading progress is saved; it ends off. The reading mode is Webtoon for a moment and ends on Left to right, so the test expects Left to right (the default) at the start | Yes | Android, iOS (2 passes each, 2026-11-30, after the reader redesign) |

**2026-12-07:** `reader-android` passes unchanged with MangaPill as the manga default (MangaHere was unreachable from the emulator on this network, `NoRouteToHostException`, which fails it at `episode-search`). `reader-ios` is part-repaired and still fails: the home spotlight pushed the Popular row below the fold, so it now scrolls to it, and `reader-page-slider` (SwiftUI) reaches the runner's tree only after an accessibility read, so it's a raw check. It fails at step 67: the tap at the slider's right end (0.805, 0.858) no longer jumps to the last page in Webtoon, so `scroll-to reader-chapter-end` gives up at page 18/26. That needs a look at the slider after the 12-05 reader menu change. **2026-12-19:** iOS's slider is UIKit's now (`segmented-slider`), which moves only by its thumb: that step has to drag the thumb to the end rather than tap the track.

## Bugs found

- 2026-11-30 (zoom and right to left, checked by hand on the Pixel; the test then passed twice): a tap zone turned a zoomed paged page and left the list unable to swipe (now the tap pans the zoomed page on, and turns at its edge, zoomed back out); the long strip had no zoom, and a pinch on it turned it by three quarters of a screen (it zooms now: pinch, double tap, pan sideways while it scrolls); right to left kept the left tap zones going back and the slider running left to right (both mirror now).
- 2026-11-30 (reader redesign): none in the passes. On Android TV the reader is driven by `ReaderRemote`, now `ReaderMenuTV` (the remote turns pages, OK opens the menu, the end card takes the remote); TV has no e2e runner, its checks are in the report of that change.

## Quirks

- The menu opens with a raw tap in the middle of a page (a tap zone, not a control), and the slider's last page with a raw tap at the right end of its track: a long strip is longer than `scroll-to`'s 25 scrolls, so the test jumps to the last page before it scrolls to the end card.
- The first chapter ever read shows the tap zones once (`tapZonesHintShown` in the reader settings); the first tap takes them away and opens the menu as usual, so the test works either way.
- The info page's chapter list is the page itself (`manga-page`); chapter 1 is found by its row text (`^(Ch\.0*|Chapter )1(?![\d.])`). The chapters can take 30–60 s on the Android emulator: the test scrolls to the source picker (`chapter-provider-select`) and waits for the chapter search (`episode-search`), which shows once they have loaded.
- Android: the browse grid's first card is tapped as the one after the title (`next: { text: Popular Manga }`). `within: { id: browse-list }` picks the partly hidden card at the grid's foot (the smallest visible frame), whose centre is on the navigation bar: the tap opens Recents.
- On iOS the More switches are SwiftUI rows: tapped at their describe frame (y 0.196 with incognito off, 0.224 with the banner on). A miss by one row toggles Downloaded only instead: check More after a failed run.
- Providers fail on their own: MangaHere returned 404 for a Jujutsu Kaisen chapter. The reader then shows the failing-source card, which looks for another source that has the chapter ("Read on MangaPill"). That's a provider failure, not an app bug; pick a title the provider still serves.

## Not tested

- Zoom, the tap zones turning pages, the settings sheet's rows changing behaviour, right to left, and the failing-source card (it needs a failing provider; checked by hand on iOS by making MangaPill's pages fail, and on Android by seeding a MangaDex chapter list, whose pages the work network blocks). Zoom, the tap zones and right to left were checked by hand on Android on 2026-11-30.
