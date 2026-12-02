/**
 * Asset A-09: the job lifecycle as one transition table. The diagram and the table on /architecture both render from it,
 * and a test checks it against the event table in docs/architecture/state-machine.md (no invented or missing transition).
 */
export type State = "scheduled" | "queued" | "running" | "retry_wait" | "succeeded" | "failed" | "canceled";
export const STATES: readonly { id: State; terminal: boolean; meaning: string }[] = [
  { id: "scheduled", terminal: false, meaning: "Admitted with a run_after in the future; waits for due promotion" },
  { id: "queued", terminal: false, meaning: "Eligible to claim" },
  { id: "running", terminal: false, meaning: "Exactly one active attempt holds the current lease" },
  { id: "retry_wait", terminal: false, meaning: "The previous attempt failed retryably or expired; waits for its backoff" },
  { id: "succeeded", terminal: true, meaning: "Result committed; immutable while retained" },
  { id: "failed", terminal: true, meaning: "Permanent failure or attempt budget used up; immutable" },
  { id: "canceled", terminal: true, meaning: "Canceled before or during execution; immutable" },
];

/** `from: null` is admission (E1), which creates the job. Event ids are the state machine's. */
export interface Transition { from: State | null; to: State; events: string }
export const TRANSITIONS: readonly Transition[] = [
  { from: null, to: "scheduled", events: "E1 Admit, run_after in the future" },
  { from: null, to: "queued", events: "E1 Admit" },
  { from: "scheduled", to: "queued", events: "E2 Due promotion" },
  { from: "scheduled", to: "canceled", events: "E9 Cancel" },
  { from: "queued", to: "running", events: "E3 Claim" },
  { from: "queued", to: "canceled", events: "E9 Cancel" },
  { from: "running", to: "succeeded", events: "E5 Report success" },
  { from: "running", to: "retry_wait", events: "E6 Retryable failure, or E8 lease expiry or deadline, with budget left" },
  { from: "running", to: "failed", events: "E6 with the budget used up, E7 permanent failure, or E8 with the budget used up" },
  { from: "running", to: "canceled", events: "E5 to E8 once cancel is requested" },
  { from: "retry_wait", to: "queued", events: "E2 Due promotion after backoff" },
  { from: "retry_wait", to: "canceled", events: "E9 Cancel" },
];
export const nextFrom = (s: State) => TRANSITIONS.filter((t) => t.from === s);
