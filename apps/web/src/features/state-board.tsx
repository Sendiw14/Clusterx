"use client";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { MetricsOverview } from "@/data/provider";
import { TRANSITIONS, type State } from "./architecture/lifecycle";
import { WIDE } from "./architecture/lifecycle-figure";

/**
 * Overview, State board (brief 6.10): the state machine is the dashboard. Each node carries its count from
 * `jobs_by_status` in tabular figures; succeeded, failed and canceled say their window. Arrows are the allowed
 * transitions, all one weight (the API gives no flow volumes); colour follows each state's role, never a threshold.
 * Zero counts stay visible. On phones the nodes are an ordered list in lifecycle order.
 */
const ORDER: State[] = ["scheduled", "queued", "running", "retry_wait", "succeeded", "failed", "canceled"];
const LABEL: Record<State, string> = { scheduled: "Scheduled", queued: "Queued", running: "Running", retry_wait: "Retry wait", succeeded: "Succeeded", failed: "Failed", canceled: "Canceled" };
const W = WIDE.w, H = WIDE.h + 16, BW = 150, BH = 72;
// Node boxes on the lifecycle layout, widened for a large count. Passed as CSS variables so only the wide layout uses them.
const box = (s: State) => ({ x: WIDE.p[s].x - 11, y: WIDE.p[s].y - 16, w: BW, h: BH });
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

function edge(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) {
  const ca = { x: a.x + a.w / 2, y: a.y + a.h / 2 }, cb = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  const clip = (c: typeof ca, t: typeof cb, r: typeof a) => { const dx = t.x - c.x, dy = t.y - c.y; const k = Math.min(Math.abs(r.w / 2 / (dx || 1e-9)), Math.abs(r.h / 2 / (dy || 1e-9))); return { x: c.x + dx * k, y: c.y + dy * k }; };
  return [clip(ca, cb, a), clip(cb, ca, b)] as const;
}

export function StateBoard({ o, jobsHref }: { o: MetricsOverview; jobsHref?: (s: State) => string }) {
  const days = o.terminal_counts_window.days;
  const node = (s: State): ReactNode => {
    const terminal = s === "succeeded" || s === "failed" || s === "canceled";
    const body = (
      <>
        <span className="sb-name">{LABEL[s]}</span>
        <span className="sb-count" data-testid={`count-${s}`}>{o.jobs_by_status[s]}</span>
        {terminal ? <span className="sb-note">in the last {days} days</span> : null}
      </>
    );
    return jobsHref ? <Link className="sb-node" data-s={s} href={jobsHref(s)}>{body}</Link> : <span className="sb-node" data-s={s}>{body}</span>;
  };
  return (
    <figure className="sboard" aria-label="Jobs by state, laid out as the state machine">
      <div className="sb-board" style={{ "--ratio": `${W} / ${H}` } as CSSProperties}>
      <svg className="sb-edges" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs><marker id="sb-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" /></marker></defs>
        {TRANSITIONS.filter((t) => t.from).map((t, i) => { const [a, b] = edge(box(t.from as State), box(t.to)); return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} markerEnd="url(#sb-ah)" />; })}
      </svg>
      <ol className="sb-nodes">
        {ORDER.map((s) => { const b = box(s); return <li key={s} style={{ "--x": pct(b.x, W), "--y": pct(b.y, H), "--w": pct(b.w, W), "--h": pct(b.h, H) } as CSSProperties}>{node(s)}</li>; })}
      </ol>
      </div>
      <figcaption className="caption">Counts from the snapshot; arrows are the transitions the engine allows, not flow volumes. Succeeded, failed and canceled cover the last {days} days.{jobsHref ? " Each state opens the jobs created in the last 31 days, the longest window the list allows, so an older job counted here may not be listed." : null}</figcaption>
    </figure>
  );
}
