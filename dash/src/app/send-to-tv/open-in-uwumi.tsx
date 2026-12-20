"use client";

import { useSyncExternalStore } from "react";
import { Tv } from "lucide-react";

const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};

/**
 * The TV's address and code arrive after `#`, which the browser never sends to this site, so they're read here: the
 * button hands them to the app as uwumi://send-to-tv?…
 */
export function OpenInUwumi() {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => "",
  );
  const query = new URLSearchParams(hash.slice(1));
  const to = query.get("to");
  const code = query.get("code");
  if (!to || !code) {
    return (
      <p className="share__desc">This link is missing the TV&apos;s address. Scan the code on your TV again.</p>
    );
  }
  return (
    <a
      href={`uwumi://send-to-tv?to=${encodeURIComponent(to)}&code=${encodeURIComponent(code)}`}
      className="btn btn--primary">
      <Tv aria-hidden />
      Open in uwumi
    </a>
  );
}
