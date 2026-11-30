# settings

Settings on TV: `components/SettingsTV.tsx` draws it as two panes, the rows on the left and the focused row's screen on the right, as TV apps do. The route, `app/(settings)/settings.tsx`, lists the rows (`TV_PANES`) with the screens' own route components, since a feature can't import routes; phones and iOS keep the route's own list. `settingsPane.ts` tells a screen it is showing in the pane (`useInSettingsPane`), for one that would otherwise take the focus as it mounts (Appearance's accent cards).
