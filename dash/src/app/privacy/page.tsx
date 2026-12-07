import type { Metadata } from "next";
import { LINKS } from "@/constants";

export const metadata: Metadata = {
  title: "Privacy policy · uwumi",
  description: "What the uwumi app keeps on your device, and what it sends to the services you use with it.",
};

const UPDATED = "7 December 2026";

export default function PrivacyPolicy() {
  return (
    <div className="share">
      <header className="share__bar">
        <div className="container">
          <a href="/" className="share__mark">
            <img src="/images/icon.png" alt="" width={36} height={36} />
            uwumi
          </a>
        </div>
      </header>

      <main className="container legal">
        <h1>Privacy policy</h1>
        <p className="legal__updated">Last updated {UPDATED}</p>

        <p>
          uwumi is an app for browsing and playing anime, manga, films and TV from sources you choose. It has no
          accounts, no ads, no analytics and no crash reporting, and its developer runs no server that receives your
          data.
        </p>

        <h2>What stays on your device</h2>
        <ul>
          <li>Your watch and reading history, progress, favorites and downloads</li>
          <li>Your settings, and the extension repositories you add</li>
          <li>Backups, which are files saved only where you choose</li>
        </ul>
        <p>Uninstalling uwumi deletes all of it, apart from backups you saved elsewhere.</p>

        <h2>What uwumi sends, and to whom</h2>
        <p>
          To show and play what you ask for, the app contacts these services directly from your device. Each handles
          the request under its own privacy policy.
        </p>
        <ul>
          <li>
            <strong>AniList and TMDB</strong>: titles, searches and the ids of what you open, for information,
            artwork and airing dates
          </li>
          <li>
            <strong>Extension repositories you add, and the sites their extensions use</strong>: the titles and
            episodes you open. uwumi comes with none; you choose them
          </li>
          <li>
            <strong>OpenSubtitles</strong>, when you search for subtitles, and <strong>AniSkip</strong>, for intro
            and outro times: the title and episode
          </li>
          <li>
            <strong>GitHub</strong>: the app version, to download app updates
          </li>
          <li>
            <strong>The DNS server you pick</strong> in Settings › Network, if you turn on encrypted DNS: the names
            of the sites the app looks up
          </li>
          <li>
            <strong>Google Cast</strong>, when you cast to a TV: what you cast
          </li>
        </ul>
        <p>
          A link you share opens this website, which asks AniList or TMDB for that title&apos;s details to show it.
        </p>

        <h2>Notifications and permissions</h2>
        <p>
          Episode alerts are scheduled on your device; no push service is used. uwumi uses the internet,
          notifications, and a background service that keeps downloads running.
        </p>

        <h2>Children</h2>
        <p>uwumi isn&apos;t meant for children under 13, and doesn&apos;t knowingly collect anything from anyone.</p>

        <h2>Changes and contact</h2>
        <p>
          Changes to this policy are posted on this page with a new date. Questions: open an issue on{" "}
          <a href={`${LINKS.github}/issues`}>GitHub</a> or ask on <a href={LINKS.discord}>Discord</a>.
        </p>
      </main>
    </div>
  );
}
