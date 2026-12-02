import type { Metadata } from "next";
import { withShare } from "@/lib/share";
import { readFileSync } from "node:fs";
import path from "node:path";
import { Notice } from "@clusterx/ui";
import { renderMarkdown } from "@/lib/docs/markdown";
import "@/features/record.css";

export const metadata: Metadata = withShare({ title: "Changelog", description: "What has been merged into CLUSTERX so far. No release has shipped yet." }, "changelog", "/changelog");

/**
 * Record (brief 6.5): dates down one spine, newest first, entries beside them. Real history only, from
 * content/changelog.md; a date is shown only where the source states one ("merged YYYY-MM-DD"), never invented.
 */
function parse(src: string) {
  const i = src.indexOf("## Unreleased");
  const j = src.indexOf("\n## ", i + 3);
  const unreleased = src.slice(i, j === -1 ? undefined : j);
  const rest = j === -1 ? "" : src.slice(j + 1);
  const [intro = "", ...chunks] = unreleased.split(/\n(?=### )/);
  const entries = chunks.map((c) => {
    const nl = c.indexOf("\n");
    const title = c.slice(4, nl === -1 ? undefined : nl).trim();
    return { title, date: /merged (\d{4}-\d{2}-\d{2})/.exec(title)?.[1], body: nl === -1 ? "" : c.slice(nl + 1) };
  });
  return { intro: intro.replace(/^## Unreleased \(pre-1\.0\)\n/, ""), entries, rest };
}

export default function ChangelogPage() {
  const src = readFileSync(path.join(process.cwd(), "content", "changelog.md"), "utf8");
  const { intro, entries, rest } = parse(src);
  return (
    <div className="record frame">
      <header className="record-open">
        <h1 className="record-h1">Changelog</h1>
        <Notice variant="info" lead="No releases yet." role="none">CLUSTERX 1.0 has not shipped. Release notes and migration notes will appear here, version by version, once there is a version.</Notice>
      </header>
      <section aria-labelledby="unreleased" className="record-sec">
        <h2 id="unreleased" className="record-label">Unreleased (pre-1.0)</h2>
        <div className="record-intro docs-article">{renderMarkdown(intro, { sectionLabel: "Unreleased" }).nodes}</div>
        <ol className="spine">
          {entries.map((e) => (
            <li key={e.title} className="spine-entry">
              <p className="spine-date">{e.date ? <time dateTime={e.date}>{e.date}</time> : <span className="spine-nodate">No date in the source</span>}</p>
              <div className="spine-body docs-article">
                <h3>{e.title}</h3>
                {renderMarkdown(e.body, { sectionLabel: e.title }).nodes}
              </div>
            </li>
          ))}
        </ol>
      </section>
      <div className="record-rest docs-article">{renderMarkdown(rest, { sectionLabel: "Changelog" }).nodes}</div>
    </div>
  );
}
