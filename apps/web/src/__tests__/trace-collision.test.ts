import { describe, expect, it } from "vitest";
import { CANONICAL, LATE_CHOICES, MOMENTS, runForChoice, type Run } from "@/features/trace/model/canonical";
import { LATE_LAYOUT, STAGE_MEDIUM, TALL_NARROW, layout, type Geometry } from "@/features/trace/model/geometry";
import { CANCEL_RUN, FAILURES } from "@/features/trace/model/failures";
import { labelBox } from "@/features/trace/model/text-box";
import { boxesOverlap, polyEdges, segHitsBox } from "@/features/trace/model/collide";

/**
 * RD-35 at the model level: no line, band, notch, fence, cap or button crosses text, at any step, in both orientations,
 * for the canonical run and every late-report scene. Text boxes use the shipped fonts' advances, padded by 2 px.
 * A browser-level check (getPointAtLength + getScreenCTM) runs on the real home page from M4.
 */
const PAD = 2;
function collisions(g: Geometry, tNow: number, nowAxis?: number): string[] {
  const vis = <T extends { t: number }>(x: T) => x.t <= tNow;
  const labels = g.labels.filter(vis).map((l) => ({ l, box: labelBox(l, PAD) }));
  const out: string[] = [];
  const lines = [...g.laneLines, ...g.segs.filter(vis), ...g.fences.filter(vis).flatMap((f) => f.lines)];
  if (nowAxis !== undefined) {
    const [a, b] = g.nowSpan;
    lines.push(g.o === "wide" ? { a: { x: nowAxis, y: a }, b: { x: nowAxis, y: b }, t: 0, cls: "now" } : { a: { x: a, y: nowAxis }, b: { x: b, y: nowAxis }, t: 0, cls: "now" });
  }
  for (const { l, box } of labels) {
    if (box.x < 0 || box.x + box.w > g.width) out.push(`"${l.text}" runs off the stage`);
    for (const s of lines) if (segHitsBox(s.a, s.b, box)) out.push(`${s.cls} line crosses "${l.text}"`);
    for (const b of g.bands.filter(vis)) if (polyEdges(b.points).some(([a, c]) => segHitsBox(a, c, box))) out.push(`band crosses "${l.text}"`);
    for (const q of g.squares.filter(vis)) if (boxesOverlap({ x: q.x, y: q.y, w: q.s, h: q.s }, box)) out.push(`end cap covers "${l.text}"`);
    for (const f of g.fences.filter(vis)) if (boxesOverlap(f.box, box)) out.push(`fence covers "${l.text}"`);
    if (boxesOverlap(g.cutButton, box)) out.push(`cut button covers "${l.text}"`);
    for (const { l: m, box: mb } of labels) if (m !== l && boxesOverlap(box, mb) && l.text < m.text) out.push(`"${l.text}" overlaps "${m.text}"`);
  }
  // The cut button covers no line or label.
  for (const s of lines) if (segHitsBox(s.a, s.b, g.cutButton)) out.push(`${s.cls} line under the cut button`);
  for (const b of g.bands.filter(vis)) if (polyEdges(b.points).some(([a, c]) => segHitsBox(a, c, g.cutButton))) out.push("band under the cut button");
  return [...new Set(out)];
}

const scenes: [string, Run][] = [["canonical", CANONICAL], ["canonical medium", CANONICAL], ...LATE_CHOICES.map((c) => [`late ${c.id}`, runForChoice(c)] as [string, Run])];
/** The late-report stills use their own column-sized layout (see LATE_LAYOUT); the canonical run uses the stage defaults. */
const opts = (name: string, o: "wide" | "tall") => (o === "tall" ? {} : name.startsWith("late") ? LATE_LAYOUT : name === "canonical medium" ? STAGE_MEDIUM : {});
for (const o of ["wide", "tall"] as const) {
  describe(`trace collisions, ${o}`, () => {
    for (const [name, run] of scenes) {
      const g = layout({ o, run, ...opts(name, o) });
      it(`${name}: whole run at rest`, () => expect(collisions(g, Infinity)).toEqual([]));
      if (name.startsWith("canonical")) {
        MOMENTS.forEach((m, i) => it(`${name}: step ${i + 1} (${m.title}) with its now line`, () => expect(collisions(g, g.stepNow[i]!, g.toAxis(g.stepNow[i]!))).toEqual([])));
        it(`${name}: every now line stays before the next moment`, () => g.stepNow.forEach((t, i) => { expect(t).toBeGreaterThanOrEqual(MOMENTS[i]!.now); if (MOMENTS[i + 1]) expect(t).toBeLessThan(MOMENTS[i + 1]!.now); }));
        it(`${name}: no step shows an event of a later step`, () => g.stepNow.forEach((t, i) => { const next = run.notches.find((n) => n.t > MOMENTS[i]!.now); if (next) expect(t, `step ${i + 1}`).toBeLessThan(next.t); }));
      }
    }
    it("figure text is at least 13 units before scaling (wide renders at 0.89 or more)", () => {
      const g = layout({ o, run: CANONICAL });
      for (const l of g.labels) expect(l.size, l.text).toBeGreaterThanOrEqual(o === "wide" ? 15 : 13);
    });
  });
}

/** The home page's phone stills for "Move the late report" draw the tall trace without the cut button (late-report.tsx). */
describe("trace collisions, tall late-report stills without the cut button", () => {
  for (const c of LATE_CHOICES) {
    it(`late ${c.id}: whole run at rest`, () => expect(collisions(layout({ o: "tall", run: runForChoice(c), cutButton: false }), Infinity)).toEqual([]));
  }
});

/** Phones under 390 px: the narrow tall stage at every step, and its late-report stills. */
describe("trace collisions, tall narrow (320 units)", () => {
  const g = layout({ o: "tall", run: CANONICAL, ...TALL_NARROW });
  it("canonical: whole run at rest", () => expect(collisions(g, Infinity)).toEqual([]));
  MOMENTS.forEach((m, i) => it(`canonical: step ${i + 1} (${m.title}) with its now line`, () => expect(collisions(g, g.stepNow[i]!, g.toAxis(g.stepNow[i]!))).toEqual([])));
  for (const c of LATE_CHOICES) it(`late ${c.id}: whole run at rest`, () => expect(collisions(layout({ o: "tall", run: runForChoice(c), cutButton: false, ...TALL_NARROW }), Infinity)).toEqual([]));
});

it("the 1440-unit stage keeps the note on worker A's dashed line (it is dropped only where no place is clear)", () => {
  expect(layout({ o: "wide", run: CANONICAL }).labels.map((l) => l.text)).toContain("may still be running; the engine cannot know");
});

/** Reliability field-guide stills (tall, both widths) and the architecture stills (880-unit wide and tall). */
describe("trace collisions, failure cases and cancellation", () => {
  const scenes: [string, Run][] = [...FAILURES.map((f) => [f.id, f.run] as [string, Run]), ["cancellation", CANCEL_RUN]];
  for (const [name, run] of scenes) {
    for (const [lay, o] of [["tall", { o: "tall" as const }], ["tall narrow", { o: "tall" as const, ...TALL_NARROW }], ["wide 880", { o: "wide" as const, ...STAGE_MEDIUM }]] as const) {
      it(`${name}, ${lay}: whole run at rest`, () => expect(collisions(layout({ ...o, run, cutButton: false }), Infinity)).toEqual([]));
    }
  }
});
