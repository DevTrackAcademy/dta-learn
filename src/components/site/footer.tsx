import Link from "next/link";
import { DTA_SITES, LEGAL_LINKS } from "@/lib/site-links";
import { Wordmark } from "./wordmark";

export function SiteFooter() {
  return (
    <footer className="section-dark mt-[var(--sp-section)] border-t-4 border-ink">
      <div className="mx-auto grid max-w-[1320px] gap-10 px-4 py-14 sm:grid-cols-2 md:px-8 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
        <div className="space-y-4">
          <Wordmark inverted />
          <p className="max-w-sm text-sm text-paper/70">
            Articles, animated interactive sessions, labs and quizzes, with Glitch, the AI tutor, beside you. Terminal and web labs run in your browser; coding labs are graded on our servers.
          </p>
        </div>
        <div className="space-y-2 text-sm">
          <p className="eyebrow">Learn</p>
          <Link href="/courses" className="block hover:underline">Course catalog</Link>
          <Link href="/dashboard" className="block hover:underline">Your dashboard</Link>
          <Link href="/pricing" className="block hover:underline">Pricing</Link>
          <Link href="/verify" className="block hover:underline">Verify a certificate</Link>
        </div>
        <div className="space-y-2 text-sm">
          <p className="eyebrow">DevTrackAcademy</p>
          {DTA_SITES.map((site) => (
            <a key={site.label} href={site.href} target="_blank" rel="noopener noreferrer" className="block hover:underline">
              {site.label}
            </a>
          ))}
        </div>
        <div className="space-y-2 text-sm">
          <p className="eyebrow">Account</p>
          <Link href="/login" className="block hover:underline">Sign in</Link>
          <Link href="/signup" className="block hover:underline">Create account</Link>
          <Link href="/profile" className="block hover:underline">Profile</Link>
        </div>
        <div className="space-y-2 text-sm">
          <p className="eyebrow">Legal</p>
          <a href={LEGAL_LINKS.terms} target="_blank" rel="noopener noreferrer" className="block hover:underline">Terms of Service</a>
          <a href={LEGAL_LINKS.privacy} target="_blank" rel="noopener noreferrer" className="block hover:underline">Privacy Policy</a>
          <a href={LEGAL_LINKS.refund} target="_blank" rel="noopener noreferrer" className="block hover:underline">Refund Policy</a>
        </div>
      </div>
      <div className="border-t-2 border-paper/15">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-4 py-5 font-mono text-[11px] uppercase tracking-[0.18em] text-paper/50 md:flex-row md:justify-between md:px-8">
          <p>© {new Date().getFullYear()} DevTrackAcademy · learn.devtrackacademy.tech</p>
          {/* Attribution required by the CheerpX Community licence (cheerpx.io/licensing). */}
          <p>
            Terminal labs powered by{" "}
            <a href="https://cheerpx.io" target="_blank" rel="noopener noreferrer" className="text-paper/80 underline hover:text-paper">
              CheerpX
            </a>{" "}
            from{" "}
            <a href="https://leaningtech.com" target="_blank" rel="noopener noreferrer" className="text-paper/80 underline hover:text-paper">
              Leaning Technologies
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
