# home

The Anime, Manga and Movies tabs: their feed rows (`MediaBrowser`), each tab mounted on first visit (`LazyTab`). Routes: `app/(tabs)/index.tsx`, `manga.tsx`, `movies.tsx`. The rows themselves are shared (`components/media/`), and Continue watching comes from `history`.

- `NewFromFavoritesRow`: favorites with episodes out since the viewer last watched one (`useUnwatchedCounts` with `startedOnly`), badged "N new".
- `HomeHero` (TV only): the focused card's title, details and synopsis above the rows. Cards report focus through `onItemFocus`, and `stores/useHomeHeroStore` keeps one hero per tab in memory. TV's first focus is the first Continue watching card, else the first feed's.
