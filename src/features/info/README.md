# info

The info page of a show, film or manga. Route: `app/info/[mediaType].tsx`.

- `InfoPage`: anime, films and TV shows as one FlashList: `InfoHeader` as its header, then the Episodes and About tabs. The tabs pin under the bar by hand (an overlay that shows once the in-list row reaches the bar): FlashList's sticky headers also shift the row by their offset before it pins. A film has no tabs: its header, where it plays from, and its details.
- `EpisodeRow`: compact numbered rows (anime) or rows with stills (TV shows); the next episode highlighted with a play button; swipe to mark watched; long press for `EpisodeActionsSheet`, which a row's download button opens at the download step.
- `AboutTab`: the story, details, characters and voices (or cast), related titles and more like this.
- `hooks/useContinueTarget.ts`: where Continue points, and how much is watched. `hooks/pageScroll.ts` shares the page's scroll with the top bar.
- The bar: Android's is a Compose top app bar (`InfoTopBar.android.tsx`); iOS's is the native header, which turns solid with the title once the artwork has scrolled under it (`InfoTopBar.ios.tsx`).
- Manga chapters are still `Chapters`, one list with the header above it.
