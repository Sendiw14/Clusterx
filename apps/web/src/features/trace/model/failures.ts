import { CANONICAL, type Run } from "./canonical";
import { judgeSuccessReport, answerCode, type ReportContext } from "./judge";

/**
 * Scripted runs for the reliability field guide (one per row of the Failure modes table in content/docs/reliability.md)
 * and the cancellation still on /architecture. Illustrative, scripted: never telemetry. Every transition follows
 * docs/architecture/state-machine.md (events E3 to E9); refusal codes come from the classify() mirror where it applies.
 */

const none: Pick<Run, "unfenced" | "rejections" | "backoff" | "cutAt"> = { unfenced: [], rejections: [], backoff: [], cutAt: 14 };
const ctx = (over: Partial<ReportContext>): ReportContext => ({
  jobStatus: "running", currentAttempt: 1, leaseGeneration: 1, attemptState: "active", reportAttempt: 1, reportGeneration: 1,
  leaseLive: true, deadlineLive: true, owner: true, incarnationCurrent: true, deregistered: false, credentialMatches: true, credentialValid: true, sameResult: false, ...over,
});
const code = (c: ReportContext) => answerCode(judgeSuccessReport(c));

/** E8 then E3: A stops renewing, its lease expires on the database clock, B claims attempt 2. No late report: A is gone. */
const CRASH: Run = {
  ...CANONICAL,
  end: 48,
  calls: CANONICAL.calls.filter((c) => !(c.lane === "a" && c.kind === "report")),
  heartbeats: CANONICAL.heartbeats.filter((h) => h.lane === "b" || h.t < 14),
  unfenced: [],
  rejections: [],
};

/** E4 refused with credential_revoked: the worker exits; the lease runs out from its claim; recovery as after a crash. */
const REVOKED_CODE = code(ctx({ credentialValid: false }));
const REVOKED: Run = {
  ...none,
  end: 37,
  notches: [
    { t: 0, v: 1, event: "admitted", state: "queued" },
    { t: 0.4, v: 2, event: "claimed", state: "running" },
    { t: 31, v: 3, event: "lease_expired", state: "retry_wait" },
    { t: 33, v: 4, event: "promoted", state: "queued" },
    { t: 33.3, v: 5, event: "claimed", state: "running" },
    { t: 34.5, v: 6, event: "succeeded", state: "succeeded" },
  ],
  leases: [
    { lane: "a", attempt: 1, generation: 1, claimedAt: 0.4, renewals: [], endsAt: 30.4, end: "expired" },
    { lane: "b", attempt: 2, generation: 2, claimedAt: 33.3, renewals: [], endsAt: 34.5, end: "succeeded" },
  ],
  calls: [{ t: 0.4, lane: "a", kind: "claim" }, { t: 12, lane: "a", kind: "renew" }, { t: 33.3, lane: "b", kind: "claim" }, { t: 34.5, lane: "b", kind: "report" }],
  heartbeats: [{ t: 3, lane: "a" }, { t: 5, lane: "b" }, { t: 15, lane: "b" }, { t: 25, lane: "b" }, { t: 35, lane: "b" }],
  rejections: [{ t: 12, lane: "a", attempt: 1, code: REVOKED_CODE }],
  backoff: [{ from: 31, to: 33 }],
};

/** One worker; the coordinator is down for a while. The lease (to 42 s) outlives the outage, so A renews and succeeds. */
const RESTART: Run = {
  ...none,
  end: 33,
  notches: [
    { t: 0, v: 1, event: "admitted", state: "queued" },
    { t: 0.4, v: 2, event: "claimed", state: "running" },
    { t: 30, v: 3, event: "succeeded", state: "succeeded" },
  ],
  leases: [{ lane: "a", attempt: 1, generation: 1, claimedAt: 0.4, renewals: [12, 26], endsAt: 30, end: "succeeded" }],
  calls: [{ t: 0.4, lane: "a", kind: "claim" }, { t: 12, lane: "a", kind: "renew" }, { t: 26, lane: "a", kind: "renew" }, { t: 30, lane: "a", kind: "report" }],
  heartbeats: [{ t: 3, lane: "a" }, { t: 13, lane: "a" }, { t: 27, lane: "a" }],
  outages: [{ lane: "coord", from: 16, to: 24, label: "restarting" }],
};

/** PostgreSQL is down: nothing commits and claims pause; after it returns the worker renews and its result commits. */
const DB_DOWN: Run = { ...RESTART, outages: [{ lane: "db", from: 16, to: 24, label: "unavailable" }] };

/** E9 caps the lease at the cancel grace; the handler ignores it; E8 closes the job canceled; its late report is refused. */
const IGNORE_CODE = code(ctx({ jobStatus: "canceled", currentAttempt: null, attemptState: "lease_expired", leaseLive: false }));
const IGNORES_CANCEL: Run = {
  ...none,
  end: 42,
  notches: [
    { t: 0, v: 1, event: "admitted", state: "queued" },
    { t: 0.4, v: 2, event: "claimed", state: "running" },
    { t: 18, v: 3, event: "cancel_requested", state: "running" },
    { t: 33.5, v: 4, event: "canceled", state: "canceled" },
  ],
  leases: [{ lane: "a", attempt: 1, generation: 1, claimedAt: 0.4, renewals: [12, 22], endsAt: 33, end: "canceled", cap: { at: 18, by: 33 } }],
  calls: [{ t: 0.4, lane: "a", kind: "claim" }, { t: 12, lane: "a", kind: "renew" }, { t: 22, lane: "a", kind: "renew" }, { t: 40, lane: "a", kind: "report" }],
  heartbeats: [{ t: 3, lane: "a" }, { t: 13, lane: "a" }, { t: 23, lane: "a" }, { t: 33, lane: "a" }],
  unfenced: [{ lane: "a", from: 33, to: 40 }],
  rejections: [{ t: 40, lane: "a", attempt: 1, code: IGNORE_CODE }],
};

/** The SDK reports a permanent failure for a result over 128 KiB (E7): the job fails with result_too_large. */
const TOO_LARGE: Run = {
  ...none,
  end: 23,
  notches: [
    { t: 0, v: 1, event: "admitted", state: "queued" },
    { t: 0.4, v: 2, event: "claimed", state: "running" },
    { t: 20, v: 3, event: "failed_permanent", state: "failed" },
  ],
  leases: [{ lane: "a", attempt: 1, generation: 1, claimedAt: 0.4, renewals: [12], endsAt: 20, end: "failed" }],
  calls: [{ t: 0.4, lane: "a", kind: "claim" }, { t: 12, lane: "a", kind: "renew" }, { t: 20, lane: "a", kind: "report" }],
  heartbeats: [{ t: 3, lane: "a" }, { t: 13, lane: "a" }],
};

/** Cooperative cancellation (architecture still): the next renewal tells the worker; it stops and the job ends canceled. */
export const CANCEL_RUN: Run = {
  ...none,
  end: 27,
  notches: [
    { t: 0, v: 1, event: "admitted", state: "queued" },
    { t: 0.4, v: 2, event: "claimed", state: "running" },
    { t: 18, v: 3, event: "cancel_requested", state: "running" },
    { t: 24, v: 4, event: "canceled", state: "canceled" },
  ],
  leases: [{ lane: "a", attempt: 1, generation: 1, claimedAt: 0.4, renewals: [12, 22], endsAt: 24, end: "canceled", cap: { at: 18, by: 33 } }],
  calls: [{ t: 0.4, lane: "a", kind: "claim" }, { t: 12, lane: "a", kind: "renew" }, { t: 22, lane: "a", kind: "renew" }, { t: 24, lane: "a", kind: "report" }],
  heartbeats: [{ t: 3, lane: "a" }, { t: 13, lane: "a" }, { t: 23, lane: "a" }],
};

export interface FailureCase { id: string; row: string; run: Run; happens: string; recorded: string; handle: string; verified: string }

/** Rows and "Verified" texts as in the Failure modes table; the three explanations use only that page and the state machine. */
export const FAILURES: readonly FailureCase[] = [
  { id: "worker-crash", row: "A worker crashes", run: CRASH,
    happens: "Worker A stops renewing. Its lease expires on the database clock, the scheduler closes attempt 1, and after backoff worker B claims attempt 2.",
    recorded: "v3 lease_expired, then v4 promoted and v5 claimed. Attempt 1 counts against the job's attempt budget.",
    handle: "The handler runs again on another worker with the same job id. Use that id as an idempotency key.",
    verified: "In-process test, a kill -9 test, a SIGKILLed worker container in the M8 benchmark (all attempts recovered) and an independent audit drill (28 s after the kill, 12 of 12 jobs succeeded). Local, arm64" },
  { id: "worker-partitioned", row: "A worker is partitioned", run: CANONICAL,
    happens: "Worker A is cut off but keeps running. Its lease expires and worker B finishes the job. A's late report reaches the fence and is refused.",
    recorded: "v3 lease_expired, v6 succeeded with B's result. A's report adds no event and no version.",
    handle: "A's handler may still act outside the database. Assume two attempts can overlap; make side effects idempotent.",
    verified: "Fence denials tested for every reason" },
  { id: "worker-revoked", row: "A worker is revoked", run: REVOKED,
    happens: `Worker A's credential is revoked. Its next renewal is refused with ${REVOKED_CODE} and the worker exits; the lease runs out and the job is retried.`,
    recorded: "The refusal adds no job event. v3 lease_expired, then the retry on worker B.",
    handle: "Treat credential_revoked as final: stop and exit. New claims, renewals and reports are all refused.",
    verified: "Tested, including revocation racing an in-flight report" },
  { id: "control-plane-restart", row: "The control plane restarts", run: RESTART,
    happens: "The coordinator is unavailable while it restarts. Nothing uncommitted was acknowledged. Here the lease outlives the outage, so worker A renews afterwards and finishes.",
    recorded: "No event during the outage. Leases that run out while it is down are recovered when it starts.",
    handle: "Never assume a lease still holds after an outage; a refused renewal means stop and discard the result.",
    verified: "A job survived a SIGTERM and restart in the M4 curl guide, and a delayed job survived docker compose restart control-plane in the audit drill" },
  { id: "postgres-unavailable", row: "PostgreSQL is unavailable", run: DB_DOWN,
    happens: "Readiness fails, writes answer 503 and claims pause. When PostgreSQL returns, work continues from what was committed.",
    recorded: "Nothing commits while it is down; no admission is acknowledged before commit.",
    handle: "Retry a 503 later with the same Idempotency-Key: a repeated request returns the original job instead of a second one.",
    verified: "A database-outage chaos test, and the M8 alert drill stopped PostgreSQL and saw admissions answer 503. Local only" },
  { id: "ignores-cancellation", row: "A handler ignores cancellation", run: IGNORES_CANCEL,
    happens: `A cancel request caps the lease at the cancel grace. The handler keeps running; when the lease runs out the job is canceled, and the late report is refused with ${IGNORE_CODE}.`,
    recorded: "v3 cancel_requested, v4 canceled. The result is not accepted.",
    handle: "Honor the context: stop when it is canceled. The engine cannot stop a goroutine that ignores it.",
    verified: "Documented limit" },
  { id: "result-too-large", row: "A result is too large", run: TOO_LARGE,
    happens: "The handler returns a result over 128 KiB. Results are never truncated, so the job fails permanently.",
    recorded: "v3 failed_permanent with result_too_large.",
    handle: "Keep results under 128 KiB; a larger one fails the job with no further attempts.",
    verified: "Specified; tested at the SDK level" },
];
