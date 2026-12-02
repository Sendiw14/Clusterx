import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, PublicFooter, PublicHeader } from "@clusterx/ui";
import { MissingPath } from "@/features/missing-path";
import "@/features/record.css";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

/**
 * GLOBAL-404, Open end (brief 6.8): one lane runs in and stops beside the heading. Full brand shell, HTTP 404. 1.1 routes
 * (/app/workflows*) land here in 1.0. Static on purpose (public pages stay prerendered); the missing path is filled in on
 * the client. Unmatched URLs reach it through `app/[...unmatched]/page.tsx`, a per-request render that carries the nonce CSP.
 */
export default function NotFound() {
  return (
    <>
      <PublicHeader />
      <main id="main" tabIndex={-1} className="open-end frame">
        <svg className="open-lane" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <line x1="0" y1="12" x2="392" y2="12" />
          <line className="open-stop" x1="392" y1="2" x2="392" y2="22" />
        </svg>
        <div className="open-text">
          <p className="open-code">404</p>
          <h1 className="open-h1">That page does not exist.</h1>
          <MissingPath />
          <p className="lede">The address may be mistyped, or the page was never part of CLUSTERX 1.0. Try the home page, the documentation, or the console.</p>
          <div className="open-ctas">
            <ButtonLink href="/" variant="primary">Home</ButtonLink>
            <ButtonLink href="/docs">Documentation</ButtonLink>
            <ButtonLink reload href="/app">Console</ButtonLink>
          </div>
          <p className="meta">Looking for something that moved? Start at <Link href="/docs">the docs index</Link>.</p>
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
