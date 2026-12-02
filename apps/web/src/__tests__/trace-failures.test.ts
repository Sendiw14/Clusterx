import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CANCEL_RUN, FAILURES } from "@/features/trace/model/failures";
import { leaseLeft } from "@/features/trace/model/canonical";

/** Reliability field guide (brief 6.4): one still per row of the Failure modes table, matching its row. */
const md = readFileSync(join(process.cwd(), "content/docs/reliability.md"), "utf8");
const table = md.slice(md.indexOf("## Failure modes"), md.indexOf("## What has been tested"))
  .split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| Failure") && !l.startsWith("| ---"))
  .map((l) => l.split("|").slice(1, -1).map((c) => c.trim().replace(/`/g, "").replace(/^\[(.*)\]\(#case-[\w-]+\)$/, "$1")));

describe("failure cases", () => {
  it("each table row links to its still", () => {
    const linked = md.slice(md.indexOf("## Failure modes")).match(/\(#case-([\w-]+)\)/g)!.map((m) => m.slice(7, -1));
    expect(linked).toEqual(FAILURES.map((f) => f.id));
  });
  it("one case per table row, in order, with the row's own words and evidence", () => {
    expect(FAILURES.map((f) => f.row)).toEqual(table.map((r) => r[0]));
    FAILURES.forEach((f, i) => expect(f.verified).toBe(table[i]![2]));
  });
  it("refusal codes come from the classify() mirror", () => {
    expect(FAILURES.find((f) => f.id === "worker-revoked")!.run.rejections[0]!.code).toBe("credential_revoked");
    expect(FAILURES.find((f) => f.id === "ignores-cancellation")!.run.rejections[0]!.code).toBe("job_terminal");
    expect(FAILURES.find((f) => f.id === "worker-partitioned")!.run.rejections[0]!.code).toBe("job_terminal");
  });
  it("leases never overlap in time, and versions only increase", () => {
    for (const run of [...FAILURES.map((f) => f.run), CANCEL_RUN]) {
      const ls = [...run.leases].sort((a, b) => a.claimedAt - b.claimedAt);
      ls.slice(1).forEach((l, i) => expect(l.claimedAt).toBeGreaterThanOrEqual(ls[i]!.endsAt));
      run.notches.slice(1).forEach((n, i) => { expect(n.v).toBe(run.notches[i]!.v + 1); expect(n.t).toBeGreaterThanOrEqual(run.notches[i]!.t); });
    }
  });
  it("a cancel request caps the lease at the cancel grace (15 s) and a renewal cannot lift it (state machine E4, E9)", () => {
    const l = CANCEL_RUN.leases[0]!;
    expect(l.cap).toEqual({ at: 18, by: 33 });
    expect(leaseLeft(l, 17.9)).toBeCloseTo(30 - 5.9, 5);
    expect(leaseLeft(l, 18)).toBe(15);
    expect(leaseLeft(l, 22.5)).toBeCloseTo(10.5, 5); // renewed at 22, still capped at 33
  });
  it("result too large ends failed with failed_permanent; ignoring cancellation ends canceled", () => {
    expect(FAILURES.find((f) => f.id === "result-too-large")!.run.notches.at(-1)!.event).toBe("failed_permanent");
    expect(FAILURES.find((f) => f.id === "ignores-cancellation")!.run.notches.at(-1)!.event).toBe("canceled");
  });
});
