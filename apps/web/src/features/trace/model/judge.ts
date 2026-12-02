/**
 * A small mirror of the engine's decision for a worker report: the fence predicate F (docs/architecture/state-machine.md)
 * and, when F fails, the denial order of `classify()` in apps/control-plane/internal/store/lease.go (checked at ce58972).
 * If the engine and this mirror ever disagree, the engine wins: fix this file and its tests.
 */
export type JobState = "scheduled" | "queued" | "running" | "retry_wait" | "succeeded" | "failed" | "canceled";
export type Denial =
  | "stale_attempt" | "credential_revoked" | "credential_mismatch" | "result_mismatch" | "job_terminal"
  | "deadline_exceeded" | "lease_expired" | "incarnation_mismatch" | "worker_deregistered";
export type Answer = { kind: "accepted" } | { kind: "already_final" } | { kind: "denied"; code: Denial };

/** What the engine reads, after locks, when a worker reports success for one of its attempts. */
export interface ReportContext {
  jobStatus: JobState;
  /** Attempt number the job currently points at; null when no attempt is current. */
  currentAttempt: number | null;
  leaseGeneration: number;
  /** State of the reporting attempt itself. */
  attemptState: "active" | "succeeded" | "failed" | "canceled" | "lease_expired" | "deadline_exceeded";
  reportAttempt: number;
  reportGeneration: number;
  leaseLive: boolean;
  deadlineLive: boolean;
  /** The attempt belongs to this worker and incarnation. */
  owner: boolean;
  /** The worker's current incarnation is the caller's. */
  incarnationCurrent: boolean;
  deregistered: boolean;
  credentialMatches: boolean;
  credentialValid: boolean;
  /** Same result hash as the committed one (only meaningful after a success of this attempt). */
  sameResult: boolean;
}

const TERMINAL: ReadonlySet<JobState> = new Set(["succeeded", "failed", "canceled"]);
export const isTerminal = (s: JobState) => TERMINAL.has(s);

export function judgeSuccessReport(c: ReportContext): Answer {
  const credOK = c.credentialMatches && c.credentialValid;
  const current = c.jobStatus === "running" && c.currentAttempt === c.reportAttempt && c.leaseGeneration === c.reportGeneration;
  // F holds: the CAS commits.
  if (current && c.attemptState === "active" && c.leaseLive && c.deadlineLive && c.owner && c.incarnationCurrent && !c.deregistered && credOK) {
    return { kind: "accepted" };
  }
  const deny = (code: Denial): Answer => ({ kind: "denied", code });
  const terminal = isTerminal(c.jobStatus);
  if (terminal && !c.owner) return deny("stale_attempt");
  if (terminal && !credOK) return deny(c.credentialMatches ? "credential_revoked" : "credential_mismatch");
  if (c.jobStatus === "succeeded" && c.attemptState === "succeeded" && c.sameResult) return { kind: "already_final" };
  if (c.jobStatus === "succeeded" && c.attemptState === "succeeded") return deny("result_mismatch");
  if (terminal) return deny("job_terminal");
  if (!current) return deny("stale_attempt");
  if (!c.deadlineLive) return deny("deadline_exceeded");
  if (!c.leaseLive) return deny("lease_expired");
  if (!c.owner || !c.incarnationCurrent) return deny("incarnation_mismatch");
  if (c.deregistered) return deny("worker_deregistered");
  if (!credOK) return deny(c.credentialMatches ? "credential_revoked" : "credential_mismatch");
  return deny("stale_attempt");
}

export const answerCode = (a: Answer) => (a.kind === "denied" ? a.code : a.kind);
