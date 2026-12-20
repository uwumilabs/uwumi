import type { Metadata } from "next";
import { Download } from "lucide-react";
import { LINKS } from "@/constants";
import { OpenInUwumi } from "./open-in-uwumi";

export const metadata: Metadata = {
  title: "Send to your TV · uwumi",
  description: "Open uwumi on this phone to send its repositories to your TV.",
  robots: { index: false, follow: false },
};

/**
 * The link a TV's QR code holds (https://<site>/send-to-tv#to=…&code=…). Android opens uwumi straight from it; on an
 * iPhone, or a phone without uwumi, this page hands it to the app.
 */
export default function SendToTvPage() {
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
      <main className="container share__main">
        <section className="share__text" aria-labelledby="send-title">
          <h1 id="send-title" className="share__title">
            Send to your TV
          </h1>
          <p className="share__desc">
            Open uwumi on this phone to send the repositories it has to your TV. Your TV asks before adding them.
          </p>
          <div className="share__actions">
            <OpenInUwumi />
            <a href={LINKS.latestRelease} className="btn btn--ring">
              <Download aria-hidden />
              Download uwumi
            </a>
          </div>
          <p className="share__note">
            Don&apos;t have uwumi on this phone? Install it, add your repositories, then scan the code again.
          </p>
        </section>
      </main>
    </div>
  );
}
