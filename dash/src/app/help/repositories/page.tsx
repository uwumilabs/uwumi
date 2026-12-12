import type { Metadata } from "next";
import { LINKS } from "@/constants";

export const metadata: Metadata = {
  title: "Adding extensions · uwumi",
  description: "How to add an extension repository to uwumi, what the Untrusted badge means, and what to do if one won't add.",
};

const UPDATED = "12 December 2026";

export default function RepositoryGuide() {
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
        <h1>Adding extensions</h1>
        <p className="legal__updated">Last updated {UPDATED}</p>

        <p>
          uwumi comes with no sources of its own. Extensions are what find and play anime, films and TV, and read
          manga, from sites on the web. They come from repositories: lists of extensions that someone publishes at a
          web address and signs, so uwumi can check that what it downloads is what they published.
        </p>

        <h2>Find a repository</h2>
        <p>
          Repositories are run by the people who write extensions, not by uwumi, which doesn&apos;t list or recommend
          any. The address comes from whoever publishes the repository, usually on their website or project page.
        </p>

        <h2>Add it</h2>
        <ol>
          <li>
            In uwumi, open <strong>Settings › Extensions</strong> and tap <strong>Add a repository</strong>. If you
            already have one, it&apos;s under <strong>Settings › Extensions › Repositories</strong>.
          </li>
          <li>
            Paste the address and tap <strong>Continue</strong>.
          </li>
          <li>
            Check what uwumi shows: the repository&apos;s name, its address and the key that signs it. If it&apos;s
            what you expected, add it.
          </li>
          <li>
            uwumi then offers the repository&apos;s extensions. Pick the ones you want and install them, or tap{" "}
            <strong>Later</strong> and choose them in Settings › Extensions.
          </li>
        </ol>
        <p>
          A repository&apos;s own page can also offer a link that opens uwumi with the address filled in. uwumi still
          shows you the repository and asks before adding it.
        </p>

        <h2>Trust</h2>
        <p>
          Extensions run code from their repository, so add only repositories you trust. A repository that
          uwumi&apos;s developers didn&apos;t sign carries an <strong>Untrusted</strong> badge. Once you add one,
          uwumi remembers its signing key and accepts only updates signed with it. If the key changes, uwumi stops
          updating that repository and says so; if its publisher really did change the key, remove the repository and
          add it again.
        </p>

        <h2>Updates</h2>
        <p>
          uwumi checks your repositories for new extension versions when it starts, if it hasn&apos;t checked in the
          last six hours, and whenever you pull down on the Extensions screen. With{" "}
          <strong>Update automatically</strong> on (Settings › Extensions), it installs them for you.
        </p>

        <h2>If a repository won&apos;t add</h2>
        <ul>
          <li>
            <strong>&ldquo;Couldn&apos;t reach it&rdquo;</strong>: check the address and your connection. If your
            network blocks the site, turn on encrypted DNS in Settings › Network.
          </li>
          <li>
            <strong>&ldquo;This isn&apos;t a valid extension repository&rdquo;</strong> or{" "}
            <strong>&ldquo;it names no signing keys&rdquo;</strong>: the address leads somewhere else, such as the
            publisher&apos;s web page. Use the address of the repository itself.
          </li>
          <li>
            <strong>&ldquo;It needs a newer version of uwumi&rdquo;</strong>: update the app, then try again.
          </li>
        </ul>

        <h2>Removing a repository</h2>
        <p>
          In Settings › Extensions › Repositories, remove it from its row. Its extensions are uninstalled; your
          history, favorites and downloads stay.
        </p>

        <h2>Still stuck?</h2>
        <p>
          Ask on <a href={LINKS.discord}>Discord</a> or open an issue on{" "}
          <a href={`${LINKS.github}/issues`}>GitHub</a>.
        </p>
      </main>
    </div>
  );
}
