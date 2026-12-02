import { CANONICAL } from "@/features/trace/model/canonical";
import { TallStill } from "@/features/trace/figure";
import { GlossaryController } from "./glossary-controller";

/**
 * Concepts, Glossary map (brief 6.4): beside the terms, one trace of the canonical run highlights what the term in
 * reading position (or the focused quick link) names. Highlighting is a cut, never the only way to learn something:
 * each term's text carries the facts, and the static figures follow their terms on every width.
 */
export const TERMS: { id: string; label: string; marks: string; note: string }[] = [
  { id: "job-states", label: "Job states", marks: "notch ver", note: "Each recorded state change is a notch on the PostgreSQL lane." },
  { id: "jobs-and-attempts", label: "Jobs and attempts", marks: "lease meta cap-ok cut", note: "One job, two attempts: worker A's ends at expiry, worker B's in success." },
  { id: "leases-and-heartbeats", label: "Leases and heartbeats", marks: "band lease hb", note: "The band is the lease time left; heartbeats are the separate ticks." },
  { id: "fencing", label: "Fencing", marks: "fence report code", note: "Worker A's late report stops at the fence: job_terminal." },
  { id: "at-least-once-delivery", label: "At-least-once delivery", marks: "unfenced note lease", note: "The handler may run on both workers; only one result is recorded." },
  { id: "due-jobs-and-priority", label: "Due jobs and priority", marks: "", note: "Not drawn in this run." },
  { id: "cancellation", label: "Cancellation", marks: "", note: "Not drawn in this run; the architecture page has a cancellation still." },
  { id: "idempotent-submission", label: "Idempotent submission", marks: "", note: "Not drawn in this run." },
  { id: "manual-retry", label: "Manual retry", marks: "", note: "Not drawn in this run." },
  { id: "why-a-job-failed-failureclass", label: "Why a job failed", marks: "", note: "Not drawn in this run." },
  { id: "events", label: "Events", marks: "notch ver backoff", note: "Versions 1 to 6, in order; the dotted line is the backoff wait." },
];

/** Quick links to every term (the plate, at the top of the page). */
export function GlossaryLinks() {
  return (
    <nav className="gloss-links" aria-label="Terms">
      <ul>{TERMS.map((t) => <li key={t.id}><a href={`#${t.id}`} data-term={t.id}>{t.label}</a></li>)}</ul>
      <GlossaryController />
    </nav>
  );
}

/** The figure beside the terms (wide screens only; see docs-figures.css). */
export function GlossaryFigure() {
  return (
    <aside id="gloss" className="gloss" aria-label="Figure: the canonical run, highlighting the term you are reading">
      <p className="gloss-label">Illustrative, scripted run</p>
      <p className="gloss-term"><span className="gloss-name">Every term</span><span className="gloss-note">The whole scripted run: two workers, one lease expiry, one fenced report.</span></p>
      {TERMS.map((t) => <template key={t.id} data-term={t.id} data-marks={t.marks} data-label={t.label} data-note={t.note} />)}
      <TallStill run={CANONICAL} id="gloss-t" title="The canonical run" desc="Illustrative, scripted. Worker A claims, renews and is cut off; its lease expires; worker B claims attempt 2 and commits; worker A's late report is refused with job_terminal." className="gloss-fig" />
    </aside>
  );
}
