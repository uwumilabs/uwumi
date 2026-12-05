# network

Settings → Network: encrypted DNS, for networks that block movie and show info (Jio blocks TMDB). The route is `app/(settings)/network.tsx`; TV shows `components/NetworkTV.tsx` in Settings' right pane, with rows the D-pad rings.

- `servers.ts`: the presets (Cloudflare, Google, Quad9, each by IP with its TLS name after `#`), custom server checks, and `dnsServers()`, which turns the saved setting into react-native-nitro-dns's server list: TMDB's domains routed to the server and `system` for the rest, or the server for everything.
- `dns.ts`: `startDns()` (from `bootstrap.ts`) applies the saved setting and follows it as it changes.
- `hooks/useDnsTest.ts`: Test looks `api.themoviedb.org` up through the chosen server with a resolver of its own, so the custom sheet can test before it saves.
- The setting lives in `stores/useNetworkStore.ts` (backed up), and `lib/dns.ts` wraps the library. A build without the native module hides the Network row and the "Try encrypted DNS" button `ErrorState` shows for a site that didn't answer.
