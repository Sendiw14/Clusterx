import type { Metadata } from "next";
import { withShare } from "@/lib/share";
import Link from "next/link";
import { Icon, Notice } from "@clusterx/ui";
import { CrossSection } from "@/features/architecture/cross-section";
import { LifecycleFigure } from "@/features/architecture/lifecycle-figure";
import { CONNECTIONS, FAILURE_DOMAINS, LIMITS, PATH, SOURCES, TIMING, TRADEOFFS } from "@/features/architecture/content";
import { TraceFigure } from "@/features/trace/figure";
import { CANONICAL } from "@/features/trace/model/canonical";
import { CANCEL_RUN } from "@/features/trace/model/failures";
import "@/features/trace/trace.css";
import "@/features/architecture/architecture.css";

export const metadata: Metadata = withShare({
  title: "Architecture",
  description: "Topology, trust boundaries, the job and lease path, trade-offs, failure domains and the stated limits of CLUSTERX.",
}, "architecture", "/architecture");

const GITHUB_BLOB = "https://github.com/Sendiw14/Clusterx/blob/main/";

/** The four path stills: one lane order and one set of conventions, stacked for comparison. */
const STILLS = [
  { id: "claim", title: "Claim", step: 2, run: CANONICAL, text: "One transaction creates attempt 1 and lease generation 1; the lease band starts full." },
  { id: "renewal", title: "Renewal", step: 3, run: CANONICAL, text: "The band falls with time and a renewal lifts it back to full. Heartbeats are separate ticks and never touch it." },
  { id: "recovery", title: "Recovery", step: 6, run: CANONICAL, text: "The lease runs out, the attempt is recorded as lease_expired, and after backoff worker B claims attempt 2 under lease generation 2." },
  { id: "cancellation", title: "Cancellation", run: CANCEL_RUN, text: "A cancel request caps the lease at the cancel grace (15 s by default). The next renewal tells the worker; it stops, and the job ends canceled." },
];

export default function ArchitecturePage() {
  return (
    <div className="arch-page frame">
      <header className="arch-open">
        <h1 className="arch-h1">One coordinator, one database, workers that pull.</h1>
        <p className="lede">Where each part sits, which credential crosses each boundary, what is built and how far each part has been tested. Every statement traces to a source listed at the end.</p>
      </header>

      <section aria-labelledby="topo-h" className="arch-sec">
        <h2 id="topo-h" className="h2">Topology</h2>
        <CrossSection />
        <div className="tbl-wrap" role="region" tabIndex={0} aria-label="Connections table">
          <table className="tbl">
            <caption>Every connection, what protects it, and its build status</caption>
            <thead><tr><th scope="col">From</th><th scope="col">To</th><th scope="col">Protocol</th><th scope="col">Credential</th><th scope="col">Status</th><th scope="col">Source</th></tr></thead>
            <tbody>
              {CONNECTIONS.map((c) => (
                <tr key={c.from + c.to}>
                  <td data-label="From" data-primary>{c.from}</td><td data-label="To">{c.to}</td><td data-label="Protocol">{c.proto}</td><td data-label="Credential">{c.cred}</td><td data-label="Status">{c.status}</td><td data-label="Source">{c.src}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="lc-h" className="arch-sec">
        <h2 id="lc-h" className="h2">The job lifecycle</h2>
        <p className="arch-lead">Seven states. A job is acknowledged only once it exists in one of the first two. Choose a state to see where it can go next.</p>
        <LifecycleFigure />
      </section>

      <section aria-labelledby="path-h" className="arch-sec">
        <h2 id="path-h" className="h2">The job and lease path</h2>
        <ol className="arch-path">
          {PATH.map((p) => <li key={p.h}><p><strong>{p.h}</strong> {p.t}</p></li>)}
        </ol>
        <div className="arch-stills">
          {STILLS.map((s) => (
            <div key={s.id} className="arch-still">
              <h3 className="h3">{s.title}</h3>
              <p>{s.text}</p>
              <TraceFigure run={s.run} step={s.step} id={`arch-${s.id}`} title={`${s.title}, scripted`} desc={`Illustrative, scripted. ${s.text}`} caption="" />
            </div>
          ))}
          <p className="caption">Illustrative, scripted. Time compressed; gaps not to scale. Lanes, top to bottom or left to right: PostgreSQL, the coordinator, worker A, worker B.</p>
        </div>
        <h3 className="h3 arch-sub">Timing defaults</h3>
        <p className="arch-lead">These are the defaults compiled into the control plane. The coordinator refuses to start with a value outside its bounds. They are starting values and have not been tuned against a workload.</p>
        <div className="tbl-wrap" role="region" tabIndex={0} aria-label="Timing defaults table">
          <table className="tbl">
            <caption>Default timing and bounds</caption>
            <thead><tr><th scope="col">Setting</th><th scope="col">Default</th><th scope="col">Allowed</th></tr></thead>
            <tbody>{TIMING.map((t) => <tr key={t.k}><td data-label="Setting" data-primary>{t.k}</td><td data-label="Default">{t.v}</td><td data-label="Allowed">{t.b}</td></tr>)}</tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="trade-h" className="arch-sec">
        <h2 id="trade-h" className="h2">Trade-offs</h2>
        <p className="arch-lead">Each choice buys something and costs something. The costs are part of the design.</p>
        <ol className="pairs">
          {TRADEOFFS.map((t) => (
            <li key={t.gain}>
              <p className="pair-gain"><span className="pair-k">Buys</span> {t.gain}</p>
              <p className="pair-cost"><span className="pair-k">Costs</span> {t.cost}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="fail-h" className="arch-sec">
        <h2 id="fail-h" className="h2">Failure domains</h2>
        <div className="tbl-wrap" role="region" tabIndex={0} aria-label="Failure domains table">
          <table className="tbl">
            <caption>What fails, what happens, and how far that is verified</caption>
            <thead><tr><th scope="col">Failure</th><th scope="col">What happens</th><th scope="col">Evidence</th></tr></thead>
            <tbody>{FAILURE_DOMAINS.map((f) => <tr key={f.f}><td data-label="Failure" data-primary>{f.f}</td><td data-label="What happens">{f.w}</td><td data-label="Evidence">{f.s}</td></tr>)}</tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="lim-h" className="arch-sec arch-limits">
        <h2 id="lim-h" className="h2">Limitations, stated plainly</h2>
        <ul className="lim-list">{LIMITS.map((l) => <li key={l}>{l}</li>)}</ul>
        <Notice variant="info" lead="Not in 1.0." role="none">Versioned workflow definitions are planned for a later release and are not part of this architecture. See <Link href="/docs/reliability">Reliability</Link> for what is and is not guaranteed.</Notice>
      </section>

      <section aria-labelledby="src-h" className="arch-sec">
        <h2 id="src-h" className="h2">Sources</h2>
        <p className="arch-lead">In the repository on GitHub (external links).</p>
        <ul className="src-list">
          {SOURCES.map((s) => (
            <li key={s}><a href={GITHUB_BLOB + s} rel="noopener noreferrer"><code>{s}</code> <Icon name="i-ext" /><span className="sr-only"> (external)</span></a></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
