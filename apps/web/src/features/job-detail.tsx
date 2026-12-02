"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CopyButton, MaskedField, Notice, ReasonChip, StatusBadge, Timestamp } from "@clusterx/ui";
import { useDataProvider, useRole } from "@/data/context";
import type { Attempt, Job, JobEvent } from "@/data/provider";
import { fromJob, stateSentence, withRejections, type JobRejection } from "@/features/trace/adapters/from-job";
import { JobTrace, useLeaseCountdown } from "@/features/trace/svg/job-trace";
import { JobActions } from "./job-actions";
import { RecordedRejections } from "./recorded-rejections";
import { Load, reasonLabel } from "./common";
import { useResource, type LiveMatch } from "./use-resource";

/**
 * Job detail, Dossier (brief 6.13): state, handler, copyable ID and operator actions; the state sentence and the S3 job
 * trace across the full width; attempts with log tails and the versioned events beside payload, result and error; then
 * grouped details. Masked, truncated, expired and empty are four different sentences. Nothing animates on load or refresh.
 */
const json = (v: unknown) => JSON.stringify(v, null, 2);
const utc = (ms: number) => `${new Date(ms).toISOString().slice(11, 19)} UTC`;

function MaybeJson({ value, masked, empty, label }: { value: unknown; masked: boolean; empty: string; label: string }) {
  if (masked) return <MaskedField what={label} />;
  if (value === null || value === undefined) return <p className="meta">{empty}</p>;
  return <pre className="jsonblock" tabIndex={0} aria-label={label}>{json(value)}</pre>;
}

function LogTail({ a }: { a: Attempt }) {
  if (a.masked_fields.includes("log_tail")) return <p><MaskedField what="log tail" /></p>;
  if (a.log_expired) return <p className="meta state-line" data-kind="expired">Log removed by the 7-day log retention.</p>;
  if (!a.log_tail) return <p className="meta state-line" data-kind="empty">No log output was recorded.</p>;
  return (
    <>
      <pre className="logtail" tabIndex={0} aria-label={`Log tail, attempt ${a.attempt_number}`}>{a.log_tail}</pre>
      {a.log_truncated ? <p className="meta state-line" data-kind="truncated">Log truncated: only the last 16 KiB were kept.</p> : null}
    </>
  );
}

function AttemptBlock({ a, workerLink, hl, onItem }: { a: Attempt; workerLink?: (id: string) => ReactNode; hl: boolean; onItem: (id: string | null) => void }) {
  const errMasked = a.masked_fields.includes("error_message");
  const item = `attempt-${a.attempt_number}`;
  return (
    <article className="attempt" data-item={item} data-hl={hl || undefined} onMouseEnter={() => onItem(item)} onMouseLeave={() => onItem(null)}>
      <header className="attempt-h">
        <h3>Attempt {a.attempt_number}</h3>
        <span className="data">{a.state.replace(/_/g, " ")}</span>
        {a.error_class ? <span className="data">{a.error_class}</span> : null}
        <span className="meta">lease generation {a.lease_generation}</span>
      </header>
      <dl className="dl-tight">
        <dt>Worker</dt><dd>{workerLink ? workerLink(a.worker_id) : <span className="mono">{a.worker_id}</span>}</dd>
        <dt>Started</dt><dd><Timestamp value={a.started_at} /></dd>
        <dt>Finished</dt><dd>{a.finished_at ? <Timestamp value={a.finished_at} /> : <span className="meta">Not finished</span>}</dd>
        {a.error_code ? <><dt>Error code</dt><dd className="mono">{a.error_code}</dd></> : null}
        <dt>Error</dt><dd>{errMasked ? <MaskedField what="attempt error" /> : a.error_message ? a.error_message : <span className="meta">None</span>}</dd>
      </dl>
      <LogTail a={a} />
    </article>
  );
}

function Timeline({ events, hl, onItem }: { events: JobEvent[]; hl: string | null; onItem: (id: string | null) => void }) {
  return (
    <ol className="timeline" aria-label="Job event timeline, oldest first">
      {events.map((e) => (
        <li key={e.version} data-item={`v${e.version}`} data-hl={hl === `v${e.version}` || undefined} onMouseEnter={() => onItem(`v${e.version}`)} onMouseLeave={() => onItem(null)}
          data-kind={e.to_status === "succeeded" ? "ok" : e.to_status === "failed" ? "bad" : e.event_type === "lease_expired" ? "warn" : undefined}>
          <span className="t"><span className="ver mono">v{e.version}</span> <Timestamp value={e.occurred_at} /></span>
          <p><strong>{e.event_type.replace(/_/g, " ")}</strong>, now {e.to_status.replace("_", " ")} <span className="meta">by {e.actor}</span></p>
          {e.data ? <p className="meta">{Object.entries(e.data).map(([k, v]) => `${k.replace(/_/g, " ")}: ${String(v)}`).join("; ")}</p> : null}
        </li>
      ))}
    </ol>
  );
}

/** The job trace sized to its container, so its text renders at its own size (never scaled down). */
function TraceBox({ job, attempts, events, hasMore, hl, onItem, rejections }: { job: Job; attempts: Attempt[]; events: JobEvent[]; hasMore?: boolean; hl: string | null; onItem: (id: string | null) => void; rejections?: JobRejection[] | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Without ResizeObserver (older browsers) measure once.
    if (typeof ResizeObserver === "undefined") { setW(Math.round(el.clientWidth) || 640); return; }
    const ro = new ResizeObserver(() => setW(Math.round(el.clientWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scene = useMemo(() => { const sc = fromJob(job, attempts, events, { eventsTotal: hasMore ? job.version : undefined }); return rejections ? withRejections(sc, rejections) : sc; }, [job, attempts, events, hasMore, rejections]);
  return (
    <figure className="dos-trace" aria-labelledby="dos-trace-cap">
      <div ref={ref} className="dos-trace-in">{w > 0 ? <JobTrace scene={scene} width={w} highlight={hl} onItem={onItem} formatTime={utc} /> : null}</div>
      <figcaption id="dos-trace-cap" className="caption">Recorded events and attempts, to scale; a long empty stretch is cut and states the time left out. Only what the API returned is drawn. The tables below hold the same facts.{scene.partial ? ` Only the first ${scene.eventsLoaded} of ${job.version} recorded events are loaded; the record continues.` : null}</figcaption>
    </figure>
  );
}

function Sentence({ job, attempts, requestSentAt, onZero }: { job: Job; attempts: Attempt[]; requestSentAt: number; onZero: () => void }) {
  const left = useLeaseCountdown(job, requestSentAt, onZero);
  return <p className="dos-sentence" data-testid="state-sentence">{stateSentence(job, attempts, left, utc(Date.parse(job.as_of)))}</p>;
}

function Details({ j, jobLink, retriedAs }: { j: Job; jobLink?: (j: { id: string }) => ReactNode; retriedAs?: string | null }) {
  const link = (id: string) => (jobLink ? jobLink({ id }) : <span className="mono">{id}</span>);
  const none = (t: string) => <span className="meta">{t}</span>;
  const groups: { h: string; rows: [string, ReactNode][] }[] = [
    { h: "Scheduling", rows: [
      ["Priority", j.priority], ["Namespace", <span key="n" className="mono">{j.namespace}</span>], ["Created", <Timestamp key="c" value={j.created_at} />],
      ["Available at", j.available_at ? <Timestamp key="a" value={j.available_at} /> : none("Not set")], ["Updated", <Timestamp key="u" value={j.updated_at} />],
      ["Finished", j.terminal_at ? <Timestamp key="t" value={j.terminal_at} /> : none("Not finished")],
      ...(j.unschedulable_since ? [["Unschedulable since", <Timestamp key="us" value={j.unschedulable_since} />] as [string, ReactNode]] : []),
      ["Created by", j.created_by ? <span key="cb" className="mono">{j.created_by}</span> : none("Not recorded")],
    ] },
    { h: "Lease", rows: [
      ["Lease expires", j.lease_expires_at ? <><Timestamp value={j.lease_expires_at} /> <span className="meta">(as of <Timestamp value={j.as_of} />)</span></> : none("No lease")],
      ["Generation", <span key="g" className="mono">{j.lease_generation ?? 0}</span>],
      ["Hard deadline", j.hard_deadline_at ? <Timestamp key="d" value={j.hard_deadline_at} /> : none("None")],
      ["Current attempt", j.current_attempt_id ? <span key="ca" className="mono">{j.current_attempt_id}</span> : none("None")],
      ["Cancellation requested", j.cancel_requested_at ? <Timestamp key="cr" value={j.cancel_requested_at} /> : none("No")],
    ] },
    { h: "Limits", rows: [["Attempts", `${j.attempts_used} of ${j.max_attempts}`], ["Timeout", j.timeout_seconds ? `${j.timeout_seconds} s` : none("Handler default")], ["Failure class", j.failure_class ?? none("None")], ["Error code", j.error_code ? <span key="ec" className="mono">{j.error_code}</span> : none("None")]] },
    { h: "Lineage", rows: [
      ["Retried from", j.retried_from_job_id ? link(j.retried_from_job_id) : none("Not a retry")],
      ...(j.status === "failed" ? [["Retried as", (retriedAs ?? j.retried_as_job_id) ? link((retriedAs ?? j.retried_as_job_id) as string) : none("No retry job")] as [string, ReactNode]] : []),
      ["Version", <span key="v" className="mono">{j.version}</span>],
    ] },
  ];
  return (
    <section className="dos-details" aria-labelledby="dos-details-h">
      <h2 id="dos-details-h" className="sect-h">Details</h2>
      <div className="dos-groups">
        {groups.map((g) => (
          <div key={g.h} className="dos-group">
            <h3>{g.h}</h3>
            <dl className="dl-tight">{g.rows.map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </div>
        ))}
      </div>
    </section>
  );
}

export function JobDetailView({ id, workerLink, jobLink, retriedAs }: { id: string; workerLink?: (id: string) => ReactNode; jobLink?: (j: { id: string }) => ReactNode; retriedAs?: string | null }) {
  const provider = useDataProvider();
  // A hint for this job refetches when it names a newer version than the snapshot on screen (AC-16: hints never carry data).
  const jobMatch = useCallback<LiveMatch<Job>>((e, cur) => e.entity === "job" && e.id === id && e.version > cur.version, [id]);
  const anyMatch = useCallback<LiveMatch<unknown>>((e) => e.entity === "job" && e.id === id, [id]);
  // The lease countdown starts from when the request was sent, measured with performance time (brief section 5, S3).
  const sentAt = useRef(0);
  // Recorded with the response, so a reload in flight (or a failed one) never pairs old data with a new send time.
  const job = useResource(() => { const t = performance.now(); return provider.getJob(id).then((r) => { if (r.ok) sentAt.current = t; return r; }); }, `job-${id}-${provider.kind}`, jobMatch);
  const attempts = useResource(() => provider.listAttempts(id), `att-${id}-${provider.kind}`, anyMatch);
  const events = useResource(() => provider.listJobEvents(id), `ev-${id}-${provider.kind}`, anyMatch);
  const reloadAll = () => { job.reload(); attempts.reload(); events.reload(); };
  const [hl, setHl] = useState<string | null>(null);
  const [rej, setRej] = useState<JobRejection[] | null>(null);
  const role = useRole();
  const zeroed = useRef("");
  const onZero = useCallback(() => {
    // At the lease end refetch once per snapshot (within the existing refresh limits); never declare expiry ourselves.
    if (job.state === "ok" && zeroed.current !== job.data.as_of) { zeroed.current = job.data.as_of; job.reload(); }
  }, [job]);

  const errorHeading = job.state === "error" && job.error.code === "job_not_found" ? "No job with that ID" : job.state === "error" && job.error.code === "expired" ? "This job expired by retention" : "The job could not be loaded";
  return (
    <div className="dossier">
      <Load res={job} rows={3} label="Loading job" errorHeading={errorHeading}>
        {(j: Job) => (
          <>
            <header className="dos-head">
              <StatusBadge state={j.status} />
              <span className="mono dos-handler">{j.handler_name}@{j.handler_version}</span>
              <span className="dos-id"><span className="mono">{j.id}</span> <CopyButton text={j.id} label="Copy ID" ariaLabel="Copy ID of this job" /></span>
              {j.unschedulable_reason ? <ReasonChip>{reasonLabel(j.unschedulable_reason)}</ReasonChip> : null}
              {j.cancel_requested_at && j.status !== "canceled" ? <span className="data dos-flag">Cancellation requested</span> : null}
            </header>
            {provider.kind === "live" ? <JobActions job={j} onChanged={reloadAll} /> : null}
            {j.status === "queued" && j.unschedulable_reason ? <div className="dos-notice"><Notice variant="warning" lead={reasonLabel(j.unschedulable_reason)}>This job is queued but no worker can take it right now. This is a reason, not a state.</Notice></div> : null}
            {attempts.state === "ok" ? <Sentence job={j} attempts={attempts.data.items} requestSentAt={sentAt.current} onZero={onZero} /> : null}
            {attempts.state === "ok" && events.state === "ok" ? <TraceBox job={j} attempts={attempts.data.items} events={events.data.items} hasMore={events.data.has_more} hl={hl} onItem={setHl} rejections={rej} /> : null}
            {provider.kind === "live" && role === "operator" && attempts.state === "ok" ? <RecordedRejections jobId={j.id} attempts={attempts.data.items} onChange={setRej} /> : null}
          </>
        )}
      </Load>
      {/* A missing or expired job is one state: its attempts and events would only repeat the same 404 or 410. */}
      {job.state === "error" && (job.error.code === "job_not_found" || job.error.code === "expired") ? null : (
      <div className="dos-cols">
        <div className="dos-main">
          <section aria-labelledby="dos-att-h">
            <h2 id="dos-att-h" className="sect-h">Attempts</h2>
            <Load res={attempts} rows={2} label="Loading attempts" errorHeading="Attempts could not be loaded">
              {(a) => (a.items.length ? <>{a.items.map((x) => <AttemptBlock key={x.id} a={x} workerLink={workerLink} hl={hl === `attempt-${x.attempt_number}`} onItem={setHl} />)}</> : <p className="muted">No attempts yet.</p>)}
            </Load>
          </section>
          <section aria-labelledby="dos-ev-h">
            <h2 id="dos-ev-h" className="sect-h">Event timeline</h2>
            <Load res={events} rows={3} label="Loading events" errorHeading="Events could not be loaded">
              {(e) => (e.items.length ? <Timeline events={e.items} hl={hl} onItem={setHl} /> : <p className="muted">No events recorded.</p>)}
            </Load>
          </section>
        </div>
        {job.state === "ok" ? (
          <aside className="dos-side" aria-label="Payload, result and error">
            <h2 className="sect-h">Payload</h2>
            <MaybeJson value={job.data.payload} masked={job.data.masked_fields.includes("payload")} empty="No payload" label="Payload JSON" />
            <h2 className="sect-h">Result</h2>
            <MaybeJson value={job.data.result} masked={job.data.masked_fields.includes("result")} empty={job.data.status === "succeeded" ? "No result was recorded." : "Not produced yet"} label="Result JSON" />
            <h2 className="sect-h">Error</h2>
            {job.data.masked_fields.includes("error_message") ? <MaskedField what="job error" /> : job.data.error_message ? <p>{job.data.error_message}</p> : <p className="meta">No error</p>}
          </aside>
        ) : null}
      </div>
      )}
      {job.state === "ok" ? <Details j={job.data} jobLink={jobLink} retriedAs={retriedAs} /> : null}
    </div>
  );
}
