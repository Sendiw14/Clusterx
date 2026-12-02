import { expect, test, type Page } from "@playwright/test";
import { PUBLIC_ROUTES } from "./helpers";

/**
 * M9 run-time checks (brief section 8): trace controls respond within 100 ms; at 4x CPU slowdown no task during those
 * interactions exceeds 200 ms; at rest there is no frame loop and no running animation; ten round trips leave DOM
 * nodes, documents and JS event listeners flat (CDP DOM counters after a forced GC). Public routes, Chromium only.
 */
/** Chromium reports documents, nodes and listeners through CDP. Elsewhere only live elements can be counted, so only those are compared. */
async function counters(page: Page) {
  if (test.info().project.name !== "chromium") return { documents: 1, jsEventListeners: 0, nodes: await page.evaluate(() => document.getElementsByTagName("*").length) };
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("HeapProfiler.collectGarbage");
  const c = await cdp.send("Memory.getDOMCounters");
  await cdp.detach();
  return c;
}

test("home trace controls answer within 100 ms; at 4x CPU no task tops 200 ms", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "networkidle" });
  const stage = page.locator(".stage").filter({ visible: true }).first();
  await stage.getByRole("button", { name: "Reset" }).click();
  const timeTo = (name: string) => stage.getByRole("button", { name }).evaluate((b) => new Promise<number>((res) => {
    const st = b.closest(".stage")!;
    const t0 = performance.now();
    new MutationObserver((_, o) => { o.disconnect(); res(performance.now() - t0); }).observe(st, { attributes: true, attributeFilter: ["data-step"] });
    (b as HTMLButtonElement).click();
  }));
  for (const name of ["Step", "Step", "Step"]) expect(await timeTo(name), name).toBeLessThan(100);

  // CPU throttling and the long-task observer exist only in Chromium; the 100 ms check above runs in every engine.
  if (test.info().project.name !== "chromium") return;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.evaluate(() => { const w = window as unknown as { __long: number[] }; w.__long = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => w.__long.push(e.duration))).observe({ type: "longtask" }); });
  for (const name of ["Step", "Step", "Reset", "Cut off worker A"]) await stage.getByRole("button", { name }).click();
  await page.waitForTimeout(1500);
  const long = await page.evaluate(() => (window as unknown as { __long: number[] }).__long);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  test.info().annotations.push({ type: "long tasks (ms) at 4x", description: JSON.stringify(long.map(Math.round)) });
  expect(Math.max(0, ...long)).toBeLessThanOrEqual(200);
});

test("settled pages run no frame loop and no animation", async ({ page }) => {
  for (const route of ["/", "/architecture", "/docs/concepts", "/demo"]) {
    await page.goto(route, { waitUntil: "networkidle" });
    await page.waitForTimeout(3500); // past the home opening (2.5 s at most)
    const idle = await page.evaluate(() => new Promise<{ raf: number; running: number }>((res) => {
      let raf = 0;
      const orig = window.requestAnimationFrame;
      window.requestAnimationFrame = (cb) => { raf++; return orig(cb); };
      setTimeout(() => { window.requestAnimationFrame = orig; res({ raf, running: document.getAnimations().filter((a) => a.playState === "running").length }); }, 1500);
    }));
    expect(idle, route).toEqual({ raf: 0, running: 0 });
  }
});

test("ten round trips home and architecture: nodes, documents and listeners stay flat", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "networkidle" });
  const trip = async () => {
    await page.locator("header").getByRole("link", { name: "Architecture" }).click();
    await page.waitForURL("**/architecture");
    await page.locator("header").getByRole("link", { name: "CLUSTERX" }).first().click();
    await page.waitForURL((u) => u.pathname === "/");
    await page.waitForLoadState("networkidle");
  };
  for (let i = 0; i < 2; i++) await trip();
  const early = await counters(page);
  for (let i = 0; i < 8; i++) await trip();
  const late = await counters(page);
  test.info().annotations.push({ type: "DOM counters after 2 and 10 trips", description: JSON.stringify({ early, late }) });
  expect(late.documents).toBeLessThanOrEqual(early.documents);
  expect(late.jsEventListeners).toBeLessThanOrEqual(early.jsEventListeners + 10);
  expect(late.nodes).toBeLessThanOrEqual(early.nodes * 1.1);
});

test("no third-party requests on any public route (fonts, scripts, images and data are same-origin)", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const outside: string[] = [];
  page.on("request", (r) => { const u = new URL(r.url()); if (!["data:", "blob:"].includes(u.protocol) && u.origin !== origin) outside.push(r.url()); });
  for (const route of PUBLIC_ROUTES) {
    await page.goto(route, { waitUntil: "networkidle" });
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 800) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } });
    await page.waitForLoadState("networkidle");
  }
  expect(outside).toEqual([]);
});
