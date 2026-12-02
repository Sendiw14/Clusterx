import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { STATES, TRANSITIONS } from "@/features/architecture/lifecycle";

/** A-09: the transition table in code equals the transitions in docs/architecture/state-machine.md (events E1 to E12). */
const md = readFileSync(join(process.cwd(), "../../docs/architecture/state-machine.md"), "utf8");
const rows = md.split("\n").filter((l) => /^\| E\d+ /.test(l));
const header = md.split("\n").find((l) => l.startsWith("| Event (actor) |"))!.split("|").slice(2, -1).map((c) => c.trim());
const jobStates = new Set(STATES.map((s) => s.id));

function fromDoc(): Set<string> {
  const out = new Set<string>();
  for (const row of rows) {
    const cells = row.split("|").slice(2, -1).map((c) => c.trim());
    cells.forEach((cell, i) => {
      const from = header[i]!;
      // "creates `scheduled`" (admission) and "→ `x`" (a transition); attempt outcomes are not job states.
      for (const m of cell.matchAll(/creates `(\w+)`/g)) if (jobStates.has(m[1] as never)) out.add(`null>${m[1]}`);
      for (const m of cell.matchAll(/→ `(\w+)`/g)) if (jobStates.has(m[1] as never) && m[1] !== from) out.add(`${from}>${m[1]}`);
      // E8 names its other outcomes without an arrow: "else `retry_wait` …, else `failed`".
      for (const m of cell.matchAll(/else `(\w+)`/g)) if (jobStates.has(m[1] as never) && m[1] !== from) out.add(`${from}>${m[1]}`);
    });
  }
  return out;
}

describe("lifecycle transitions", () => {
  it("match the state machine exactly", () => {
    const code = new Set(TRANSITIONS.map((t) => `${t.from}>${t.to}`));
    expect([...code].sort()).toEqual([...fromDoc()].sort());
  });
  it("terminal states have no way out and every state is reachable", () => {
    for (const s of STATES.filter((x) => x.terminal)) expect(TRANSITIONS.some((t) => t.from === s.id)).toBe(false);
    for (const s of STATES) expect(TRANSITIONS.some((t) => t.to === s.id)).toBe(true);
  });
});
