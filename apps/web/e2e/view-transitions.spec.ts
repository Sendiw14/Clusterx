import { expect, test, type Page } from "@playwright/test";

/**
 * P1 view transitions: record which pseudo-elements each transition animates (a page-side wrapper around
 * document.startViewTransition). Public routes only, so this runs under both Playwright configs.
 */
async function recordVT(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __vt: string[][] };
    w.__vt = [];
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = ((a: Parameters<typeof start>[0]) => {
      const t = start(a);
      t.ready.then(() => w.__vt.push(document.getAnimations().map((x) => (x.effect as KeyframeEffect).pseudoElement ?? "").filter(Boolean)), () => w.__vt.push(["skipped"]));
      return t;
    }) as typeof document.startViewTransition;
  });
}
const vts = (page: Page) => page.evaluate(() => (window as unknown as { __vt: string[][] }).__vt);

test("docs: a hub entry carries into the page title; the root is a cut; focus goes to main", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/docs", { waitUntil: "networkidle" });
  await recordVT(page);
  await page.locator(".hub-list a[href='/docs/quickstart']").click();
  await page.waitForURL("**/docs/quickstart");
  await expect.poll(() => vts(page)).toHaveLength(1);
  const first = (await vts(page))[0]!;
  expect(first).toContain("::view-transition-group(doc-quickstart)");
  expect(first.filter((p) => /::view-transition-(old|new)\(root\)/.test(p)), "no crossfade of the page itself").toEqual([]);
  await expect(page.locator("main")).toBeFocused();
  // Step links stay cuts: the directional Step transition was cut in M8 (transitionTypes started no transition here).
});

test("reduced motion: transitions take no time", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto("/docs", { waitUntil: "networkidle" });
  const durations = await page.evaluate(async () => {
    const out: number[] = [];
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = ((a: Parameters<typeof start>[0]) => { const t = start(a); t.ready.then(() => document.getAnimations().forEach((x) => out.push(Number(x.effect!.getTiming().duration) || 0))); return t; }) as typeof document.startViewTransition;
    (document.querySelector(".hub-list a[href='/docs/quickstart']") as HTMLAnchorElement).click();
    await new Promise((r) => setTimeout(r, 1500));
    return out;
  });
  expect(durations.length).toBeGreaterThan(0);
  expect(Math.max(...durations)).toBe(0);
  await ctx.close();
});

test("demo: a screen change is a short crossfade inside the stage, with the header still", async ({ page }) => {
  await page.goto("/demo", { waitUntil: "networkidle" });
  await recordVT(page);
  await page.getByRole("group", { name: "Demo screen" }).getByRole("button", { name: "Jobs" }).click();
  await expect.poll(() => vts(page)).toHaveLength(1);
  const pseudo = (await vts(page))[0]!;
  expect(pseudo.some((p) => /::view-transition-(old|new)\(/.test(p))).toBe(true);
  expect(pseudo.filter((p) => p.includes("site-header") && !p.startsWith("::view-transition-group"))).toEqual([]);
});
