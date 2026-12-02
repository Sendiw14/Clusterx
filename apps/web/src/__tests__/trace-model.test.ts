import { describe, expect, it } from "vitest";
import { judgeSuccessReport, answerCode, type ReportContext } from "@/features/trace/model/judge";
import { CANONICAL, LATE_CHOICES, LEASE_S, MOMENTS, grantedEnd, lateAnswer, leaseLeft, runForChoice, type Run } from "@/features/trace/model/canonical";

/**
 * Trace model rules (redesign brief section 5). The rejection mirror is checked against the decision order of
 * classify() in apps/control-plane/internal/store/lease.go and the fence predicate in docs/architecture/state-machine.md.
 */
const ctx = (over: Partial<ReportContext>): ReportContext => ({
  jobStatus: "running", currentAttempt: 1, leaseGeneration: 1, attemptState: "active", reportAttempt: 1, reportGeneration: 1,
  leaseLive: true, deadlineLive: true, owner: true, incarnationCurrent: true, deregistered: false,
  credentialMatches: true, credentialValid: true, sameResult: false, ...over,
});

function checkRun(run: Run) {
  // At most one current lease at any instant.
  for (let t = 0; t <= run.end; t += 0.05) {
    const holders = run.leases.filter((l) => t >= l.claimedAt && t < l.endsAt);
    expect(holders.length, `t=${t.toFixed(2)}`).toBeLessThanOrEqual(1);
  }
  for (const l of run.leases) {
    // Only a claim or a renewal raises the band; healthy renewals come within half the lease time.
    const raises = [l.claimedAt, ...l.renewals];
    for (let i = 1; i < raises.length; i++) expect(raises[i]! - raises[i - 1]!).toBeLessThanOrEqual(LEASE_S / 2);
    for (let t = l.claimedAt + 0.1; t < l.endsAt; t += 0.1) {
      const rose = leaseLeft(l, t) > leaseLeft(l, t - 0.1) + 1e-9;
      if (rose) expect(raises.some((r) => r > t - 0.1 && r <= t)).toBe(true);
    }
    // Expiry never comes before the last granted end time.
    if (l.end === "expired") expect(l.endsAt).toBeGreaterThanOrEqual(grantedEnd(l));
    // Heartbeats never touch the band: they are separate marks, and no renewal sits at a heartbeat time by construction.
    for (const h of run.heartbeats.filter((x) => x.lane === l.lane)) expect(l.renewals).not.toContain(h.t);
  }
  // Each claim raises the generation and the attempt number.
  const sorted = [...run.leases].sort((a, b) => a.claimedAt - b.claimedAt);
  sorted.forEach((l, i) => { expect(l.attempt).toBe(i + 1); expect(l.generation).toBe(i + 1); });
  // Event versions only increase, one per committed event.
  run.notches.forEach((n, i) => { expect(n.v).toBe(i + 1); if (i) expect(n.t).toBeGreaterThanOrEqual(run.notches[i - 1]!.t); });
  // A rejected call changes neither job state nor the committed result: no notch at or after a rejection's time.
  for (const r of run.rejections) expect(run.notches.filter((n) => n.t >= r.t)).toHaveLength(0);
}

describe("canonical run", () => {
  it("obeys the trace rules", () => checkRun(CANONICAL));
  it("records a claim after backoff as two notches: promoted, then claimed", () => {
    expect(CANONICAL.notches.map((n) => n.event)).toEqual(["admitted", "claimed", "lease_expired", "promoted", "claimed", "succeeded"]);
  });
  it("renews A at 12 s so its lease ends at 42 s, and records expiry at 42.4 s", () => {
    expect(grantedEnd(CANONICAL.leases[0]!)).toBe(42);
    expect(CANONICAL.notches[2]).toMatchObject({ t: 42.4, v: 3, event: "lease_expired", state: "retry_wait" });
  });
  it("refuses A's late report with job_terminal", () => expect(CANONICAL.rejections).toEqual([{ t: 53.7, lane: "a", attempt: 1, code: "job_terminal" }]));
  it("has eight moments with increasing now lines inside the run", () => {
    expect(MOMENTS.map((m) => m.title)).toEqual(["Admit", "Claim", "Renew", "Silence", "Expire", "Recover", "Commit", "Fence"]);
    MOMENTS.forEach((m, i) => { if (i) expect(m.now).toBeGreaterThan(MOMENTS[i - 1]!.now); expect(m.now).toBeLessThanOrEqual(CANONICAL.end); });
  });
  it("never claims exactly-once", () => expect(MOMENTS.map((m) => m.caption).join(" ")).not.toMatch(/exactly-once|exactly once/i));
});

describe("late report (classify mirror)", () => {
  const want = { "before-expiry": "accepted", "after-expiry": "lease_expired", "retry-wait": "stale_attempt", "b-holds": "stale_attempt", "after-commit": "job_terminal" };
  for (const c of LATE_CHOICES) {
    it(`${c.label}: ${want[c.id as keyof typeof want]}`, () => expect(answerCode(lateAnswer(c))).toBe(want[c.id as keyof typeof want]));
    it(`${c.label}: the scene obeys the trace rules`, () => checkRun(runForChoice(c)));
  }
  it("accepted report means worker B never runs", () => {
    const r = runForChoice(LATE_CHOICES[0]!);
    expect(r.leases.map((l) => l.lane)).toEqual(["a"]);
    expect(r.heartbeats.every((h) => h.lane === "a")).toBe(true);
  });
  it("deadline passed while attempt 1 is still open: deadline_exceeded wins over lease_expired", () => {
    expect(answerCode(judgeSuccessReport(ctx({ deadlineLive: false, leaseLive: false })))).toBe("deadline_exceeded");
  });
  it("follows the terminal-job order: other caller, credential, idempotent, mismatch, terminal", () => {
    expect(answerCode(judgeSuccessReport(ctx({ jobStatus: "succeeded", owner: false })))).toBe("stale_attempt");
    expect(answerCode(judgeSuccessReport(ctx({ jobStatus: "succeeded", credentialValid: false })))).toBe("credential_revoked");
    expect(answerCode(judgeSuccessReport(ctx({ jobStatus: "succeeded", credentialMatches: false })))).toBe("credential_mismatch");
    expect(answerCode(judgeSuccessReport(ctx({ jobStatus: "succeeded", attemptState: "succeeded", sameResult: true })))).toBe("already_final");
    expect(answerCode(judgeSuccessReport(ctx({ jobStatus: "succeeded", attemptState: "succeeded" })))).toBe("result_mismatch");
    expect(answerCode(judgeSuccessReport(ctx({ jobStatus: "canceled", attemptState: "lease_expired" })))).toBe("job_terminal");
  });
  it("follows the running-job order after stale and timing checks", () => {
    expect(answerCode(judgeSuccessReport(ctx({ incarnationCurrent: false })))).toBe("incarnation_mismatch");
    expect(answerCode(judgeSuccessReport(ctx({ deregistered: true })))).toBe("worker_deregistered");
    expect(answerCode(judgeSuccessReport(ctx({ credentialValid: false })))).toBe("credential_revoked");
    expect(answerCode(judgeSuccessReport(ctx({ reportGeneration: 2 })))).toBe("stale_attempt");
  });
});

describe("moment times in the step text", () => {
  // Every time a step heading states is a time at which the canonical run records or does something.
  const times = new Set([...CANONICAL.notches.map((n) => n.t), ...CANONICAL.calls.map((c) => c.t), CANONICAL.cutAt, ...CANONICAL.leases.flatMap((l) => l.renewals)]);
  it.each(MOMENTS.map((m) => [m.id, m.at] as const))("%s at %s", (_, at) => {
    const nums = [...at.matchAll(/[\d.]+/g)].map((x) => Number(x[0]));
    expect(nums.length).toBeGreaterThan(0);
    for (const n of nums) expect(times.has(n), `${n} s is not a time in the canonical run`).toBe(true);
  });
});
