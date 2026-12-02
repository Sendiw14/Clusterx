import type { Attempt, Job, JobEvent } from "@/data/provider";
import type { AuditEvent } from "@/data/console-provider";

/**
 * S3 adapter (brief section 5): API job, attempts and events to marks. Draws only what the API returned: no renewals,
 * heartbeats, sawtooth or guessed events. The axis is to scale; a long empty stretch may be cut with a visible break
 * that states the omitted duration. Very short spans get a minimum width and their exact duration in text.
 */
export type AttemptState = Attempt["state"];
export type EndCap = "succeeded" | "failed" | "canceled" | "expired" | "deadline" | "open" | "unknown";

/** Exhaustive over the API enum (a new value fails to compile); unknown values at run time get a neutral mark. */
export function endCap(state: AttemptState | string): EndCap {
  const s = state as AttemptState;
  switch (s) {
    case "active": return "open";
    case "succeeded": return "succeeded";
    case "failed": return "failed";
    case "canceled": return "canceled";
    case "lease_expired": return "expired";
    case "deadline_exceeded": return "deadline";
    default: { const never: never = s; void never; return "unknown"; }
  }
}

export interface JobNotch { t: number; version: number; event: string; known: boolean }
export interface JobSpan { attempt: number; from: number; to: number; cap: EndCap; state: string; active: boolean; durationMs: number; short: boolean }
export interface JobRejection { id: string; attempt: number; t: number; reason: string }
export interface JobBackoff { from: number; to: number; ms: number }
export interface JobScene {
  start: number;
  end: number;
  asOf: number;
  notches: JobNotch[];
  spans: JobSpan[];
  backoffs: JobBackoff[];
  /** P1 recorded rejections (operators only): refused calls from the audit record, drawn on their attempt's lane. */
  rejections?: JobRejection[];
  /** Fewer events loaded than exist (the record is not complete). */
  partial: boolean;
  eventsLoaded: number;
}

const KNOWN_EVENTS = new Set(["admitted", "promoted", "claimed", "succeeded", "failed_retryable", "failed_permanent", "attempts_exhausted", "lease_expired", "deadline_exceeded", "cancel_requested", "canceled", "retry_created"]);
const ms = (s: string | null | undefined) => (s ? Date.parse(s) : NaN);

export function fromJob(job: Job, attempts: Attempt[], events: JobEvent[], opts: { eventsTotal?: number; minSpanMs?: number } = {}): JobScene {
  const asOf = ms(job.as_of);
  const notches = events
    .map((e) => ({ t: ms(e.occurred_at), version: e.version, event: e.event_type, known: KNOWN_EVENTS.has(e.event_type) }))
    .filter((n) => !Number.isNaN(n.t))
    .sort((a, b) => a.version - b.version);
  const backoffs: JobBackoff[] = [];
  for (const e of events) {
    const b = (e.data as { backoff_ms?: unknown } | null)?.backoff_ms;
    if (typeof b === "number" && b > 0) backoffs.push({ from: ms(e.occurred_at), to: ms(e.occurred_at) + b, ms: b });
  }
  const spans: JobSpan[] = attempts
    .filter((a) => !Number.isNaN(ms(a.started_at)))
    .slice(-5) // at most five attempt lanes (max attempts is 5)
    .map((a) => {
      const active = a.state === "active";
      const from = ms(a.started_at);
      const to = active ? asOf : (Number.isNaN(ms(a.finished_at)) ? asOf : ms(a.finished_at));
      const durationMs = Math.max(0, to - from);
      return { attempt: a.attempt_number, from, to, cap: endCap(a.state), state: a.state, active, durationMs, short: durationMs < (opts.minSpanMs ?? 1000) };
    });
  const times = [...notches.map((n) => n.t), ...spans.flatMap((s) => [s.from, s.to]), ...backoffs.flatMap((b) => [b.from, b.to]), asOf].filter((t) => !Number.isNaN(t));
  return {
    start: Math.min(...times),
    end: Math.max(...times),
    asOf,
    notches,
    spans,
    backoffs,
    partial: opts.eventsTotal !== undefined && opts.eventsTotal > events.length,
    eventsLoaded: events.length,
  };
}

/**
 * Recorded rejections (brief S3, P1): only audit records whose outcome is `rejected` and whose details name a reason and
 * an attempt of this job. Anything else (masked details, other attempts, other outcomes) is left to Activity.
 */
export function rejectionsFrom(audit: AuditEvent[], attempts: Attempt[]): JobRejection[] {
  const byId = new Map(attempts.map((a) => [a.id, a.attempt_number]));
  const out: JobRejection[] = [];
  for (const e of audit) {
    const d = (e.details ?? null) as { reason?: unknown; attempt_id?: unknown } | null;
    if (e.outcome !== "rejected" || e.masked_fields.includes("details") || !d) continue;
    if (typeof d.reason !== "string" || typeof d.attempt_id !== "string" || !byId.has(d.attempt_id)) continue;
    const t = ms(e.occurred_at);
    if (!Number.isNaN(t)) out.push({ id: e.id, attempt: byId.get(d.attempt_id)!, t, reason: d.reason });
  }
  return [...new Map(out.map((r) => [r.id, r])).values()].sort((a, b) => a.t - b.t);
}

/** The scene with rejections on lanes it draws; the time range grows to include them. */
export function withRejections(scene: JobScene, rej: JobRejection[]): JobScene {
  const drawn = new Set(scene.spans.map((s) => s.attempt));
  const r = rej.filter((x) => drawn.has(x.attempt));
  if (!r.length) return { ...scene, rejections: [] };
  return { ...scene, rejections: r, start: Math.min(scene.start, ...r.map((x) => x.t)), end: Math.max(scene.end, ...r.map((x) => x.t)) };
}

/** Axis with cut gaps: an empty stretch longer than `cutAfterMs` (and over 30% of the run) collapses to `breakPx`. */
export interface JobAxis { x: (t: number) => number; length: number; breaks: { at: number; omittedMs: number }[] }
export function jobAxis(scene: JobScene, widthPx: number, opts: { breakPx?: number; cutAfterMs?: number; minSpanPx?: number } = {}): JobAxis {
  const breakPx = opts.breakPx ?? 28;
  const marks = [...new Set([scene.start, scene.end, ...(scene.rejections ?? []).map((r) => r.t), ...scene.notches.map((n) => n.t), ...scene.spans.flatMap((s) => [s.from, s.to]), ...scene.backoffs.flatMap((b) => [b.from, b.to])])].sort((a, b) => a - b);
  const total = Math.max(1, scene.end - scene.start);
  const cutAfter = Math.max(opts.cutAfterMs ?? 10 * 60_000, total * 0.3);
  // Busy intervals are covered by a span or a backoff; only gaps outside them may be cut.
  const busy = (a: number, b: number) => scene.spans.some((s) => s.from < b && s.to > a) || scene.backoffs.some((k) => k.from < b && k.to > a);
  const gaps: { from: number; to: number }[] = [];
  for (let i = 0; i < marks.length - 1; i++) {
    const a = marks[i]!, b = marks[i + 1]!;
    if (b - a > cutAfter && !busy(a, b)) gaps.push({ from: a, to: b });
  }
  const kept = total - gaps.reduce((s, g) => s + (g.to - g.from), 0);
  const pxPerMs = Math.max(0, widthPx - gaps.length * breakPx) / Math.max(1, kept);
  const x = (t: number) => {
    let px = 0, cur = scene.start;
    for (const g of gaps) {
      if (t <= g.from) break;
      px += (g.from - cur) * pxPerMs;
      if (t < g.to) return px + ((t - g.from) / (g.to - g.from)) * breakPx;
      px += breakPx;
      cur = g.to;
    }
    return px + (t - cur) * pxPerMs;
  };
  return { x, length: widthPx, breaks: gaps.map((g) => ({ at: g.from, omittedMs: g.to - g.from })) };
}

/**
 * Lease countdown (brief section 5, S3): time left = lease_expires_at - as_of - time since the request was sent, measured
 * with performance.now(). The browser's wall clock is never compared with a database time, so a skewed clock changes
 * nothing; erring early, it may show less time than is left. Returns null when there is no running lease.
 */
export function leaseSecondsLeft(job: Pick<Job, "status" | "lease_expires_at" | "as_of">, requestSentAt: number, now: number): number | null {
  if (job.status !== "running" || !job.lease_expires_at) return null;
  const left = (ms(job.lease_expires_at) - ms(job.as_of)) / 1000 - (now - requestSentAt) / 1000;
  return Number.isNaN(left) ? null : Math.max(0, left);
}

/** "Succeeded on attempt 2. Attempt 1 ended when its lease expired." Built only from API fields. */
export function stateSentence(job: Job, attempts: Attempt[], leaseLeft?: number | null, asOfLabel?: string): string {
  const last = attempts.at(-1);
  const ended: Record<string, string> = { lease_expired: "ended when its lease expired", deadline_exceeded: "ended at its deadline", failed: "failed", canceled: "was canceled", succeeded: "succeeded" };
  const earlier = attempts.slice(0, -1).map((a) => `Attempt ${a.attempt_number} ${ended[a.state] ?? `ended as ${a.state}`}.`).join(" ");
  const tail = earlier ? ` ${earlier}` : "";
  const status = job.status as Job["status"];
  switch (status) {
    case "succeeded": return `Succeeded on attempt ${last?.attempt_number ?? "?"}.${tail}`;
    case "running": {
      const lease = leaseLeft === undefined || leaseLeft === null ? "" : leaseLeft > 0
        ? ` The lease ends in about ${Math.ceil(leaseLeft)} s${asOfLabel ? ` (as of ${asOfLabel})` : ""}.`
        : ` The lease end has been reached; waiting for the server${asOfLabel ? ` (as of ${asOfLabel})` : ""}.`;
      return `Running attempt ${last?.attempt_number ?? "?"} of ${job.max_attempts}.${lease}`;
    }
    case "failed": return `Failed after ${job.attempts_used} of ${job.max_attempts} attempts.${tail}`;
    case "retry_wait": return `Waiting to retry after attempt ${last?.attempt_number ?? "?"}; ${job.attempts_used} of ${job.max_attempts} attempts used.`;
    case "queued": return `Queued; ${job.attempts_used} of ${job.max_attempts} attempts used.`;
    case "scheduled": return "Scheduled; not due yet.";
    case "canceled": return `Canceled.${tail}`;
    default: { const never: never = status; void never; return `State: ${String(job.status)}.`; }
  }
}
