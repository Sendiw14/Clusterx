import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/** Design-system guards (redesign brief section 4): raw color values and glyph coverage. */
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const walk = (dir: string, ext: RegExp): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return f === "__tests__" || f === "node_modules" ? [] : walk(p, ext);
    return ext.test(f) ? [p] : [];
  });

describe("no raw color values outside tokens.css", () => {
  // Allowed: the token source; global-error (must work without app styles); the viewport theme color, which Next needs
  // as a literal; the app icon files, which browsers read without CSS.
  const ALLOW = new Set(["packages/ui/tokens/tokens.css", "packages/ui/tokens/theme.generated.css", "apps/web/src/app/global-error.tsx", "apps/web/src/app/layout.tsx"]);
  const files = [...walk(join(ROOT, "apps/web/src"), /\.(tsx?|css)$/), ...walk(join(ROOT, "packages/ui/src"), /\.(tsx?|css)$/)];
  it.each(files.map((f) => relative(ROOT, f)).filter((f) => !ALLOW.has(f)))("%s", (f) => {
    const text = readFileSync(join(ROOT, f), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, "");
    const hits = text.match(/#[0-9a-fA-F]{3,8}\b(?![\w-])|\brgba?\(\s*\d|\bhsla?\(\s*\d/g) ?? [];
    // Hex-looking anchors and HTML entities are not colors.
    expect(hits.filter((h) => !/^#(?:[0-9]+)$/.test(h))).toEqual([]);
  });
});

describe("glyph coverage of site and docs text", () => {
  const cov = JSON.parse(readFileSync(join(ROOT, "docs/design/tools/font-coverage.json"), "utf8")) as { archivo: number[]; martian: number[] };
  const both = new Set([...cov.archivo].filter((c) => cov.martian.includes(c)));
  const FORMAT = new Set([0x200b, 0xfe0f]); // format characters draw no glyph
  // api/openapi.yaml is outside the web lane: its U+21D2, U+2192 and U+2229 render in a system fallback on /docs/api (ADR-0007).
  const OPENAPI_ALLOW = new Set([0x21d2, 0x2192, 0x2229]);
  const sources = [...walk(join(ROOT, "apps/web/content"), /\.md$/), ...walk(join(ROOT, "apps/web/src"), /\.tsx?$/)];
  it.each(sources.map((f) => relative(ROOT, f)))("%s uses only shipped glyphs", (f) => {
    const missing = [...new Set([...readFileSync(join(ROOT, f), "utf8")].map((c) => c.codePointAt(0)!))]
      .filter((c) => c > 126 && !FORMAT.has(c) && !both.has(c)).map((c) => `U+${c.toString(16).toUpperCase()}`);
    expect(missing).toEqual([]);
  });
  it("api/openapi.yaml needs no glyph beyond the recorded fallback set", () => {
    const missing = [...new Set([...readFileSync(join(ROOT, "api/openapi.yaml"), "utf8")].map((c) => c.codePointAt(0)!))]
      .filter((c) => c > 126 && !FORMAT.has(c) && !both.has(c) && !OPENAPI_ALLOW.has(c));
    expect(missing).toEqual([]);
  });
});
