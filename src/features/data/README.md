# data

Settings → Data and storage: backups (`backup.ts`, which lists every saved value a backup keeps) and the cache (`cache.ts`). `bootstrap.ts` runs the automatic backup and, when that setting is on, clears the cache at launch. Route: `app/(settings)/data.tsx`.

Home's one-time "Back up automatically?" card (`components/AutoBackupCard.tsx`) offers automatic backups to people with history or favorites who have them off; it reuses `backup.ts`' options and folder picker (`chooseBackupFolder`, shared with setup's Keep it safe page).
