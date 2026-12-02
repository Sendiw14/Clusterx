import { describe, expect, it } from "vitest";
import { FIXTURE_WORKERS } from "@/data/fixtures/data";
import type { Worker } from "@/data/provider";
import { buildGraph, countsInWords, dedupe, workerQuery } from "@/features/workers/fleet";

/** W1 and W2 (brief 6.14): the query per filter and the graph at 0, 1, 2, 10, 12, 13, 100 and 101 workers (labelled mock data). */
const base = FIXTURE_WORKERS[0]!;
const mock = (n: number, opts: { handlers?: number; stale?: number[] } = {}): Worker[] =>
  Array.from({ length: n }, (_, i) => ({ ...base, id: `w-${String(i).padStart(3, "0")}`, name: `mock-${i}`, live: !(opts.stale ?? []).includes(i), status: "active", credential_revoked: false,
    capabilities: [{ name: `h${i % (opts.handlers ?? 3)}`, version: 1 }] }) as Worker);

describe("worker filters send the documented query", () => {
  it("All states sends no status (deregistered included); every query sorts by name, 100 a page", () => expect(workerQuery({})).toEqual({ sort: "name", limit: 100 }));
  it("Online and Stale pair status=active with liveness; Draining and Deregistered use status", () => {
    expect(workerQuery({ state: "online" })).toMatchObject({ status: ["active"], liveness: "live" });
    expect(workerQuery({ state: "stale" })).toMatchObject({ status: ["active"], liveness: "stale" });
    expect(workerQuery({ state: "draining" })).toEqual({ sort: "name", limit: 100, status: ["draining"] });
    expect(workerQuery({ state: "deregistered" })).toEqual({ sort: "name", limit: 100, status: ["deregistered"] });
  });
  it("exact handler name and the page cursor are passed through", () => expect(workerQuery({ handler: "hash_sha256" }, "c1")).toEqual({ sort: "name", limit: 100, handler_name: "hash_sha256", cursor: "c1" }));
  it("a page is de-duplicated by id", () => expect(dedupe([...mock(3), ...mock(2)]).map((w) => w.id)).toEqual(["w-000", "w-001", "w-002"]));
});

describe("worker graph", () => {
  it.each([0, 1, 2, 10, 12])("%i workers: one node each, nothing left out", (n) => {
    const g = buildGraph(mock(n));
    expect(g.mode).toBe("workers");
    expect(g.nodes).toHaveLength(n);
    expect(g.omitted).toBe(0);
  });
  it.each([13, 100, 101])("%i workers: handler-and-version clusters that hold every worker", (n) => {
    const g = buildGraph(mock(n));
    expect(g.mode).toBe("clusters");
    expect(g.nodes.length).toBeLessThanOrEqual(12);
    const members = g.nodes.reduce((s, c) => s + (c.kind === "cluster" ? c.members.length : 0), 0);
    expect(members).toBe(n);
  });
  it("never more than 12 clusters; the rest are counted", () => {
    const g = buildGraph(mock(40, { handlers: 15 }));
    expect(g.nodes).toHaveLength(12);
    expect(g.omitted).toBe(3);
    expect(g.omittedUnit).toBe("clusters");
  });
  it("a cluster with a stale member never looks healthy and states its counts in words", () => {
    const g = buildGraph(mock(13, { handlers: 1, stale: [4] }));
    const c = g.nodes[0]!;
    expect(c.kind === "cluster" && c.healthy).toBe(false);
    expect(c.kind === "cluster" && countsInWords(c.counts)).toBe("12 online, 1 stale");
  });
  it("a worker with several handlers is placed under its first", () => {
    const ws = mock(13, { handlers: 1 });
    ws[0] = { ...ws[0]!, capabilities: [{ name: "zz", version: 2 }, { name: "h0", version: 1 }] };
    expect(buildGraph(ws).nodes.map((c) => c.id)).toContain("cluster:zz@2");
  });
});
