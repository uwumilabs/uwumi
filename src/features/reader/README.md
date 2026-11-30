# reader

The manga reader. Route: `app/read/[id].tsx`, which holds the page list, its taps and what each page shown saves.

- `pages.ts`: the list's items (each chapter's pages between its start and end cards), the chapter label, and the prefetching: the next pages downloaded and the nearest two decoded, and the next chapter's page list and first pages from halfway through a chapter.
- `stores/useReaderStore.ts`: what the reader shows over the pages, kept out of the route so a page turn or the menu re-renders only what reads it: the chapter and page on screen, the menu, the settings sheet and the tap zones hint.
- `components/`:
  - `ReaderHeader`: the menu's top, the native header (see-through, with a shade) naming the series and chapter, and the settings button. It stays until the pages show, for its back button.
  - `ReaderMenuBar` and `PageSlider`: the menu's floating bottom bar, with the previous and next chapter, the page slider (heroui) and the reading mode (`TabRow` pill: the sideways mode in its direction, vertical, webtoon).
  - `ReaderSettingsSheet`: the reader settings over the pages (the native `BottomSheet`): the page direction or the strip's gaps and padding, background, keep screen on, page number, tap zones.
  - `TransitionPage`: Mihon's page between chapters. The end card names the next chapter, its pages and whether they're loaded, with Read and All chapters. The long strip runs on past it into the next chapter (the route appends it as the card shows); the paged modes open it from the card. `TransitionPageTV` is the TV's, beside the last page.
  - `TapZones`: where a tap turns or opens the menu, and the zones in Mihon's colours, shown once: on the first chapter read and after they change (`tapZonesHintShown` in the reader settings).
  - `ReaderError`: a chapter its source couldn't give, with the next source that has it (`useChapterFallback`) in the same card.
  - `ReaderRemote`: TV. The remote turns pages, OK opens the TV menu, Back closes it, and the end card takes the focus.
  - `ReaderPage`, `PagePill`, `ChapterNav` (the strip's start and a failed chapter), `KeepAwake`.
