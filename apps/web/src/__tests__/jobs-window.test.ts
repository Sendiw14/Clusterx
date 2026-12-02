import { describe, expect, it } from "vitest";
import { customErrors, dbNow, describeWindow, parseWindow, windowParams, windowQuery, type JobsWindow } from "@/features/jobs-window";

/** W3 (brief 6.11): the query each preset builds, including with a browser clock one hour wrong. */
const DB = Date.parse("2026-11-20T12:00:00Z");
const iso = (ms: number) => new Date(ms).toISOString();
const D = 86_400_000;

describe("jobs window", () => {
  it("Last 7 days sends no time (the server default)", () => expect(windowQuery({ preset: "7d" }, DB)).toEqual({}));
  it("Last 24 hours sends a start only, 24 h before database now", () => expect(windowQuery({ preset: "24h" }, DB)).toEqual({ created_after: iso(DB - D) }));
  it("Last 31 days sends both ends, exactly 31 days apart", () => {
    const q = windowQuery({ preset: "31d" }, DB)!;
    expect(Date.parse(q.created_before!) - Date.parse(q.created_after!)).toBe(31 * D);
    expect(q.created_before).toBe(iso(DB));
  });
  it("a custom range is read as UTC minutes; end exclusive, start inclusive", () =>
    expect(windowQuery({ preset: "custom", from: "2026-11-01T00:00", to: "2026-11-08T00:00" }, DB)).toEqual({ created_after: "2026-11-01T00:00:00.000Z", created_before: "2026-11-08T00:00:00.000Z" }));
  it("inverted and too-wide ranges are field errors named as the API names them, and send nothing", () => {
    const inv: JobsWindow = { preset: "custom", from: "2026-11-08T00:00", to: "2026-11-01T00:00" };
    const wide: JobsWindow = { preset: "custom", from: "2026-10-01T00:00", to: "2026-11-08T00:00" };
    expect(customErrors(inv).code).toBe("window_inverted");
    expect(customErrors(wide).code).toBe("window_too_wide");
    expect(windowQuery(inv, DB)).toBeNull();
    expect(windowQuery(wide, DB)).toBeNull();
    expect(customErrors({ preset: "custom", from: "2026-10-08T00:00", to: "2026-11-08T00:00" }).code).toBeUndefined(); // exactly 31 days
  });
  it("database now comes from as_of, so a browser clock one hour fast or slow builds the same query", () => {
    for (const skew of [3_600_000, -3_600_000, 0]) {
      const receivedAt = DB + skew; // the browser clock when the response with as_of = DB arrived
      const later = receivedAt + 5_000; // five seconds later by the same wrong clock
      const now = dbNow(iso(DB), receivedAt, later);
      expect(now).toBe(DB + 5_000);
      expect(windowQuery({ preset: "24h" }, now)).toEqual({ created_after: iso(DB + 5_000 - D) });
    }
  });
  it("URL round trip; unknown values fall back to the default, invalid bounds are dropped", () => {
    const sp = (o: Record<string, string>) => (k: string) => o[k] ?? null;
    expect(parseWindow(sp({}))).toEqual({ preset: "7d" });
    expect(parseWindow(sp({ window: "1y" }))).toEqual({ preset: "7d" });
    expect(parseWindow(sp({ window: "custom", from: "2026-11-01T00:00", to: "<script>" }))).toEqual({ preset: "custom", from: "2026-11-01T00:00", to: undefined });
    expect(windowParams({ preset: "31d" })).toEqual([["window", "31d"]]);
    expect(windowParams({ preset: "7d" })).toEqual([]);
    expect(describeWindow({ preset: "custom", from: "2026-11-01T00:00", to: "2026-11-08T00:00" })).toBe("Jobs created from 2026-11-01 00:00 UTC up to 2026-11-08 00:00 UTC");
  });
});
