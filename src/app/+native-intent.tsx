/**
 * Links from outside, before they're routed. A TV's QR code carries its address and code after `#`, which keeps them
 * out of the website's logs; routes read parameters from the query, so they move there.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  const hash = path.indexOf('#');
  if (hash < 0 || !path.slice(0, hash).endsWith('/send-to-tv')) return path;
  return `/send-to-tv?${path.slice(hash + 1)}`;
}
