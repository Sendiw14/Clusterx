import { test } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Opt-in performance capture (redesign brief section 9): REDESIGN_PERF=<label> writes LCP, CLS, long-task total, script
 * and font bytes for the home page to docs/design/evidence/redesign/perf-<label>.json. A stand-in for Lighthouse, which
 * needs a download the owner has not approved; it measures in Chromium only, with 4x CPU slowdown, from a cold cache.
 */
const label = process.env.REDESIGN_PERF;
test.skip(!label, "set REDESIGN_PERF=<label> to capture");

const VIEWS = [
  { name: "1440x789", width: 1440, height: 789 },
  { name: "390x664", width: 390, height: 664, mobile: true },
];

test("home performance capture", async ({ browser }) => {
  const out: Record<string, unknown> = { label, url: "/", runs: 3, cpuSlowdown: 4 };
  for (const v of VIEWS) {
    type Sample = { lcpMs: number; cls: number; longTaskMs: number; htmlBytes: number; scriptBytes: number; fontBytes: number; cssBytes: number };
    const samples: Sample[] = [];
    for (let i = 0; i < 3; i++) {
      const ctx = await browser.newContext({ viewport: { width: v.width, height: v.height }, isMobile: v.mobile, hasTouch: v.mobile });
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await page.addInitScript(() => {
        const w = window as unknown as { __perf: { lcp: number; cls: number; long: number } };
        w.__perf = { lcp: 0, cls: 0, long: 0 };
        new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__perf.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
        new PerformanceObserver((l) => { for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) w.__perf.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
        new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__perf.long += Math.max(0, e.duration - 50); }).observe({ type: "longtask", buffered: true });
      });
      await page.goto("/", { waitUntil: "load" });
      await page.waitForTimeout(3000); // the opening and any late shifts settle
      const m = await page.evaluate(() => {
        const w = window as unknown as { __perf: { lcp: number; cls: number; long: number } };
        const res = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
        const sum = (f: (r: PerformanceResourceTiming) => boolean) => res.filter(f).reduce((s, r) => s + r.encodedBodySize, 0);
        const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
        return { lcpMs: Math.round(w.__perf.lcp), cls: Number(w.__perf.cls.toFixed(4)), longTaskMs: Math.round(w.__perf.long), htmlBytes: nav.encodedBodySize, scriptBytes: sum((r) => r.initiatorType === "script"), fontBytes: sum((r) => /\.woff2$/.test(r.name)), cssBytes: sum((r) => /\.css$/.test(r.name)) };
      });
      samples.push(m);
      await ctx.close();
    }
    const med = (k: keyof Sample) => [...samples.map((s) => s[k])].sort((a, b) => a - b)[1];
    out[v.name] = { median: Object.fromEntries(Object.keys(samples[0]!).map((k) => [k, med(k as keyof Sample)])), samples };
  }
  const dir = join(dirname(fileURLToPath(import.meta.url)), "../../../docs/design/evidence/redesign");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `perf-${label}.json`), JSON.stringify(out, null, 2) + "\n");
});
