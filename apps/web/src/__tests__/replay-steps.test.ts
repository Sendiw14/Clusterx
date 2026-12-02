import { describe, expect, it } from "vitest";
import { replaySteps } from "@/features/demo/replay-steps";
import { FIXTURE_EVENTS } from "@/data/fixtures/data";
import type { JobEvent } from "@/data/provider";

const events = FIXTURE_EVENTS["demo-job-0002"]!;

describe("recovery replay steps (S4)", () => {
  it("one step per recorded event plus one scripted late report, refused with job_terminal", () => {
    const s = replaySteps(events);
    expect(s).toHaveLength(events.length + 1);
    expect(s.filter((x) => x.scripted)).toHaveLength(1);
    const last = s.at(-1)!;
    expect(last.scripted).toBe(true);
    expect(last.time).toBeNull();
    expect(last.title).toBe("Late report from worker A: rejected");
    expect(last.text).toContain("job_terminal");
    expect(last.status).toBe("succeeded");
  });
  it("takes the step count from the data, not a fixed number", () => {
    const extra: JobEvent = { ...events[3]!, version: 4.5, event_type: "promoted" };
    expect(replaySteps([...events, extra])).toHaveLength(events.length + 2);
  });
  it("hands the lease off: A, then nobody, then B, never both", () => {
    expect(replaySteps(events).map((x) => x.lease)).toEqual([null, "a", null, null, "b", null, null]);
  });
  it("counts attempts from the events", () => {
    expect(replaySteps(events).map((x) => x.used)).toEqual([0, 1, 1, 1, 2, 2, 2]);
  });
  it("adds no scripted step when the job did not succeed after a second worker", () => {
    expect(replaySteps(events.slice(0, 3)).some((x) => x.scripted)).toBe(false);
  });
});
