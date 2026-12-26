# more

The More tab (`components/More.tsx`, route `app/(tabs)/more.tsx`): what's yours (Incognito, Downloaded only, History, Favorites, Downloads, Statistics), Announcements and one Settings row. Its `useMoreBadges` holds the counts the rows show; the tab layout (`app/(tabs)/_layout.tsx`) puts their sum on the More tab, or on TV's rail splits off Settings' count onto the rail's own Settings.
