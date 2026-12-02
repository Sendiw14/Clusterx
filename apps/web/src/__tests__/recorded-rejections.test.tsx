import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { fromJob, rejectionsFrom, withRejections } from "@/features/trace/adapters/from-job";
import { JobTrace } from "@/features/trace/svg/job-trace";
import type { AuditEvent } from "@/data/console-provider";
import type { Attempt, Job, JobEvent } from "@/data/provider";

const T = (s: number) => new Date(Date.UTC(2026, 11, 1, 12, 0, s)).toISOString();
const job = { id: "j1", status: "succeeded", as_of: T(60), lease_expires_at: null } as unknown as Job;
const attempts = [
  { id: "a1", attempt_number: 1, state: "lease_expired", started_at: T(1), finished_at: T(20) },
  { id: "a2", attempt_number: 2, state: "succeeded", started_at: T(25), finished_at: T(30) },
] as unknown as Attempt[];
const events = [{ version: 1, event_type: "admitted", occurred_at: T(0), data: null }] as unknown as JobEvent[];
const ev = (o: Partial<AuditEvent>): AuditEvent => ({ id: crypto.randomUUID(), category: "diagnostic", action: "report_result", outcome: "rejected", actor: "worker:w", occurred_at: T(40), masked_fields: [], details: { reason: "job_terminal", attempt_id: "a1", lease_generation: 1 } as never, ...o });

describe("recorded rejections (P1)", () => {
  it("keeps only rejected records naming a reason and an attempt of this job", () => {
    const audit = [
      ev({}),
      ev({ outcome: "denied" }),
      ev({ details: { reason: "stale_attempt", attempt_id: "other-job-attempt" } as never }),
      ev({ details: { attempt_id: "a1" } as never }),
      ev({ masked_fields: ["details"] }),
      ev({ category: "security", occurred_at: T(35), details: { reason: "credential_revoked", attempt_id: "a2" } as never }),
    ];
    const r = rejectionsFrom(audit, attempts);
    expect(r.map((x) => [x.attempt, x.reason])).toEqual([[2, "credential_revoked"], [1, "job_terminal"]]);
  });
  it("draws a fence on the attempt's lane, never the record lane, and widens the range to include it", () => {
    const scene = withRejections(fromJob(job, attempts, events), rejectionsFrom([ev({ occurred_at: T(90) })], attempts));
    expect(scene.end).toBe(Date.parse(T(90)));
    const { container } = render(<JobTrace scene={scene} width={900} formatTime={(t) => new Date(t).toISOString()} />);
    const g = container.querySelector("[data-rejection]")!;
    expect(g.getAttribute("aria-label")).toMatch(/^Recorded rejection on attempt 1: job_terminal/);
    const laneY = (name: string) => Number([...container.querySelectorAll("text.lname")].find((t) => t.textContent === name)!.getAttribute("y")) + 8;
    const fenceY = Number(g.querySelector("path")!.getAttribute("d")!.match(/^M[\d.]+ ([\d.]+)/)![1]) + 11;
    expect(fenceY).toBe(laneY("Attempt 1"));
    expect(fenceY).not.toBe(laneY("Record"));
    expect(Number(g.querySelector("text")!.getAttribute("x"))).toBeLessThanOrEqual(900);
  });
  it("ignores rejections for attempts that are not drawn", () => {
    const scene = withRejections(fromJob(job, attempts, events), [{ id: "x", attempt: 4, t: Date.parse(T(50)), reason: "stale_attempt" }]);
    expect(scene.rejections).toEqual([]);
  });
});
