import { describe, expect, it } from "vitest";
import { FIXTURE_ATTEMPTS, FIXTURE_EVENTS, FIXTURE_JOBS, jobId } from "@/data/fixtures/data";
import type { Attempt, Job, JobEvent } from "@/data/provider";
import { endCap, fromJob, jobAxis, leaseSecondsLeft, stateSentence } from "@/features/trace/adapters/from-job";

/** S3 adapter (RD-13): only API facts, every state, long gaps, partial events, unknown values, clock skew. */
const base = FIXTURE_JOBS.find((j) => j.id === jobId(2))!;
const attempts = FIXTURE_ATTEMPTS[base.id]!;
const events = FIXTURE_EVENTS[base.id]!;
const T0 = Date.parse("2026-03-02T10:00:00Z");
const iso = (s: number) => new Date(T0 + s * 1000).toISOString();
const att = (n: number, state: Attempt["state"], start: number, end: number | null): Attempt => ({ ...attempts[0]!, id: `a${n}`, attempt_number: n, lease_generation: n, state, started_at: iso(start), finished_at: end === null ? null : iso(end) });
const ev = (v: number, type: string, at: number, data: JobEvent["data"] = null): JobEvent => ({ ...events[0]!, version: v, event_type: type as JobEvent["event_type"], occurred_at: iso(at), data });

describe("fromJob", () => {
  it("draws one notch per recorded event and one span per attempt, nothing invented", () => {
    const s = fromJob(base, attempts, events);
    expect(s.notches.map((n) => n.version)).toEqual(events.map((e) => e.version));
    expect(s.spans).toHaveLength(attempts.length);
    expect(s.backoffs).toHaveLength(events.filter((e) => typeof (e.data as { backoff_ms?: number } | null)?.backoff_ms === "number").length);
  });
  it("maps every attempt state to an end cap, and an unknown state to a neutral mark without crashing", () => {
    const caps = (["active", "succeeded", "failed", "lease_expired", "deadline_exceeded", "canceled"] as const).map(endCap);
    expect(caps).toEqual(["open", "succeeded", "failed", "expired", "deadline", "canceled"]);
    expect(endCap("paused_by_alien")).toBe("unknown");
    const s = fromJob(base, [att(1, "weird" as Attempt["state"], 0, 5)], [ev(1, "teleported", 0)]);
    expect(s.spans[0]!.cap).toBe("unknown");
    expect(s.notches[0]!.known).toBe(false);
  });
  it("an active attempt ends at as_of, never at the browser clock", () => {
    const job = { ...base, status: "running" as const, as_of: iso(100) };
    const s = fromJob(job, [att(1, "active", 40, null)], [ev(1, "admitted", 0), ev(2, "claimed", 40)]);
    expect(s.spans[0]).toMatchObject({ from: T0 + 40_000, to: T0 + 100_000, cap: "open", active: true });
  });
  it("says it is partial when fewer events were loaded than exist", () => {
    expect(fromJob(base, attempts, events.slice(0, 3), { eventsTotal: events.length })).toMatchObject({ partial: true, eventsLoaded: 3 });
    expect(fromJob(base, attempts, events, { eventsTotal: events.length }).partial).toBe(false);
  });
  it("flags very short spans so the view can give them a minimum width and state the exact duration", () => {
    const s = fromJob({ ...base, as_of: iso(10) }, [att(1, "succeeded", 1, 1.2)], [ev(1, "admitted", 0)]);
    expect(s.spans[0]).toMatchObject({ short: true, durationMs: 200 });
  });
});

describe("jobAxis", () => {
  it("cuts a long empty gap with a visible break that states the omitted time, and keeps spans to scale", () => {
    const job = { ...base, as_of: iso(7_300) };
    const s = fromJob(job, [att(1, "lease_expired", 0, 60), att(2, "succeeded", 7_200, 7_260)], [ev(1, "admitted", 0), ev(2, "succeeded", 7_260)]);
    const ax = jobAxis(s, 1000);
    expect(ax.breaks).toHaveLength(1);
    expect(ax.breaks[0]!.omittedMs).toBe(7_140_000);
    const w1 = ax.x(T0 + 60_000) - ax.x(T0), w2 = ax.x(T0 + 7_260_000) - ax.x(T0 + 7_200_000);
    expect(Math.abs(w1 - w2)).toBeLessThan(0.01); // same duration, same width
    expect(ax.x(s.end)).toBeCloseTo(1000, 3);
  });
  it("never cuts through an attempt or a backoff", () => {
    const s = fromJob({ ...base, as_of: iso(7_300) }, [att(1, "succeeded", 0, 7_200)], [ev(1, "admitted", 0)]);
    expect(jobAxis(s, 1000).breaks).toEqual([]);
  });
});

describe("lease countdown", () => {
  const job = { ...base, status: "running" as Job["status"], as_of: iso(100), lease_expires_at: iso(121) };
  it("is lease_expires_at minus as_of minus time since the request, from performance time", () => {
    expect(leaseSecondsLeft(job, 5_000, 5_000)).toBe(21);
    expect(leaseSecondsLeft(job, 5_000, 9_000)).toBe(17);
    expect(leaseSecondsLeft(job, 5_000, 40_000)).toBe(0);
  });
  it("a browser clock one hour fast or slow changes nothing (the wall clock is never read)", () => {
    const real = Date.now;
    try {
      for (const skew of [3_600_000, -3_600_000]) {
        Date.now = () => real() + skew;
        expect(leaseSecondsLeft(job, 5_000, 9_000)).toBe(17);
      }
    } finally { Date.now = real; }
  });
  it("is null without a running lease", () => {
    expect(leaseSecondsLeft({ ...job, status: "succeeded" }, 0, 0)).toBeNull();
    expect(leaseSecondsLeft({ ...job, lease_expires_at: null }, 0, 0)).toBeNull();
  });
});

describe("state sentence", () => {
  const a2 = [att(1, "lease_expired", 0, 42), att(2, "succeeded", 45, 46)];
  it.each([
    ["succeeded", a2, undefined, "Succeeded on attempt 2. Attempt 1 ended when its lease expired."],
    ["running", [att(1, "lease_expired", 0, 42), att(2, "active", 45, null)], 21, "Running attempt 2 of 3. The lease ends in about 21 s (as of 12:04:09)."],
    ["running", [att(1, "active", 0, null)], 0, "Running attempt 1 of 3. The lease end has been reached; waiting for the server (as of 12:04:09)."],
    ["failed", a2, undefined, "Failed after 2 of 3 attempts. Attempt 1 ended when its lease expired."],
    ["retry_wait", [att(1, "lease_expired", 0, 42)], undefined, "Waiting to retry after attempt 1; 2 of 3 attempts used."],
    ["queued", [], undefined, "Queued; 2 of 3 attempts used."],
    ["scheduled", [], undefined, "Scheduled; not due yet."],
    ["canceled", [], undefined, "Canceled."],
  ] as const)("%s", (status, at, left, want) => {
    expect(stateSentence({ ...base, status: status as Job["status"], attempts_used: 2, max_attempts: 3 }, [...at], left, "12:04:09")).toBe(want);
  });
  it("copes with an unknown job state", () => expect(stateSentence({ ...base, status: "blocked" as Job["status"] }, [])).toBe("State: blocked."));
});
