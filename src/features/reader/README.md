# reader

The manga reader. Route: `app/read/[id].tsx`, which holds the page list, its taps and what each page shown saves.

- `pages.ts`: the list's items (each chapter's pages between its start and end cards), the chapter label, and the prefetching: the next pages downloaded and the nearest two decoded, and the next chapter's page list and first pages from halfway through a chapter.
- `stores/useReaderStore.ts`: what the reader shows over the pages, kept out of the route so a page turn or the menu re-renders only what reads it: the chapter and page on screen, the menu, the settings sheet and the tap zones hint.
- `components/`:
  - `ReaderMenu`: the phone menu. On top, the native header (frosted glass on iOS, a shade on Android) naming the series and chapter, and the settings button; it stays until the pages show, for its back button. At the bottom, a floating bar with the previous and next chapter, the page slider (the shared `NativeSlider`: Compose's, UIKit's on iOS) and the reading mode (`TabRow` pill: the sideways mode in its direction, vertical, webtoon). Right to left mirrors the bar: page 1 at the slider's right end, the next chapter on the left.
  - `ReaderMenuTV`: TV's menu and remote, in place of `ReaderMenu` and the tap zones. The remote turns pages, OK opens the menu (its page track is a progress bar that Left and Right move along), Back closes it, and the end card takes the focus.
  - `ReaderSettingsSheet`: the reader settings over the pages (`BottomSheet`: native on phones, a side panel on TV): the page direction or the strip's gaps and padding, background, keep screen on, page number, tap zones.
  - `TransitionPage`: the page between chapters. The end card names the next chapter, its pages and whether they're loaded, with Read and All chapters. The long strip runs on past it into the next chapter (the route appends it as the card shows); the paged modes open it from the card. `TransitionPageTV` is the TV's, beside the last page.
  - `TapZones`: where a tap turns or opens the menu, and the zones, each in its own colour, shown once: on the first chapter read and after they change (`tapZonesHintShown` in the reader settings). Right to left mirrors every layout, so the left side turns forward.
  - Zoom: the paged modes zoom each page (`ZoomablePage` in `components/ui`); a tap zone pans a zoomed page on toward the next one and turns at its edge, and the list doesn't page while a page is zoomed. `StripZoom` zooms the long strip as a whole (pinch, or a double tap on a page), pans it sideways while it keeps scrolling (its scroll view is `StripScrollView`), and `StripPage` takes each page's taps.
  - `ReaderError`: a chapter its source couldn't give, with the next source that has it (`useChapterFallback`) in the same card.
  - `ReaderPage`, `PagePill` (phone and TV), `ChapterNav` (the strip's start and a failed chapter).
