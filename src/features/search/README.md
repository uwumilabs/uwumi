# search

The search screen's pieces (route: `app/search/[mediaType].tsx`, which takes an optional starting `query`).

- `filters.ts`: the filter options per media type. AniList (anime, manga) takes format, year, status and sort; TMDB (movies) only the type and year. Both filter by one year, so the year menu keeps to recent ones.
- `components/SearchFilterBar.tsx`: the format as `TabRow` (heroui tabs, as Favorites uses), the rest as `native/menu` chips.
- `components/SearchResults.tsx`: rows (`SearchResultRow`) that page in at the end, and the states: offline (with the recent searches under it), failed, and no results, which offers the likely fix (the other of anime and manga when it has a match, or clearing the filters).
- The recent searches (`RecentSearches`, in the route), which incognito doesn't add to (`useRecentSearchesStore`).
