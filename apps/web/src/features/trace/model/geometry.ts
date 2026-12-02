import { LANES, LEASE_S, MOMENTS, leaseLeft, type LaneId, type Run } from "./canonical";
import { boxesOverlap, polyHitsBox, segHitsBox } from "./collide";
import { labelBox } from "./text-box";
import { buildScale, type TimeScale } from "./scale";

/**
 * Positions every mark of a scripted run for one orientation. Pure: the SVG renderer draws these, and tests check
 * them (one lease at a time, no line through text). `u` is the time axis, `v` the lane axis.
 *   wide: x = x0 + u, y = lane;   tall: x = lane, y = y0 + u.
 */
export type Orientation = "wide" | "tall";
export interface Pt { x: number; y: number }
export interface Box { x: number; y: number; w: number; h: number }
export interface Label { x: number; y: number; text: string; anchor: "start" | "middle" | "end"; cls: string; t: number; size: number; mono?: boolean }
export interface Seg { a: Pt; b: Pt; t: number; until?: number; cls: string }
export interface Geometry {
  o: Orientation;
  width: number;
  height: number;
  scale: TimeScale;
  lanes: { id: LaneId; name: string; at: number }[];
  /** Lane line endpoints extend far past the stage so lanes run off both edges. */
  laneLines: Seg[];
  segs: Seg[];
  bands: { points: string; t: number; until: number; lane: LaneId }[];
  squares: { x: number; y: number; s: number; t: number }[];
  dots: { x: number; y: number; r: number; t: number; cls: string }[];
  fences: { lines: Seg[]; hatch: string; t: number; box: Box }[];
  /** A lane that is down: a paper gap over its line (outages). */
  gaps: { box: Box; t: number }[];
  labels: Label[];
  /** Where "Cut off worker A" sits: beside A's lane at the cut point, covering nothing. */
  cutButton: Box;
  /** The "now" line runs across all lanes at this time-axis position. */
  nowSpan: [number, number];
  toAxis: (t: number) => number;
  distorted: boolean;
  /** Where each step's "now" line sits (seconds): its moment, moved forward until the line crosses no text or button. */
  stepNow: number[];
}

const BAND = 38; // lease band height at full lease, in user units

export interface GeometryOptions { o: Orientation; run: Run; pxPerSecond?: number; origin?: number; width?: number; /** Room after the last cut (late-report stills keep space for the answer label). */ minTailPx?: number; /** Stills without the story controls draw no cut button. */ cutButton?: boolean }
/** Layout of the "Move the late report" stills (a column, not the full stage). */
export const LATE_LAYOUT = { pxPerSecond: 9, origin: 120, width: 880, minTailPx: 150, cutButton: false } as const;

/** The wide stage from 768 to 1279 px: fewer units, so figure text renders at 13 px or more (880 units at 768 px is 0.87);
 * the trace starts 200 units in, right of the lane names in the gutter. */
/** The tall stage under 390 px: 320 units, drawn at 1:1 from a 320 px window (the plot then uses the full width). */
export const TALL_NARROW = { width: 320 } as const;

export const STAGE_MEDIUM = { width: 880, origin: 200, pxPerSecond: 7.75 } as const;

/** Wide stages keep this band above the lanes clear: the engine's answer appears there at verdict size. */
export const VERDICT_BAND = 124;

export function layout({ o, run, ...over }: GeometryOptions): Geometry {
  const wide = o === "wide";
  const k = over.pxPerSecond ?? (wide ? 20 : 5.5);
  const scale = buildScale(run, wide
    ? { pxPerSecond: k, gapPx: (s) => Math.min(140 * (k / 20), Math.max(36, s * k)), minTailPx: over.minTailPx }
    : { pxPerSecond: k, gapPx: (s) => Math.min(50, Math.max(34, s * k)) });
  // Lane positions on the lane axis.
  const width = over.width ?? (wide ? 1440 : 358);
  // Tall traces under 358 units (phones under 390 px) pull the lanes in; A to B stays wide enough for a code label.
  const laneAt: Record<LaneId, number> = wide ? { db: 164, coord: 242, a: 332, b: 422 } : width < 358 ? { db: 36, coord: 100, a: 164, b: 306 } : { db: 34, coord: 112, a: 196, b: 322 };
  // Narrow tall stages set their lane names in two staggered rows, so the trace starts lower.
  const origin = over.origin ?? (wide ? 230 : width < 358 ? 46 : 30);
  // Tall: names row above, 14 units below; the whole stage fits one phone screen with its controls (brief section 5).
  const height = wide ? 462 : Math.round(origin + scale.length + 14);
  const U = (t: number) => origin + scale.x(t);
  const P = (t: number, lane: LaneId, off = 0): Pt => (wide ? { x: U(t), y: laneAt[lane] + off } : { x: laneAt[lane] + off, y: U(t) });
  // Perpendicular offset helpers: "up" is the band side (wide: above the lane; tall: left of it).
  const UP = -1;
  const g: Geometry = {
    o, width, height, scale, distorted: scale.distorted, toAxis: U,
    lanes: LANES.filter((l) => l.id !== "b" || run.leases.some((x) => x.lane === "b") || run.heartbeats.some((h) => h.lane === "b")).map((l) => ({ ...l, at: laneAt[l.id] })),
    laneLines: [], segs: [], bands: [], squares: [], dots: [], fences: [], gaps: [], labels: [],
    cutButton: { x: 0, y: 0, w: 0, h: 0 },
    stepNow: [],
    // Wide: the now line starts just above the record lane, below the version labels, so it never cuts through them.
    nowSpan: [laneAt.db - (wide ? 8 : 22), laneAt.b + (wide ? 24 : 22)],
  };
  type Cand = { x: number; y: number; anchor: Label["anchor"]; text?: string };
  const wants: { text: string; size: number; mono?: boolean; cls: string; t: number; cands: Cand[]; optional?: boolean }[] = [];
  const want = (text: string, cls: string, t: number, cands: Cand[], mono = false, optional = false) => wants.push({ text, cls, t, cands, mono, optional, size: wide ? 15 : 13 });
  const split = (text: string, cands: Cand[]): Cand[] => (text.includes("_") && text.length > 13 ? cands.map((c) => ({ ...c, text: text.replace("_", "_\n") })) : []);
  const far = 4000;
  for (const l of g.lanes) {
    g.laneLines.push(wide
      ? { a: { x: -far, y: l.at }, b: { x: width + far, y: l.at }, t: 0, cls: "lane" }
      : { a: { x: l.at, y: wide ? 0 : origin - 12 }, b: { x: l.at, y: height + far }, t: 0, cls: "lane" });
  }

  // Record notches with their versions; labels sit above the record lane (wide) or left of it (tall), stacking when close.
  for (const n of run.notches) {
    const p = P(n.t, "db");
    g.segs.push(wide ? { a: { x: p.x, y: p.y - 9 }, b: { x: p.x, y: p.y + 9 }, t: n.t, cls: "notch" } : { a: { x: p.x - 9, y: p.y }, b: { x: p.x + 9, y: p.y }, t: n.t, cls: "notch" });
    want(`v${n.v}`, "ver", n.t, wide
      ? [{ x: p.x, y: p.y - 16, anchor: "middle" }, { x: p.x, y: p.y - 36, anchor: "middle" }, { x: p.x, y: p.y - 56, anchor: "middle" }]
      // A claim is where the next "now" line lands, so its label sits on the earlier side of the notch.
      : (n.event === "claimed"
        ? [{ x: p.x - 12, y: p.y - 9, anchor: "end" }, { x: p.x - 12, y: p.y + 5, anchor: "end" }, { x: p.x - 12, y: p.y + 19, anchor: "end" }]
        : [{ x: p.x - 12, y: p.y + 5, anchor: "end" }, { x: p.x - 12, y: p.y - 9, anchor: "end" }, { x: p.x - 12, y: p.y + 19, anchor: "end" }]) as Cand[], true);
    // The coordinator writes each committed event.
    g.segs.push({ a: P(n.t, "coord"), b: P(n.t, "db", wide ? 9 : 9), t: n.t, cls: "link" });
    g.dots.push({ ...P(n.t, "coord"), r: 3.5, t: n.t, cls: "call" });
  }
  // Backoff: a dotted segment on the record lane while the job waits.
  for (const b of run.backoff) g.segs.push({ a: P(b.from, "db", wide ? 14 : 14), b: P(b.to, "db", wide ? 14 : 14), t: b.from, until: b.to, cls: "backoff" });

  // Worker calls reach the coordinator; a worker's connector never touches the PostgreSQL lane.
  for (const c of run.calls) {
    if (c.kind === "report" && run.rejections.some((r) => r.t === c.t && r.lane === c.lane)) continue;
    g.segs.push({ a: P(c.t, c.lane), b: P(c.t, "coord"), t: c.t, cls: "link" });
    g.dots.push({ ...P(c.t, "coord"), r: 3.5, t: c.t, cls: "call" });
  }

  // Leases: the band (time left), the thick stroke (who holds the lease), and the end cap.
  for (const l of run.leases) {
    // Band corners: each claim or renewal raises it to full (or to the cap); a cancel request drops it to the cap.
    const raises = [l.claimedAt, ...l.renewals].filter((r) => r < l.endsAt);
    const knees = [...raises, ...(l.cap && l.cap.at < l.endsAt ? [l.cap.at] : [])].sort((a, b) => a - b);
    const pts: Pt[] = [P(l.claimedAt, l.lane)];
    const h = (t: number) => UP * BAND * (leaseLeft(l, t) / LEASE_S);
    knees.forEach((r, i) => {
      const next = knees[i + 1] ?? l.endsAt;
      pts.push(P(r, l.lane, h(r)));
      pts.push(P(next, l.lane, h(next - 1e-6)));
    });
    pts.push(P(l.endsAt, l.lane));
    g.bands.push({ points: pts.map((p) => `${p.x},${p.y}`).join(" "), t: l.claimedAt, until: l.endsAt, lane: l.lane });
    g.segs.push({ a: P(l.claimedAt, l.lane), b: P(l.endsAt, l.lane), t: l.claimedAt, until: l.endsAt, cls: "lease" });
    const end = P(l.endsAt, l.lane);
    if (l.end === "succeeded") g.squares.push({ x: end.x - 6, y: end.y - 6, s: 12, t: l.endsAt });
    if (l.end === "failed") {
      g.segs.push({ a: { x: end.x - 6, y: end.y - 6 }, b: { x: end.x + 6, y: end.y + 6 }, t: l.endsAt, cls: "cap-x" }, { a: { x: end.x + 6, y: end.y - 6 }, b: { x: end.x - 6, y: end.y + 6 }, t: l.endsAt, cls: "cap-x" });
    }
    if (l.end === "canceled") {
      g.dots.push({ x: end.x, y: end.y, r: 6, t: l.endsAt, cls: "cap-o" });
      g.segs.push({ a: { x: end.x - 4, y: end.y + 4 }, b: { x: end.x + 4, y: end.y - 4 }, t: l.endsAt, cls: "cap-os" });
    }
    if (l.end === "failed" || l.end === "canceled") {
      want(l.end, "cap-l", l.endsAt, wide
        ? [{ x: end.x + 12, y: end.y - 14, anchor: "start" }, { x: end.x - 10, y: end.y - BAND - 8, anchor: "end" }, { x: end.x + 12, y: end.y + 22, anchor: "start" }, { x: end.x - 10, y: end.y + 40, anchor: "end" }]
        : [{ x: end.x + 14, y: end.y + 18, anchor: "start" }, { x: end.x - 14, y: end.y + 18, anchor: "end" }, { x: end.x + 14, y: end.y + 34, anchor: "start" }]);
    }
    if (l.end === "expired") {
      g.segs.push(wide ? { a: { x: end.x, y: end.y - 12 }, b: { x: end.x + 6, y: end.y + 12 }, t: l.endsAt, cls: "cut" } : { a: { x: end.x - 12, y: end.y }, b: { x: end.x + 12, y: end.y + 6 }, t: l.endsAt, cls: "cut" });
      want(wide ? "lease expired" : "expired", "cap-l", l.endsAt, wide
        ? [{ x: end.x - 8, y: end.y - BAND - 8, anchor: "end" }, { x: end.x - 8, y: end.y - 14, anchor: "end" }, { x: end.x + 12, y: end.y - 14, anchor: "start" }, { x: end.x - 8, y: end.y + 40, anchor: "end" }]
        : [{ x: end.x - 16, y: end.y + 4, anchor: "end" }, { x: end.x - 16, y: end.y + 18, anchor: "end" }, { x: end.x + 16, y: end.y + 18, anchor: "start" }]);
    }
    const start = P(l.claimedAt, l.lane);
    want(wide ? `attempt ${l.attempt}, lease generation ${l.generation}` : `gen ${l.generation}`, "meta", l.claimedAt, wide
      ? [{ x: start.x + 6, y: start.y - BAND - 10, anchor: "start" }, { x: start.x - 8, y: start.y + 30, anchor: "end" }, { x: start.x + 8, y: start.y + 30, anchor: "start" }, { x: start.x - 8, y: start.y - BAND - 10, anchor: "end" },
        // Narrow layouts: the same fact, shorter.
        { x: start.x + 6, y: start.y - BAND - 10, anchor: "start", text: `attempt ${l.attempt}, gen ${l.generation}` }, { x: start.x - 8, y: start.y + 30, anchor: "end", text: `attempt ${l.attempt}, gen ${l.generation}` }]
      : [{ x: start.x + 14, y: start.y + 18, anchor: "start" }, { x: start.x + 14, y: start.y + 34, anchor: "start" }, { x: start.x - 14, y: start.y + 18, anchor: "end" },
        // The last lane sits near the right edge: left of it, below or above the claim.
        { x: start.x - 14, y: start.y + 34, anchor: "end" }, { x: start.x - 14, y: start.y + 50, anchor: "end" }, { x: start.x - 14, y: start.y - 8, anchor: "end" }]);
  }

  // Heartbeats: small separate ticks on the far side of the lane; they never touch the band.
  for (const h of run.heartbeats) {
    const p = P(h.t, h.lane);
    g.segs.push(wide ? { a: { x: p.x, y: p.y + 5 }, b: { x: p.x, y: p.y + 11 }, t: h.t, cls: "hb" } : { a: { x: p.x + 5, y: p.y }, b: { x: p.x + 11, y: p.y }, t: h.t, cls: "hb" });
  }

  // Unfenced work: a thinner dashed line, offset from the lane, while the worker may still be running without a lease.
  for (const w of run.unfenced) {
    g.segs.push({ a: P(w.from, w.lane, wide ? 18 : -14), b: P(w.to, w.lane, wide ? 18 : -14), t: w.from, until: w.to, cls: "unfenced" });
    if (wide) {
      const ts = Array.from({ length: Math.max(1, Math.floor((w.to - w.from) / 1.5)) }, (_, i) => w.from + 9 + i * 1.5).filter((t) => t < w.to);
      const at = (t: number, text?: string) => ({ x: U(t), y: laneAt[w.lane] + 40, anchor: "start" as const, text });
      // Narrow stages: the same fact, shorter, after the cut button.
      // Optional: where no place is clear (the 880-unit stage), the step text carries this fact and the dashed line stays.
      want("may still be running; the engine cannot know", "note", w.from, [...ts.map((t) => at(t)), ...ts.map((t) => at(t, "may still be running"))], false, true);
    }
  }

  // Outages: the lane is down, so its line breaks; nothing reaches it until it returns.
  for (const o of run.outages ?? []) {
    const a2 = P(o.from, o.lane), b2 = P(o.to, o.lane);
    const box: Box = wide ? { x: a2.x, y: a2.y - 4, w: b2.x - a2.x, h: 8 } : { x: a2.x - 4, y: a2.y, w: 8, h: b2.y - a2.y };
    g.gaps.push({ box, t: o.from });
    want(o.label, "note", o.from, wide
      ? [{ x: (a2.x + b2.x) / 2, y: a2.y - 12, anchor: "middle" }, { x: (a2.x + b2.x) / 2, y: a2.y + 24, anchor: "middle" }, { x: a2.x, y: a2.y - 12, anchor: "start" }, { x: b2.x, y: a2.y + 24, anchor: "end" }]
      : [{ x: a2.x + 10, y: a2.y + 18, anchor: "start" }, { x: a2.x - 10, y: a2.y + 18, anchor: "end" }, { x: a2.x + 10, y: b2.y - 4, anchor: "start" },
        { x: a2.x + 10, y: a2.y + 18, anchor: "start", text: "down" }, { x: a2.x + 10, y: b2.y - 4, anchor: "start", text: "down" }]);
  }

  // Rejections: the report rises toward the coordinator and stops at a fence, labeled with its code.
  for (const r of run.rejections) {
    const from = P(r.t, r.lane);
    const coord = P(r.t, "coord");
    const mid = wide ? (from.y + coord.y) / 2 + 6 : (from.x + coord.x) / 2 + 6;
    const stop: Pt = wide ? { x: from.x, y: mid } : { x: mid, y: from.y };
    g.segs.push({ a: from, b: stop, t: r.t, cls: "report" });
    const bars: Seg[] = wide
      ? [{ a: { x: stop.x - 20, y: stop.y }, b: { x: stop.x + 20, y: stop.y }, t: r.t, cls: "fence" }, { a: { x: stop.x - 20, y: stop.y - 9 }, b: { x: stop.x + 20, y: stop.y - 9 }, t: r.t, cls: "fence" }]
      : [{ a: { x: stop.x, y: stop.y - 16 }, b: { x: stop.x, y: stop.y + 16 }, t: r.t, cls: "fence" }, { a: { x: stop.x - 9, y: stop.y - 16 }, b: { x: stop.x - 9, y: stop.y + 16 }, t: r.t, cls: "fence" }];
    const box: Box = wide ? { x: stop.x - 20, y: stop.y - 9, w: 40, h: 9 } : { x: stop.x - 9, y: stop.y - 16, w: 9, h: 32 };
    g.fences.push({ lines: bars, hatch: Array.from({ length: Math.floor((wide ? box.w : box.h) / 6) }, (_, i) => wide ? `M${box.x + i * 6} ${box.y + box.h}l${box.h} ${-box.h}` : `M${box.x} ${box.y + i * 6 + box.w}l${box.w} ${-box.w}`).join(""), t: r.t, box });
    want(r.code, "code", r.t, ((wide
      ? [{ x: stop.x + 26, y: stop.y - 16, anchor: "start" }, { x: stop.x - 26, y: stop.y - 16, anchor: "end" }, { x: stop.x + 4, y: stop.y - 16, anchor: "start" }, { x: stop.x + 10, y: stop.y + 22, anchor: "start" }, { x: stop.x - 10, y: stop.y + 22, anchor: "end" }]
      // Tall: lanes are 84 px apart, so the code sits in the open space right of the worker's lane.
      : [{ x: laneAt[r.lane] + 14, y: stop.y + 5, anchor: "start" }, { x: laneAt[r.lane] + 14, y: stop.y + 21, anchor: "start" }, { x: laneAt[r.lane] + 14, y: stop.y - 11, anchor: "start" }]) as Cand[]
    ).concat(split(r.code, wide
      // Long codes break after their first underscore (the text stays exact): two short lines fit where one long one cannot.
      ? [{ x: stop.x + 26, y: stop.y - 30, anchor: "start" }, { x: stop.x - 26, y: stop.y - 30, anchor: "end" }, { x: stop.x + 10, y: stop.y + 22, anchor: "start" }, { x: stop.x - 10, y: stop.y + 22, anchor: "end" }, { x: stop.x + 26, y: stop.y - 4, anchor: "start" }]
      : [{ x: laneAt[r.lane] + 14, y: stop.y - 4, anchor: "start" }, { x: laneAt[r.lane] + 14, y: stop.y + 12, anchor: "start" }, { x: laneAt[r.lane] + 14, y: stop.y - 24, anchor: "start" }])), true);
  }

  // "Cut off worker A": beside A's lane at the cut point, clear of the dashed line and every label.
  const cut = P(run.cutAt, "a");
  g.cutButton = over.cutButton === false ? { x: -9999, y: -9999, w: 0, h: 0 }
    // The button keeps its label on one line at every scale: a narrower stage gets more units for it.
    : wide ? (width < 1200 ? { x: cut.x + 6, y: cut.y + 28, w: 188, h: 46 } : { x: cut.x - 4, y: cut.y + 28, w: 156, h: 40 }) : { x: cut.x + 16, y: cut.y + 10, w: laneAt.b - laneAt.a - 34, h: 48 };

  // Labels: the first candidate that crosses no line, band, cap, fence, button or placed label, inside the stage.
  const lines = [...g.laneLines, ...g.segs, ...g.fences.flatMap((f) => f.lines)];
  const free = (b: Box) =>
    b.x >= 4 && b.x + b.w <= width - 4 &&
    !lines.some((s) => segHitsBox(s.a, s.b, b)) &&
    !g.bands.some((x) => polyHitsBox(x.points, b)) &&
    !g.squares.some((q) => boxesOverlap({ x: q.x, y: q.y, w: q.s, h: q.s }, b)) &&
    !g.fences.some((f) => boxesOverlap(f.box, b)) &&
    !boxesOverlap(g.cutButton, b) &&
    !g.labels.some((l) => boxesOverlap(labelBox(l, 2), b));
  // An optional label must also leave each later moment's start clear, so that moment's now line has a place.
  const clearOfMoments = (b: Box, t: number) => !MOMENTS.some((m) => {
    if (m.now < t || m.now > run.end) return false;
    const u = U(m.now);
    return wide ? u >= b.x - 3 && u <= b.x + b.w + 3 : u >= b.y - 3 && u <= b.y + b.h + 3;
  });
  // The engine's answer is placed first: the other labels make room for it.
  for (const w of [...wants.filter((x) => x.cls === "code"), ...wants.filter((x) => x.cls !== "code")]) {
    const make = (c: Cand): Label => ({ x: c.x, y: c.y, anchor: c.anchor, text: c.text ?? w.text, cls: w.cls, t: w.t, size: w.size, mono: w.mono });
    const ok = (c: Cand) => free(labelBox(make(c), 2)) && (!w.optional || clearOfMoments(labelBox(make(c), 2), w.t));
    const pick = w.cands.find(ok) ?? (w.optional ? undefined : w.cands[0]!);
    if (pick) g.labels.push(make(pick));
  }

  // Each step's now line: start at its moment and move forward (never past the next moment) until it is clear.
  const nowLine = (t: number): Seg => {
    const u = U(t), [a, b] = g.nowSpan;
    return wide ? { a: { x: u, y: a }, b: { x: u, y: b }, t, cls: "now" } : { a: { x: a, y: u }, b: { x: b, y: u }, t, cls: "now" };
  };
  const clear = (t: number) => {
    const n = nowLine(t);
    // One unit more than the label padding: the line must clear text by a visible gap, not touch its box.
    return !segHitsBox(n.a, n.b, g.cutButton) && !g.labels.filter((l) => l.t <= t).some((l) => segHitsBox(n.a, n.b, labelBox(l, 3)));
  };
  g.stepNow = MOMENTS.map((m, i) => {
    // Never past the next moment, nor past the next recorded event (that belongs to a later step).
    const nextEvent = run.notches.find((n) => n.t > m.now)?.t ?? Infinity;
    const limit = Math.min(MOMENTS[i + 1]?.now ?? run.end, run.end, nextEvent);
    for (let t = m.now; t < limit; t += 0.1) if (clear(t)) return Math.round(t * 10) / 10;
    return m.now;
  });
  return g;
}
