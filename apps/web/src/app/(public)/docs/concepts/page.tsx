import { MarkdownDoc, docMetadata } from "@/features/docs";
import { LifecycleFigure } from "@/features/architecture/lifecycle-figure";
import { TwoSignals } from "@/features/docs-figures/two-signals";
import { LateReport } from "@/features/trace/late/late-report";
import { GlossaryFigure, GlossaryLinks } from "@/features/docs-figures/glossary";

export const metadata = docMetadata("concepts");

export default function Page() {
  return <MarkdownDoc
      slug="concepts"
      plate={<GlossaryLinks />}
      aside={<GlossaryFigure />}
      figures={{
        "job-states": { at: "end", node: <LifecycleFigure tall /> },
        "leases-and-heartbeats": { at: "end", node: <TwoSignals /> },
        fencing: { at: "end", node: <section className="doc-late" aria-label="Where a late report can arrive, and the engine's answer"><LateReport still /></section> },
      }}
    />;
}
