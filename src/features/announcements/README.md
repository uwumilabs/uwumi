# announcements

News from uwumi, posted on the website with no server: the app reads `https://uwumi.vercel.app/announcements.json`, which is `dash/public/announcements.json` (`api/announcementQueries.ts`). Home shows the newest unread one as a card (`components/AnnouncementCard.tsx`'s `HomeAnnouncement`), More › Announcements lists them all (`components/AnnouncementsScreen.tsx`, route `app/(settings)/announcements.tsx`), and More's row and tab count the unread ones (`useMoreBadges` in `features/more/components/More.tsx`). `hooks/useShownAnnouncements.ts` keeps the ones for this install; `stores/useAnnouncementStore.ts` keeps which were read (MMKV, not backed up): dismissed on Home, or shown in the list.

## Posting one

Add it to `dash/public/announcements.json` and push: Vercel deploys the website, and apps pick it up within half an hour (or on Announcements' pull to refresh). Newest anywhere in the list; they're sorted by date.

```json
{
  "announcements": [
    {
      "id": "2026-12-26-anikoto-down",
      "date": "2026-12-26",
      "title": "AniKoto is down",
      "body": "Switch to another extension until it's back.",
      "level": "warning",
      "link": { "label": "Read more", "url": "https://uwumi.vercel.app/help/repositories" },
      "builds": ["github"],
      "platforms": ["android", "tv", "ios"],
      "versions": { "min": "5.0.0", "max": "5.2.0" },
      "until": "2027-01-05"
    }
  ]
}
```

- Required: `id` (never reuse one: it's how a read post is remembered), `date` (it shows from that day), `title`, `body`. Plain text.
- `level`: `info` (default) or `warning`. `link`: https only; TV shows its address instead of a button.
- `builds` (`play`, `github`), `platforms` (`android` is phones, `tv`, `ios`), `versions` (both ends included; `5.0.0-rc.3` comes before `5.0.0`) and `until` (the last day) narrow who sees it; leave one out for everyone. An unknown value in a list matches nobody, so a typo can't show a GitHub-only post in the Play build.
- Anything about repositories, extensions' sources or sideloaded updates goes to `"builds": ["github"]`: the Play build mustn't show them.
