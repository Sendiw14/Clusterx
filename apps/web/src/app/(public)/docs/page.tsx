import type { Metadata } from "next";
import { withShare } from "@/lib/share";
import Link from "next/link";
import { ViewTransition } from "react";
import { Notice } from "@clusterx/ui";
import { allDocMeta } from "@/lib/docs/content";
import { DocsMap } from "@/features/docs-figures/docs-map";
import { DocsSearch } from "@/features/docs-search";

export const metadata: Metadata = withShare({
  title: "Docs",
  description: "CLUSTERX documentation: quickstart, concepts, worker SDK, generated API reference, reliability, deployment and security.",
}, "docs", "/docs");

/** The question each page answers (one sentence each; the list is the real navigation, the map only points to it). */
const QUESTIONS: Record<string, string> = {
  quickstart: "How do I run it on my machine and submit a first job?",
  concepts: "What are states, attempts, leases and fencing, and how do they fit together?",
  api: "Which endpoints exist, what do they take and what do they answer?",
  workers: "How do I write, register and run a handler with the Go SDK?",
  reliability: "What is guaranteed, what is not, and what happens when something fails?",
  deployment: "Where does each part run, and what has actually been deployed?",
  security: "Who can see and do what, and which boundaries protect the system?",
};
const SHELF = new Set(["deployment", "security"]);

export default function DocsIndex() {
  const pages = allDocMeta();
  return (
    <div className="docs-cols docs-index">
      <article className="docs-article docs-hub">
        <h1>Documentation</h1>
        <p className="lede">How to run CLUSTERX, how jobs move through it, what it guarantees and what it does not. Pages say which commands were actually run.</p>
        {/* Below 1024 px the sidebar (and its search) is behind the Docs menu, so the hub puts search first. */}
        <div className="hub-search-field"><DocsSearch /></div>
        <p className="hub-search">Press <kbd>/</kbd> to search every page and every API operation. The index is built with the site; nothing is sent to an external service.</p>
        <DocsMap />

        <h2 id="all-pages" className="doc-h">A job&apos;s life, page by page</h2>
        <ul className="hub-list">
          {pages.filter((p) => !SHELF.has(p.slug)).map((p) => (
            <li key={p.slug}><Link href={`/docs/${p.slug}`}><ViewTransition name={`doc-${p.slug}`} share="morph" default="none"><span>{p.title}</span></ViewTransition></Link><p>{QUESTIONS[p.slug] ?? p.blurb}</p></li>
          ))}
        </ul>

        <h2 id="running-it-safely" className="doc-h">Running it safely</h2>
        <ul className="hub-list hub-shelf">
          {pages.filter((p) => SHELF.has(p.slug)).map((p) => (
            <li key={p.slug}><Link href={`/docs/${p.slug}`}><ViewTransition name={`doc-${p.slug}`} share="morph" default="none"><span>{p.title}</span></ViewTransition></Link><p>{QUESTIONS[p.slug] ?? p.blurb}</p></li>
          ))}
        </ul>

        <h2 id="evidence" className="doc-h">How to read the evidence markers</h2>
        <div className="doc-callout"><Notice variant="success" lead="Verified." role="none">Someone ran it and the result is recorded. The note says who and where.</Notice></div>
        <div className="doc-callout"><Notice variant="warning" lead="Not yet verified." role="none">Specified or written down, but no run has confirmed it. Treat it as intent.</Notice></div>
        <p>Anything without a marker is either a plain statement of design or a limit. The production deployment section is entirely unverified. If you find a claim that no source supports, that is a documentation bug.</p>
      </article>
    </div>
  );
}
