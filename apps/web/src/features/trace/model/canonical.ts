import { judgeSuccessReport, type Answer, type JobState, type ReportContext } from "./judge";

/**
 * The canonical scripted run (redesign brief section 5). Illustrative, scripted: never telemetry.
 * Times are seconds from admission. Lease 30 s, heartbeat 10 s, renew within half the lease (server tells workers LeaseTTL/2).
 */
export const LEASE_S = 30;
export const HEARTBEAT_S = 10;

export type LaneId = "db" | "coord" | "a" | "b";
export const LANES: readonly { id: LaneId; name: string }[] = [
  { id: "db", name: "PostgreSQL" },
  { id: "coord", name: "Coordinator" },
  { id: "a", name: "Worker A" },
  { id: "b", name: "Worker B" },
];

/** A committed job event: one notch on the PostgreSQL lane. */
export interface Notch { t: number; v: number; event: string; state: JobState }
/** One attempt's lease: granted at claim, extended at each renewal, ending in a cap. */
export interface Lease {
  lane: "a" | "b";
  attempt: number;
  generation: number;
  claimedAt: number;
  renewals: number[];
  /** When the lease stops being current: the expiry time, or the commit of a result. */
  endsAt: number;
  end: "expired" | "succeeded" | "open" | "canceled" | "failed";
  /** A cancel request caps the lease at `by` (request time plus the cancel grace), from time `at` (state machine E9). */
  cap?: { at: number; by: number };
}
/** A call that reaches the coordinator. */
export interface Call { t: number; lane: "a" | "b"; kind: "claim" | "renew" | "report" }
export interface Heartbeat { t: number; lane: "a" | "b" }
/** Work that may still be running without a current lease (scripted scenes only). */
export interface Unfenced { lane: "a" | "b"; from: number; to: number }
export interface Rejection { t: number; lane: "a" | "b"; attempt: number; code: string }

export interface Run {
  end: number;
  notches: Notch[];
  leases: Lease[];
  calls: Call[];
  heartbeats: Heartbeat[];
  unfenced: Unfenced[];
  rejections: Rejection[];
  /** Backoff between the end of one attempt and the next promotion. */
  backoff: { from: number; to: number }[];
  /** Worker A is cut off at this time: its link to the coordinator ends. */
  cutAt: number;
  /** A lane that is down for a while (a coordinator restart, a database outage): drawn as a gap in its line. */
  outages?: { lane: LaneId; from: number; to: number; label: string }[];
}

export const CANONICAL: Run = {
  end: 56,
  cutAt: 14,
  notches: [
    { t: 0.0, v: 1, event: "admitted", state: "queued" },
    { t: 0.4, v: 2, event: "claimed", state: "running" },
    { t: 42.4, v: 3, event: "lease_expired", state: "retry_wait" },
    { t: 44.6, v: 4, event: "promoted", state: "queued" },
    { t: 44.9, v: 5, event: "claimed", state: "running" },
    { t: 46.1, v: 6, event: "succeeded", state: "succeeded" },
  ],
  leases: [
    { lane: "a", attempt: 1, generation: 1, claimedAt: 0.4, renewals: [12], endsAt: 42, end: "expired" },
    { lane: "b", attempt: 2, generation: 2, claimedAt: 44.9, renewals: [], endsAt: 46.1, end: "succeeded" },
  ],
  calls: [
    { t: 0.4, lane: "a", kind: "claim" },
    { t: 12, lane: "a", kind: "renew" },
    { t: 44.9, lane: "b", kind: "claim" },
    { t: 46.1, lane: "b", kind: "report" },
    { t: 53.7, lane: "a", kind: "report" },
  ],
  heartbeats: [
    { t: 3, lane: "a" }, { t: 13, lane: "a" },
    { t: 5, lane: "b" }, { t: 15, lane: "b" }, { t: 25, lane: "b" }, { t: 35, lane: "b" }, { t: 45, lane: "b" }, { t: 55, lane: "b" },
  ],
  unfenced: [{ lane: "a", from: 14, to: 53.7 }],
  rejections: [{ t: 53.7, lane: "a", attempt: 1, code: "job_terminal" }],
  backoff: [{ from: 42.4, to: 44.6 }],
};

/** The lease time left for one lease at time t, in seconds (0 when it is not current). Only a claim or a renewal raises it. */
export function leaseLeft(l: Lease, t: number): number {
  if (t < l.claimedAt || t >= l.endsAt) return 0;
  const last = Math.max(l.claimedAt, ...l.renewals.filter((r) => r <= t));
  const left = LEASE_S - (t - last);
  return Math.max(0, l.cap && t >= l.cap.at ? Math.min(left, l.cap.by - t) : left);
}
/** The last granted end time of a lease (claim or last renewal plus the lease time). */
export const grantedEnd = (l: Lease) => Math.max(l.claimedAt, ...l.renewals) + LEASE_S;

export interface Moment { id: string; title: string; now: number; /** When it happens in the scripted run (text). */ at: string; caption: string; records: string; handler: string }
/**
 * The eight moments. `now` is where the "now" line sits for that step; everything after it stays blank.
 * Captions, records and handler notes use only facts found in docs/architecture/state-machine.md and the canonical run.
 */
export const MOMENTS: readonly Moment[] = [
  { id: "admit", title: "Admit", now: 0.2, at: "0 s",
    caption: "The API commits the job to PostgreSQL, then answers. Nothing is acknowledged before commit. Version 1: queued.",
    records: "v1 admitted, status queued, in the same transaction that stores the job.",
    handler: "Nothing runs yet. A success response means the job is already committed." },
  { id: "claim", title: "Claim", now: 2, at: "0.4 s",
    caption: "Worker A claims the job. One transaction creates attempt 1 and lease generation 1, valid for 30 s (the default; configurable). Version 2: running.",
    records: "v2 claimed: a new attempt, lease generation 1 and the lease end, written in one transaction.",
    handler: "The handler starts. The worker renews the lease within half the lease time; the server tells it when." },
  { id: "renew", title: "Renew", now: 13.5, at: "12 s",
    caption: "Worker A renews its lease. A renewal adds no event and no version; the lease now ends at 42 s. Heartbeats only say the worker is alive.",
    records: "Nothing new: a renewal moves the lease end and adds no event or version.",
    handler: "Keep going. A heartbeat says the worker is alive; it never extends a lease." },
  { id: "silence", title: "Silence", now: 22, at: "14 s",
    caption: "Worker A is cut off. Renewals stop. Its handler may still be running; the engine cannot know.",
    records: "Nothing. The database cannot see that worker A was cut off.",
    handler: "Assume the handler may still be running without a lease. Anything it does now can happen twice." },
  { id: "expire", title: "Expire", now: 42.6, at: "42.4 s",
    caption: "The lease runs out on the database clock, not the worker's. Version 3 records attempt 1 as lease_expired; the job waits to retry.",
    records: "v3 lease_expired: attempt 1 is closed and counts against the job's attempt budget. Status retry_wait.",
    handler: "From here worker A's renewals and reports are refused; it can no longer change the job." },
  { id: "recover", title: "Recover", now: 45.3, at: "44.6 to 44.9 s",
    caption: "Budget remains, so after backoff the job is promoted (version 4) and worker B claims it (version 5): attempt 2, lease generation 2.",
    records: "v4 promoted back to queued after backoff; v5 claimed by worker B as attempt 2, lease generation 2.",
    handler: "Worker B runs the same handler on the same payload. Make external side effects idempotent." },
  { id: "commit", title: "Commit", now: 47, at: "46.1 s",
    caption: "Worker B reports success. Its attempt, generation and identity are current, so version 6 commits: succeeded.",
    records: "v6 succeeded, with worker B's result, attempt 2 and generation 2.",
    handler: "Report success only once the work it describes is done." },
  { id: "fence", title: "Fence", now: 54.4, at: "53.7 s",
    caption: "Worker A's late report is refused: job_terminal. The job is already finished. The handler ran twice; only one result was committed.",
    records: "No job event and no version: the job still says succeeded. A diagnostic audit record may be written, and that recording is rate-limited.",
    handler: "A refusal is final. The result worker A holds was not recorded." },
];

/** Five moments at which worker A's report can arrive, for "Move the late report". Assumptions: A was cut off, not restarted; its credential is still valid; the hard deadline has not passed. */
export interface LateChoice { id: string; label: string; t: number; context: ReportContext; meaning: string }

const base = (over: Partial<ReportContext>): ReportContext => ({
  jobStatus: "running", currentAttempt: 1, leaseGeneration: 1, attemptState: "active", reportAttempt: 1, reportGeneration: 1,
  leaseLive: true, deadlineLive: true, owner: true, incarnationCurrent: true, deregistered: false,
  credentialMatches: true, credentialValid: true, sameResult: false, ...over,
});

export const LATE_CHOICES: readonly LateChoice[] = [
  { id: "before-expiry", label: "Before its lease ends", t: 30, context: base({}), meaning: "The partition healed in time. The job succeeds and worker B never runs." },
  { id: "after-expiry", label: "After the lease ends, before the scheduler closes attempt 1", t: 42.2, context: base({ leaseLive: false }), meaning: "Too late, even though no one else has the job yet." },
  { id: "retry-wait", label: "While the job waits to retry", t: 43.5, context: base({ jobStatus: "retry_wait", currentAttempt: null, attemptState: "lease_expired", leaseLive: false }), meaning: "The job is no longer running attempt 1." },
  { id: "b-holds", label: "While worker B holds attempt 2", t: 45.5, context: base({ currentAttempt: 2, leaseGeneration: 2, attemptState: "lease_expired" }), meaning: "A newer attempt and lease generation are current." },
  { id: "after-commit", label: "After worker B's result is committed", t: 53.7, context: base({ jobStatus: "succeeded", currentAttempt: 2, leaseGeneration: 2, attemptState: "lease_expired", leaseLive: false }), meaning: "The job is finished and cannot change." },
];

export const lateAnswer = (c: LateChoice): Answer => judgeSuccessReport(c.context);

/** The run as it would look if A's report arrived at the given choice: what B does, and where the report ends. */
export function runForChoice(c: LateChoice): Run {
  const a = lateAnswer(c);
  if (a.kind === "accepted") {
    return {
      ...CANONICAL,
      end: 34,
      notches: [...CANONICAL.notches.slice(0, 2), { t: c.t, v: 3, event: "succeeded", state: "succeeded" }],
      leases: [{ ...CANONICAL.leases[0]!, endsAt: c.t, end: "succeeded" }],
      calls: [...CANONICAL.calls.filter((x) => x.lane === "a" && x.kind !== "report"), { t: c.t, lane: "a", kind: "report" }],
      heartbeats: CANONICAL.heartbeats.filter((h) => h.lane === "a"),
      unfenced: [{ lane: "a", from: CANONICAL.cutAt, to: c.t }],
      rejections: [],
      backoff: [],
    };
  }
  const code = a.kind === "denied" ? a.code : "already_final";
  const end = c.t + 2;
  return {
    ...CANONICAL,
    end,
    notches: CANONICAL.notches.filter((n) => n.t <= c.t),
    // A lease still current when the scene stops keeps an open end: nothing is shown past the report.
    leases: CANONICAL.leases.filter((l) => l.claimedAt <= c.t).map((l) => (l.endsAt > c.t ? { ...l, endsAt: end, end: "open" as const } : l)),
    calls: CANONICAL.calls.filter((x) => x.t <= c.t && !(x.lane === "a" && x.kind === "report")).concat({ t: c.t, lane: "a", kind: "report" }),
    // Worker B appears only where it would have run.
    heartbeats: CANONICAL.heartbeats.filter((h) => h.t <= end && (h.lane === "a" || c.t > 44.9)),
    unfenced: [{ lane: "a", from: CANONICAL.cutAt, to: c.t }],
    rejections: [{ t: c.t, lane: "a", attempt: 1, code }],
    backoff: CANONICAL.backoff.filter((b) => b.from <= c.t).map((b) => ({ from: b.from, to: Math.min(b.to, c.t) })),
  };
}
