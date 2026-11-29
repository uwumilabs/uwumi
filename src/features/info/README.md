# info

The info page of a show, film or manga. Route: `app/info/[mediaType].tsx`.

- `InfoPage`: anime, films and TV shows as one FlashList: `InfoHeader` as its header, then the Episodes and About tabs. The tabs pin under the bar by hand (an overlay that shows once the in-list row reaches the bar): FlashList's sticky headers also shift the row by their offset before it pins. A film has no tabs: its header, where it plays from, and its details.
- `EpisodeRow`: compact numbered rows (anime) or rows with stills (TV shows); the next episode highlighted with a play button; swipe to mark watched; long press for `EpisodeActionsSheet`, which a row's download button opens at the download step.
- The Episodes tab's strip (`EpisodeStrip`): search (Return with a number goes to it), the filter sheet (`EpisodeFilterSheet`, filters in `stores/useEpisodeFilterStore`), the source, season and range chips; the strip pins whole under the bar. Long lists get a fast-scroll thumb (`EpisodeScrubber`), whose tap opens `GoToEpisodeSheet`.
- Selection: a long press starts it (`stores/useEpisodeSelectionStore`), a long press on another selects everything between; `hooks/useSelectionActions` marks watched, unwatched or up to here (with Undo) and downloads several at once (`downloads/bulk.ts`). The bar and toolbar are native on both: Android's Compose top app bar and Material floating toolbar (`InfoTopBar.android.tsx`), iOS's header and bottom toolbar (`InfoTopBar.ios.tsx`); the page adds only the hint under them.
- Coming back from the player, the page scrolls to the row it was at: the player's landscape window lays the hidden page out again and moves its list without a scroll event.
- `AboutTab`: the story, details, characters and voices (or cast), related titles and more like this.
- `hooks/useContinueTarget.ts`: where Continue points, and how much is watched. `hooks/pageScroll.ts` shares the page's scroll with the top bar.
- The bar: Android's is a Compose top app bar (`InfoTopBar.android.tsx`); iOS's is the native header, which turns solid with the title once the artwork has scrolled under it (`InfoTopBar.ios.tsx`).
- TV has its own layout (`InfoTV`, no bar): the title and details over the artwork, Continue (first focus), Episodes, Trailer and favorite, then an Up next row. Episodes opens `TVEpisodes`: ranges or seasons on the left, the list, and a preview of the focused episode; Go to episode, or a number key on the remote, opens `TVJumpPad`. Back returns focus to Episodes.
- Manga chapters are still `Chapters`, one list with the header above it.
