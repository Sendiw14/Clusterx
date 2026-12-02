import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

/**
 * Motion audit guard (brief: motion system): in the DOM only transform and opacity animate, plus short colour changes for
 * hover, focus, press and the changed-row highlight. No transition or keyframe may move a layout property, and nothing
 * uses `transition: all`. Zero-duration keyframes (the no-script reveal) are not motion and are allowed.
 */
const ROOTS = [resolve(__dirname, ".."), resolve(__dirname, "../../../../packages/ui/src")];
const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? (f === "node_modules" ? [] : files(p)) : p.endsWith(".css") ? [p] : []; });
const LAYOUT = /\b(top|left|right|bottom|width|height|inset[\w-]*|margin[\w-]*|padding[\w-]*|inline-size|block-size|min-[\w-]+|max-[\w-]+|font-size|line-height|grid[\w-]*|flex[\w-]*|gap)\b/;

describe("motion guards", () => {
  const css = ROOTS.flatMap(files).map((f) => [f, readFileSync(f, "utf8")] as const);
  it("no transition names a layout property or `all`", () => {
    const bad: string[] = [];
    for (const [f, t] of css) for (const m of t.matchAll(/transition(?:-property)?\s*:\s*([^;}]+)/g)) {
      const v = m[1]!;
      if (/\ball\b/.test(v) || v.split(",").some((part) => LAYOUT.test(part.trim().split(/\s+/)[0] ?? ""))) bad.push(`${f.split("/src/").pop()}: ${v.trim()}`);
    }
    expect(bad).toEqual([]);
  });
  it("keyframes move only transform, opacity, colours or visibility, unless they take no time", () => {
    const bad: string[] = [];
    for (const [f, t] of css) for (const m of t.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^}]*\})*)\s*\}/g)) {
      const props = [...m[2]!.matchAll(/([\w-]+)\s*:/g)].map((x) => x[1]!);
      const layout = props.filter((p) => LAYOUT.test(p) && p !== "translate");
      const zero = new RegExp(`animation[^;]*\\b${m[1]}\\b[^;]*\\b0s\\b`).test(t);
      if (layout.length && !zero) bad.push(`${f.split("/src/").pop()}: @keyframes ${m[1]} moves ${layout.join(", ")}`);
    }
    expect(bad).toEqual([]);
  });
});
