import type { JobEvent } from "@/data/provider";

/**
 * Recovery replay (S4), pure: the recorded events of one fixture job become steps, plus one last step that is scripted and
 * says so (worker A's late report, refused with job_terminal because the job had already succeeded). The step count and
 * the attempt budget come from the data. Workers are lettered in the order they first claim the job; the deck has two worker lanes, so a third claimant would share B (the fixture has two).
 */
export type Lane = "a" | "b";
export interface ReplayStep {
  time: string | null;
  /** The recorded event's version; absent on the scripted step, which is not in the record. */
  version?: number;
  title: string;
  text: string;
  status: JobEvent["to_status"];
  a: string;
  b: string;
  used: number;
  /** Which worker holds the lease after this step: at most one, so the lease hands off and is never on both. */
  lease: Lane | null;
  kind?: "ok" | "warn" | "bad";
  scripted?: boolean;
}

const LETTER: Record<Lane, string> = { a: "A", b: "B" };
const readable = (s: string) => s.replace(/_/g, " ");

export function replaySteps(events: JobEvent[]): ReplayStep[] {
  const out: ReplayStep[] = [];
  const lanes = new Map<string, Lane>();
  const st: Record<Lane, string> = { a: "idle", b: "idle" };
  let used = 0;
  let lease: Lane | null = null;
  let lastLane: Lane | null = null;
  for (const e of [...events].sort((x, y) => x.version - y.version)) {
    const attempt = typeof e.data?.attempt_number === "number" ? e.data.attempt_number : undefined;
    let title = readable(e.event_type);
    let text = `Recorded event v${e.version}: ${readable(e.event_type)}; the job is now ${readable(e.to_status)}.`;
    let kind: ReplayStep["kind"];
    if (e.event_type === "admitted") { title = "Admitted"; text = "The job is committed to PostgreSQL and queued. Nothing was acknowledged before the commit."; }
    if (e.event_type === "claimed" && e.actor.startsWith("worker:")) {
      const lane: Lane = lanes.get(e.actor) ?? (lanes.size === 0 ? "a" : "b");
      lanes.set(e.actor, lane);
      used = Math.max(used, attempt ?? used + 1);
      st[lane] = `running attempt ${attempt ?? used}`;
      lease = lane; lastLane = lane;
      title = `Claimed by worker ${LETTER[lane]}`;
      text = `Worker ${LETTER[lane]} takes the job: attempt ${attempt ?? used}. It now holds the lease.`;
    }
    if (e.event_type === "lease_expired" && lastLane) {
      st[lastLane] = "silent, lease expired";
      lease = null; kind = "warn";
      title = "Lease expired";
      text = `Worker ${LETTER[lastLane]} stopped renewing. On the database clock its lease ran out: attempt ${attempt ?? used} is closed as lease_expired and counts against the budget. The job waits for backoff.`;
    }
    if (e.event_type === "promoted") { title = "Back in the queue"; text = "Backoff passed. Budget remains, so the job is queued again."; }
    if (e.event_type === "succeeded" && lastLane) {
      st[lastLane] = `finished attempt ${attempt ?? used}`;
      lease = null; kind = "ok";
      title = "Result committed";
      text = `Worker ${LETTER[lastLane]}'s result is accepted: attempt, lease generation and worker identity are all current.`;
    }
    out.push({ time: e.occurred_at, version: e.version, title, text, status: e.to_status, a: st.a, b: st.b, used, lease, kind });
  }
  const last = out.at(-1);
  if (last && last.status === "succeeded" && lanes.size > 1) {
    out.push({
      time: null, scripted: true, kind: "bad", lease: null, used: last.used, status: last.status, a: "late report refused", b: last.b,
      title: "Late report from worker A: rejected",
      text: "Worker A comes back and reports a result for attempt 1. The job has already succeeded, so the control plane refuses the report with job_terminal and the committed result stands. The fixtures hold no record of this step; it is scripted here to complete the story. The handler ran twice; the record was never overwritten.",
    });
  }
  return out;
}
