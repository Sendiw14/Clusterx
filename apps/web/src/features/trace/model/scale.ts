import type { Run } from "./canonical";

/**
 * Piecewise time scale for scripted scenes. Time is linear (one rate) wherever a lease is current; only gaps with no
 * current lease may be widened or narrowed, and the stage then says gaps are not to scale.
 */
export interface Piece { from: number; to: number; px: number; leased: boolean }
export interface TimeScale { x: (t: number) => number; length: number; pieces: Piece[]; distorted: boolean }

export function buildScale(run: Run, opts: { pxPerSecond: number; gapPx: (seconds: number) => number; minTailPx?: number }): TimeScale {
  const cuts = new Set<number>([0, run.end]);
  for (const l of run.leases) { cuts.add(l.claimedAt); cuts.add(Math.min(l.endsAt, run.end)); }
  // Committed events and refusals also cut the axis, so a gap with no lease can widen between close events.
  for (const n of run.notches) cuts.add(n.t);
  for (const r of run.rejections) cuts.add(r.t);
  for (const l of run.leases) if (l.cap) cuts.add(l.cap.at);
  for (const o of run.outages ?? []) { cuts.add(o.from); cuts.add(o.to); }
  const ts = [...cuts].filter((t) => t >= 0 && t <= run.end).sort((a, b) => a - b);
  const pieces: Piece[] = [];
  let distorted = false;
  for (let i = 0; i < ts.length - 1; i++) {
    const from = ts[i]!, to = ts[i + 1]!, mid = (from + to) / 2;
    const leased = run.leases.some((l) => mid >= l.claimedAt && mid < l.endsAt);
    const linear = (to - from) * opts.pxPerSecond;
    const last = i === ts.length - 2;
    const px = leased ? linear : Math.max(opts.gapPx(to - from), last ? opts.minTailPx ?? 0 : 0);
    if (!leased && Math.abs(px - linear) > 0.5) distorted = true;
    pieces.push({ from, to, px, leased });
  }
  const starts: number[] = [];
  let acc = 0;
  for (const p of pieces) { starts.push(acc); acc += p.px; }
  const x = (t: number) => {
    const c = Math.min(Math.max(t, 0), run.end);
    const i = pieces.findIndex((p) => c >= p.from && c <= p.to);
    const p = pieces[i]!;
    return Math.round((starts[i]! + (p.to === p.from ? 0 : ((c - p.from) / (p.to - p.from)) * p.px)) * 10) / 10;
  };
  return { x, length: acc, pieces, distorted };
}
