import metrics from "./text-metrics.json";
import type { Box, Label } from "./geometry";

/** Text boxes from the shipped fonts' advance widths (Archivo wdth 85 / wght 450, Martian Mono wdth 87), for collision checks. */
const M = metrics as Record<"sans" | "mono", Record<string, number>>;
export function textWidth(text: string, size: number, mono = false): number {
  const t = M[mono ? "mono" : "sans"];
  return [...text].reduce((w, c) => w + (t[c] ?? t._default!), 0) * size;
}
/** Line advance for labels that break onto a second line ("\n"), as a multiple of the size. */
export const LINE = 1.15;
export function labelBox(l: Label, pad = 0): Box {
  const lines = l.text.split("\n");
  const w = Math.max(...lines.map((t) => textWidth(t, l.size, l.mono)));
  const x = l.anchor === "start" ? l.x : l.anchor === "middle" ? l.x - w / 2 : l.x - w;
  // The fonts' own ascent and descent (what a browser reports as the text box): Archivo 0.88 and 0.21,
  // Martian Mono 1.0 and 0.2 of the size (globals.css fallback metrics, times their size-adjust).
  const [asc, desc] = l.mono ? [1.0, 0.22] : [0.88, 0.21]; // mono descent rounded up: browsers report about 0.23
  return { x: x - pad, y: l.y - asc * l.size - pad, w: w + 2 * pad, h: (asc + desc + (lines.length - 1) * LINE) * l.size + 2 * pad };
}
