import type { Box, Pt } from "./geometry";

/** Geometry predicates shared by the layout (label placement) and the collision tests. */
export function segHitsBox(a: Pt, b: Pt, box: Box): boolean {
  // Liang-Barsky clip of segment a-b against the box.
  let t0 = 0, t1 = 1;
  const dx = b.x - a.x, dy = b.y - a.y;
  for (const [p, q] of [[-dx, a.x - box.x], [dx, box.x + box.w - a.x], [-dy, a.y - box.y], [dy, box.y + box.h - a.y]] as const) {
    if (p === 0) { if (q < 0) return false; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return t0 < t1;
}
export const boxesOverlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export function polyEdges(points: string): [Pt, Pt][] {
  const p = points.split(" ").map((s) => { const [x, y] = s.split(",").map(Number); return { x: x!, y: y! }; });
  return p.map((q, i) => [q, p[(i + 1) % p.length]!] as [Pt, Pt]);
}
export const polyHitsBox = (points: string, box: Box) => polyEdges(points).some(([a, b]) => segHitsBox(a, b, box));
