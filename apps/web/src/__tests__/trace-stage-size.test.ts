import { describe, expect, it } from "vitest";
import { CANONICAL } from "@/features/trace/model/canonical";
import { layout } from "@/features/trace/model/geometry";

describe("stage size budget", () => {
  it("tall trace leaves room for the verdict slot (64) and controls (52) in 608 px below a 56 px phone header", () => {
    expect(layout({ o: "tall", run: CANONICAL }).height).toBeLessThanOrEqual(608 - 64 - 52);
  });
  it("wide stage keeps its 462-unit frame with a clear verdict band above the PostgreSQL lane", () => {
    const g = layout({ o: "wide", run: CANONICAL });
    expect(g.height).toBe(462);
    for (const l of g.labels) expect(l.y - 0.8 * l.size, l.text).toBeGreaterThan(124);
  });
});
