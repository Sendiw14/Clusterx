"use client";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { jobAxis, leaseSecondsLeft, type JobScene } from "../adapters/from-job";

/**
 * S3 job trace (console). One record lane of versioned events and one lane per attempt. Only API facts: no renewals,
 * heartbeats or sawtooth. Items are focusable with one roving tab stop; arrow keys move; each has an accessible name.
 * Focus or hover reports the item id so the page can highlight its table row (and the reverse through `highlight`).
 * Nothing animates on load or refresh.
 */
export interface JobTraceProps {
  scene: JobScene;
  width?: number;
  highlight?: string | null;
  onItem?: (id: string | null) => void;
  formatTime: (ms: number) => string;
}

const LANE0 = 34, LANE_GAP = 46, LEFT = 104, RIGHT = 24, MIN_SPAN = 6;
const capName: Record<string, string> = { succeeded: "succeeded", failed: "failed", canceled: "canceled", expired: "lease expired", deadline: "deadline exceeded", open: "active", unknown: "unknown state" };
const dur = (ms: number) => (ms < 1000 ? `${ms} ms` : ms < 120_000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms / 60_000)} min`);

export function JobTrace({ scene, width = 1200, highlight, onItem, formatTime }: JobTraceProps) {
  const ax = useMemo(() => jobAxis(scene, width - LEFT - RIGHT), [scene, width]);
  const X = (t: number) => LEFT + ax.x(t);
  const lanes = scene.spans.map((s) => s.attempt);
  const laneY = (lane: "record" | number) => (lane === "record" ? LANE0 : LANE0 + (lanes.indexOf(lane) + 1) * LANE_GAP);
  const height = laneY(lanes.at(-1) ?? "record") + 30;
  const items = useMemo(() => [
    ...scene.notches.map((n) => ({ id: `v${n.version}`, t: n.t, label: `Event v${n.version}, ${n.known ? n.event.replace(/_/g, " ") : `unknown event ${n.event}`}, at ${formatTime(n.t)}` })),
    ...scene.spans.map((s) => ({ id: `attempt-${s.attempt}`, t: s.from, label: `Attempt ${s.attempt}, ${capName[s.cap]}, ${dur(s.durationMs)}${s.active ? " so far" : ""}` })),
    ...(scene.rejections ?? []).map((r) => ({ id: `rej-${r.id}`, t: r.t, label: `Recorded rejection on attempt ${r.attempt}: ${r.reason}, at ${formatTime(r.t)}` })),
  ].sort((a, b) => a.t - b.t), [scene, formatTime]);
  // One rule: a notch joins the current label while it sits under that label's text (plus a gap); otherwise it starts one.
  const labelGroups = useMemo(() => {
    const w = (t: string) => t.length * 8.6; // Martian Mono advance at 13 px, rounded up
    const text = (a: number, b: number) => (a === b ? `v${a}` : `v${a}\u2013v${b}`);
    const out: { x: number; text: string }[] = [];
    let g: { x: number; first: number; last: number } | null = null;
    for (const n of scene.notches) {
      const x = X(n.t) - 4;
      if (g && x < g.x + w(text(g.first, n.version)) + 6) { g.last = n.version; continue; }
      if (g) out.push({ x: g.x, text: text(g.first, g.last) });
      g = { x, first: n.version, last: n.version };
    }
    if (g) out.push({ x: g.x, text: text(g.first, g.last) });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, ax]);
  const [cur, setCur] = useState(0);
  const refs = useRef<(SVGGElement | null)[]>([]);
  const onKey = (e: KeyboardEvent<SVGGElement>) => {
    const next = e.key === "ArrowRight" || e.key === "ArrowDown" ? cur + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? cur - 1 : e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const n = Math.max(0, Math.min(items.length - 1, next));
    setCur(n);
    refs.current[n]?.focus();
  };
  const idx = (id: string) => items.findIndex((i) => i.id === id);
  const itemProps = (id: string) => {
    const i = idx(id);
    return {
      ref: (el: SVGGElement | null) => { refs.current[i] = el; },
      tabIndex: i === cur ? 0 : -1,
      role: "img" as const,
      "aria-label": items[i]?.label,
      "data-item": id,
      "data-hl": highlight === id ? "" : undefined,
      className: "jt-item",
      onFocus: () => { setCur(i); onItem?.(id); },
      onBlur: () => onItem?.(null),
      onMouseEnter: () => onItem?.(id),
      onMouseLeave: () => onItem?.(null),
      onKeyDown: onKey,
    };
  };
  return (
    <svg className="trace jtrace" viewBox={`0 0 ${width} ${height}`} role="group" aria-label="Job trace: recorded events and attempts, to scale. The tables hold the same facts.">
      {(["record", ...lanes] as ("record" | number)[]).map((l) => (
        <g key={String(l)} aria-hidden="true">
          <line className="lane" x1={0} x2={width} y1={laneY(l)} y2={laneY(l)} />
          <text className="lname" x={0} y={laneY(l) - 8} style={{ fontSize: 14 }}>{l === "record" ? "Record" : `Attempt ${l}`}</text>
        </g>
      ))}
      {ax.breaks.map((b) => (
        <g key={b.at} aria-hidden="true" className="jt-break">
          <rect x={X(b.at) + 2} y={LANE0 - 16} width={24} height={height - LANE0} />
          <text x={X(b.at) + 14} y={height - 4} style={{ fontSize: 13 }} textAnchor="middle">{dur(b.omittedMs)} omitted</text>
        </g>
      ))}
      {scene.backoffs.map((b, i) => <line key={i} aria-hidden="true" className="backoff" x1={X(b.from)} x2={Math.max(X(b.to), X(b.from) + 4)} y1={LANE0 + 12} y2={LANE0 + 12} />)}
      {scene.notches.map((n) => (
        <g key={n.version} {...itemProps(`v${n.version}`)}>
          <line className={n.known ? "notch" : "notch unknown"} x1={X(n.t)} x2={X(n.t)} y1={LANE0 - 8} y2={LANE0 + 8} />
        </g>
      ))}
      {/* Version labels: notches closer than a label's width share one label ("v4–v6"), so text never overlaps. */}
      {labelGroups.map((g) => (
        <text key={g.text} aria-hidden="true" className="ver mono" x={g.x} y={LANE0 - 13} style={{ fontSize: 13 }} textAnchor="start">{g.text}</text>
      ))}
      {scene.spans.map((s) => {
        const y = laneY(s.attempt), x1 = X(s.from), x2 = Math.max(X(s.to), x1 + MIN_SPAN);
        return (
          <g key={s.attempt} {...itemProps(`attempt-${s.attempt}`)}>
            <line className={s.active ? "lease" : s.cap === "unknown" ? "span unknown" : "span"} x1={x1} x2={x2} y1={y} y2={y} />
            {s.cap === "succeeded" && <rect className="cap-ok" x={x2 - 6} y={y - 6} width={12} height={12} />}
            {s.cap === "failed" && <path className="cap-x" d={`M${x2 - 6} ${y - 6}l12 12M${x2 + 6} ${y - 6}l-12 12`} />}
            {s.cap === "canceled" && <path className="cap-o" d={`M${x2 + 6} ${y}a6 6 0 1 1-12 0a6 6 0 1 1 12 0M${x2 - 4} ${y + 4}l8-8`} />}
            {(s.cap === "expired" || s.cap === "deadline") && <line className="cut" x1={x2} y1={y - 12} x2={x2 + 6} y2={y + 12} />}
            {s.cap === "open" && <line className="asof" x1={x2} x2={x2} y1={y - 14} y2={y + 14} />}
            {s.short && <text className="meta" x={x2 + 10} y={y - 6} style={{ fontSize: 13 }}>{dur(s.durationMs)}</text>}
          </g>
        );
      })}
      {/* Recorded rejections: a fence on the attempt's lane (never the record lane), labelled with the recorded reason. */}
      {(scene.rejections ?? []).map((r) => {
        const x = X(r.t), y = laneY(r.attempt);
        return (
          <g key={r.id} {...itemProps(`rej-${r.id}`)} data-rejection={r.reason}>
            <path className="jt-fence" d={`M${x - 3} ${y - 11}v22M${x + 3} ${y - 11}v22`} />
            <text className="jt-fence-code mono" x={Math.min(x + 8, width - 8)} y={y + 20} style={{ fontSize: 13 }} textAnchor={x + 8 + r.reason.length * 8.6 > width ? "end" : "start"}>{r.reason}</text>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Lease countdown for a running job: updates once a second as plain text. At zero it reports that the lease end was
 * reached and calls `onZero` once (the page refetches within its existing refresh limits). Never declares expiry.
 */
export function useLeaseCountdown(job: Parameters<typeof leaseSecondsLeft>[0], requestSentAt: number, onZero?: () => void): number | null {
  const [now, setNow] = useState(() => (typeof performance === "undefined" ? requestSentAt : performance.now()));
  const fired = useRef(false);
  const left = leaseSecondsLeft(job, requestSentAt, now);
  useEffect(() => {
    fired.current = false;
    if (job.status !== "running" || !job.lease_expires_at) return;
    const id = setInterval(() => setNow(performance.now()), 1000);
    return () => clearInterval(id);
  }, [job.status, job.lease_expires_at, job.as_of, requestSentAt]);
  useEffect(() => {
    if (left === 0 && !fired.current) { fired.current = true; onZero?.(); }
  }, [left, onZero]);
  return left;
}
