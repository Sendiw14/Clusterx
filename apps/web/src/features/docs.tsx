import { ViewTransition, type ReactNode } from "react";
import Link from "next/link";
import { allDocMeta, loadDoc, type DocSlug } from "@/lib/docs/content";
import { renderMarkdown, type DocFigures, type Heading } from "@/lib/docs/markdown";
import { OnThisPage } from "@/features/on-this-page";
import { withShare } from "@/lib/share";

/** Shared docs page frame: one h1, a lede, the article, and the on-this-page rail. Content never depends on script. */
export function DocFrame({ title, lead, headings, children, href, plate, aside }: { title: string; lead: string; headings: Heading[]; children: ReactNode; href: string; plate?: ReactNode; /** Sits under the lane navigator in the side column (concepts: the glossary figure). */ aside?: ReactNode }) {
  return (
    <div className="docs-cols" data-aside={aside ? "" : undefined}>
      <article className="docs-article" data-doc={href}>
        {/* P1 carry: the hub entry becomes this title (same name, one commit). */}
        <ViewTransition name={`doc-${href.split("/").pop()}`} share="morph" default="none"><h1>{title}</h1></ViewTransition>
        <p className="lede">{lead}</p>
        {plate}
        <OnThisPage headings={headings} variant="inline" />
        {children}
        <PrevNext href={href} />
      </article>
      {aside ? <div className="docs-side-col"><OnThisPage headings={headings} variant="rail" />{aside}</div> : <OnThisPage headings={headings} variant="rail" />}
    </div>
  );
}

/** A docs page authored in content/docs/<slug>.md. */
export function MarkdownDoc({ slug, figures, plate, rail, aside }: { slug: DocSlug; figures?: DocFigures; plate?: ReactNode; rail?: boolean; aside?: ReactNode }) {
  const d = loadDoc(slug);
  const r = renderMarkdown(d.body, { sectionLabel: d.title, figures, rail });
  return <DocFrame title={d.title} lead={d.lead} headings={r.headings} href={`/docs/${slug}`} plate={plate} aside={aside}>{r.nodes}</DocFrame>;
}

export function docMetadata(slug: DocSlug) {
  const d = loadDoc(slug);
  return withShare({ title: `${d.title}: Docs`, description: d.description }, `docs-${slug}`, `/docs/${slug}`);
}

export function PrevNext({ href }: { href: string }) {
  const all = allDocMeta();
  const i = all.findIndex((d) => `/docs/${d.slug}` === href);
  const prev = all[i - 1];
  const next = all[i + 1];
  return (
    <nav className="prevnext" aria-label="Previous and next page">
      {prev ? <Link href={`/docs/${prev.slug}`} rel="prev"><span>Previous</span>{prev.title}</Link> : <span />}
      {next ? <Link href={`/docs/${next.slug}`} rel="next" className="next"><span>Next</span>{next.title}</Link> : <span />}
    </nav>
  );
}
