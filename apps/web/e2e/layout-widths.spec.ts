import { expect, test, type Page } from "@playwright/test";
import { openConsole } from "./console";
import { CONSOLE_ROUTES, PUBLIC_ROUTES } from "./helpers";

/** RD-20: no page scrolls sideways and no HTML content is cut off at the window edge, on every route at all seven widths. Drawings are checked elsewhere (they bleed off the edge on purpose). */
const WIDTHS = [320, 360, 390, 768, 1024, 1440, 1920];
async function sweep(page: Page, routes: string[]) {
  const bad: string[] = [];
  for (const w of WIDTHS) for (const r of routes) {
    await page.setViewportSize({ width: w, height: 844 });
    await page.goto(r);
    await page.waitForLoadState("load");
    await expect(page.getByTestId("skeleton")).toHaveCount(0, { timeout: 15_000 });
    await page.evaluate(() => document.fonts.ready);
    const o = await page.evaluate(() => {
      const cw = document.documentElement.clientWidth;
      const scrolls = (e: Element) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(p).overflowX)) return true; return false; };
      const cut = [...document.querySelectorAll<HTMLElement>("body *")].filter((e) => e instanceof HTMLElement && !e.closest("svg") && !e.closest(".stage") && e.getClientRects().length > 0 && e.getBoundingClientRect().right > cw + 1 && !scrolls(e)).map((e) => `${e.tagName.toLowerCase()}.${e.className}`);
      return { sw: document.documentElement.scrollWidth, cw, cut: cut.slice(0, 3) };
    });
    if (o.sw > o.cw || o.cut.length) bad.push(`${r} at ${w}: page ${o.sw} in ${o.cw}; cut off: ${o.cut.join(", ")}`);
  }
  expect(bad).toEqual([]);
}
test("public routes fit every width", async ({ page }) => { test.setTimeout(300_000); await sweep(page, PUBLIC_ROUTES); });
test("console routes fit every width", async ({ page }) => { test.setTimeout(300_000); await openConsole(page, "operator", "/app"); await sweep(page, CONSOLE_ROUTES); });
test("the state board's caption sits below every box, and the demo badge holds its words", async ({ page }) => {
  for (const w of [1024, 1440]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto("/demo");
    await expect(page.locator(".sboard .caption")).toBeVisible();
    const o = await page.evaluate(() => { const c = document.querySelector(".sboard .caption")!.getBoundingClientRect(); const p = document.querySelector<HTMLElement>(".demo-banner .live")!; return { lowest: Math.max(...[...document.querySelectorAll(".sb-node")].map((n) => n.getBoundingClientRect().bottom)), top: c.top, pill: p.scrollWidth <= p.clientWidth + 1 }; });
    expect(o.top, `caption at ${w}`).toBeGreaterThanOrEqual(o.lowest);
    expect(o.pill, `badge at ${w}`).toBe(true);
  }
});
