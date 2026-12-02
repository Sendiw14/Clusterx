"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon, StatusBadge, Timestamp } from "@clusterx/ui";
import { useDataProvider } from "@/data/context";
import type { Attempt, Job, JobEvent, Result } from "@/data/provider";
import { fromJob } from "@/features/trace/adapters/from-job";
import { JobTrace } from "@/features/trace/svg/job-trace";
import { Load } from "../common";
import { useResource } from "../use-resource";
import { replaySteps, type Lane } from "./replay-steps";

const JOB_ID = "demo-job-0002";

/**
 * Recovery replay as a flight deck (S4): four readouts that change in place, the caption, the transport and the timeline
 * on one screen at 1440 x 900. The visitor steps; nothing plays by itself (no timers, no animation, no network). DOM order
 * is the reading order at every width, so nothing is visually reordered and nothing is pinned.
 */
export function RecoveryReplay() {
  const provider = useDataProvider();
  const ev = useResource(async (): Promise<Result<{ events: JobEvent[]; job: Job; attempts: Attempt[] }>> => {
    const [e, j, a] = await Promise.all([provider.listJobEvents(JOB_ID), provider.getJob(JOB_ID), provider.listAttempts(JOB_ID)]);
    if (!e.ok) return e;
    if (!j.ok) return j;
    if (!a.ok) return a;
    return { ok: true, data: { events: e.data.items, job: j.data, attempts: a.data.items } };
  }, `replay-${provider.kind}`);
  const [n, setN] = useState(0);
  return (
    <section className="deck" aria-labelledby="deck-h">
      <div className="deck-head">
        <h2 id="deck-h">Recovery replay</h2>
        <p className="meta">Illustrative: replays the fixture events of <span className="mono">{JOB_ID}</span>. Worker A claims the job and goes silent; step through what the engine does about it.</p>
      </div>
      <Load res={ev} rows={3} label="Loading replay" errorHeading="The replay could not be loaded">
        {({ events, job, attempts }) => {
          const all = replaySteps(events);
          const max = job.max_attempts;
          const cur = n > 0 ? all[n - 1] : undefined;
          const worker = (l: Lane) => (
            <div className="deck-ro" data-lease={cur?.lease === l || undefined}>
              <dt>Worker {l.toUpperCase()}</dt>
              <dd>{cur?.[l] ?? "idle"}{cur?.lease === l ? <span className="deck-lease">holds the lease</span> : null}</dd>
            </div>
          );
          return (
            <div className="deck-body">
              <div className="deck-main">
                <dl className="deck-state" aria-label="State at this step">
                  <div className="deck-ro"><dt>Job</dt><dd>{cur ? <StatusBadge state={cur.status} /> : <span className="meta">Not started</span>}</dd></div>
                  {worker("a")}
                  {worker("b")}
                  <div className="deck-ro"><dt>Budget</dt><dd><span><span className="deck-num">{cur?.used ?? 0}</span> of {max} attempts used</span></dd></div>
                </dl>
                <div className="deck-cap" role="status" aria-live="polite" data-kind={cur?.kind}>
                  {cur ? <><b>Step {n} of {all.length}: {cur.title}</b><span>{cur.text}</span></> : <span>Press Step to begin.</span>}
                </div>
                <div className="deck-transport" role="group" aria-label="Replay controls">
                  <button type="button" className="btn btn-sm btn-primary" disabled={n >= all.length} onClick={() => setN((x) => Math.min(x + 1, all.length))}><Icon name="i-step" />Step</button>
                  <button type="button" className="btn btn-sm" disabled={n >= all.length} onClick={() => setN(all.length)}>Show all</button>
                  <button type="button" className="btn btn-sm" disabled={n === 0} onClick={() => setN(0)}><Icon name="i-reset" />Reset</button>
                  <span className="meta deck-count">Step {n} of {all.length}</span>
                </div>
                {/* P1 scrubber: a native range over the same step value; the buttons above remain the P0 path. */}
                <label className="deck-scrub">
                  <span className="meta">Position</span>
                  <input type="range" min={0} max={all.length} step={1} value={n} onChange={(e) => setN(Number(e.target.value))}
                    aria-valuetext={n === 0 ? `Step 0 of ${all.length}: not started` : `Step ${n} of ${all.length}: ${cur!.title}`} />
                </label>
              </div>
              <ol className="timeline deck-timeline" aria-label="Replay timeline">
                {all.slice(0, n).map((s, i) => (
                  <li key={i} data-kind={s.kind} data-scripted={s.scripted || undefined} aria-current={i === n - 1 ? "step" : undefined}>
                    <span className="t">{s.time ? <Timestamp value={s.time} /> : "scripted"}</span>
                    <p><strong>{s.title}.</strong> <span className="meta">{s.scripted ? "Scripted, not a fixture record." : "Fixture event."}</span></p>
                  </li>
                ))}
                {n === 0 ? <li className="deck-empty"><p className="meta">The timeline fills as you step.</p></li> : null}
              </ol>
              <ReplayTrace job={job} attempts={attempts} events={events} version={cur?.version} scripted={!!cur?.scripted} />
            </div>
          );
        }}
      </Load>
    </section>
  );
}

/**
 * P1 trace for the replay, under the S3 rules: drawn from the same fixture job, attempts and events, at the container's
 * width; the current step's recorded event is highlighted. The scripted step is not in the record, so nothing is drawn
 * for it on the trace. No lease band: the API records no renewals.
 */
function ReplayTrace({ job, attempts, events, version, scripted }: { job: Job; attempts: Attempt[]; events: JobEvent[]; version?: number; scripted: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof ResizeObserver === "undefined") { setW(Math.round(el.clientWidth) || 640); return; }
    const ro = new ResizeObserver(() => setW(Math.round(el.clientWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scene = useMemo(() => fromJob(job, attempts, events), [job, attempts, events]);
  const utc = (t: number) => `${new Date(t).toISOString().slice(11, 19)} UTC`;
  return (
    <figure className="deck-trace" aria-labelledby="deck-trace-cap">
      <div ref={ref}>{w > 0 ? <JobTrace scene={scene} width={w} highlight={version !== undefined ? `v${version}` : null} formatTime={utc} /> : null}</div>
      <figcaption id="deck-trace-cap" className="caption">The same fixture record as a job trace, to scale; the current step&apos;s event is marked.{scripted ? " The scripted late report is not in the record, so it is not drawn here." : ""}</figcaption>
    </figure>
  );
}
