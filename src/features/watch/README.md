# watch

The player: uwumi's parts of the toolkit's player (`AppVideoProvider`, mounted once in the root layout), the seek bar (`components/slider/`), servers and their rotation, subtitles, provider choice and Cast. Route: `app/watch/[mediaType].tsx`.

Subtitle style on phones is a panel beside the video (`components/SubtitleStyleMenu.tsx`, rendered after `VideoPlayer`), with the shared `components/media/SubtitlePreview.tsx` as its sample. `ServerStatus.tsx` is the card shown while no server plays (finding one, every one failed, not on this extension) and the corner chip while one starts; both count the wait.
