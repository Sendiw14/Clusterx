import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PUBLIC_ROUTES, tabKey } from "./helpers";

/** M5 public pages (brief 6.2 to 6.8): links and anchors, figure text, and each page's own done-when check. */

test("every internal link on every public page resolves, and every fragment names an id on its page", async ({ page, request }) => {
  const seen = new Map<string, Set<string>>();
  for (const r of PUBLIC_ROUTES) {
    await page.goto(r, { waitUntil: "load" });
    const hrefs = await page.locator("a[href]").evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).getAttribute("href")!).filter((h) => h.startsWith("/") || h.startsWith("#")));
    for (const h of hrefs) {
      const u = new URL(h, `http://x${r}`);
      const key = u.pathname;
      if (!seen.has(key)) seen.set(key, new Set());
      if (u.hash) seen.get(key)!.add(u.hash.slice(1));
    }
  }
  for (const [path, frags] of seen) {
    if (path.startsWith("/auth") || path.startsWith("/app")) continue; // sign-in and console need a session
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    const html = await res.text();
    for (const f of frags) expect(html.includes(`id="${f}"`), `${path}#${f}`).toBe(true);
  }
});

async function smallText(page: Page) {
  return page.evaluate(() => [...document.querySelectorAll<SVGTextElement>("main svg text")]
    .filter((t) => t.getClientRects().length && getComputedStyle(t).visibility !== "hidden" && !t.closest("[aria-hidden=true]:not(svg.trace)"))
    .map((t) => ({ t: t.textContent, px: parseFloat(getComputedStyle(t).fontSize) * Math.abs(t.getScreenCTM()!.a) }))
    .filter((x) => x.px < 12.99));
}

test.describe("figure text is 13 px or more", () => {
  for (const w of [320, 390, 768, 1024, 1440, 1920]) {
    test(`public pages @ ${w}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 });
      for (const r of PUBLIC_ROUTES) {
        await page.goto(r, { waitUntil: "load" });
        expect(await smallText(page), `${r} @ ${w}`).toEqual([]);
      }
    });
  }
});

test("docs hub: the list is the navigation; a keyboard meets each doc link once in the page body; map pins are pointer-only", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto("/docs", { waitUntil: "load" });
  const body = page.locator(".docs-hub");
  const focusable = await body.locator("a[href^='/docs/']:not([tabindex='-1'])").evaluateAll((as) => as.filter((a) => !a.closest("[aria-hidden=true]")).map((a) => a.getAttribute("href")));
  expect(focusable.sort()).toEqual(["/docs/api", "/docs/concepts", "/docs/deployment", "/docs/quickstart", "/docs/reliability", "/docs/security", "/docs/workers"]);
  const pins = page.locator(".map-pins");
  await expect(pins).toHaveAttribute("aria-hidden", "true");
  for (const a of await pins.locator("a").all()) await expect(a).toHaveAttribute("tabindex", "-1");
  await expect(pins.locator("a").first()).toBeVisible();
});

test("architecture: a chosen state marks only its next transitions; a chosen flow marks only its hops", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/architecture", { waitUntil: "load" });
  const states = page.getByRole("group", { name: "Choose a state" });
  await states.getByRole("radio", { name: "running" }).check();
  await expect(page.locator(".lc-table tr[data-on]")).toHaveCount(4);
  await expect(page.locator("svg.lc:visible .lc-edge[data-on]")).toHaveCount(4);
  await expect(page.locator(".lc-next")).toHaveText("From running: succeeded, retry_wait, failed, canceled.");
  // Keyboard: arrows move through the radio group (Safari does not focus a radio on click, so focus it first).
  await states.getByRole("radio", { name: "running" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(states.getByRole("radio", { name: "retry_wait" })).toBeChecked();
  await expect(page.locator(".lc-table tr[data-on]")).toHaveCount(2);
  await states.getByRole("radio", { name: "succeeded" }).check();
  await expect(page.locator(".lc-next")).toContainText("terminal");
  const flows = page.getByRole("group", { name: "Show a flow" });
  await flows.getByRole("radio", { name: "Claim" }).check();
  const on = await page.locator("#arch-xs [data-hop][data-on]").evaluateAll((els) => els.map((e) => e.getAttribute("data-joins")));
  expect(on.sort()).toEqual(["coord-db", "worker-grpc"]);
  await expect(page.locator("[data-flow-text='claim'][data-on]")).toHaveCount(1);
});

test("reliability: one still per failure row, each linked from the table, each named and labelled illustrative", async ({ page }) => {
  for (const w of [1440, 390, 320]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto("/docs/reliability", { waitUntil: "load" });
    const cases = page.locator(".guide-case");
    await expect(cases).toHaveCount(7);
    for (const c of await cases.all()) {
      const svg = c.locator("svg.trace:visible");
      await expect(svg).toHaveCount(1);
      await expect(svg).toHaveAttribute("role", "img");
      expect(await svg.locator("desc").textContent()).toMatch(/^Illustrative, scripted\./);
    }
    const links = await page.locator(".doc-table a[href^='#case-']").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    expect(links).toHaveLength(7);
  }
});

test("workers: the heartbeat and lease tracks stay apart at every width", async ({ page }) => {
  for (const w of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto("/docs/workers", { waitUntil: "load" });
    const [a, b] = await page.locator(".sig-row svg").evaluateAll((s) => s.map((e) => e.getBoundingClientRect().toJSON()));
    expect(b.top - a.bottom, `${w}`).toBeGreaterThan(4);
  }
});

test("deployment: the verified and not-yet-verified zones differ in grayscale (border style and fill), never by dashes", async ({ page }) => {
  await page.goto("/docs/deployment", { waitUntil: "load" });
  const z = await page.locator(".plan-zone").evaluateAll((els) => els.map((e) => { const s = getComputedStyle(e); return { b: s.borderTopStyle, bg: s.backgroundColor, label: e.querySelector(".plan-zl")?.textContent }; }));
  expect(z.map((x) => x.label)).toEqual(["Verified locally", "Not yet verified"]);
  expect(z[0]!.b).not.toBe(z[1]!.b);
  expect(z[0]!.bg).not.toBe(z[1]!.bg);
  for (const x of z) expect(x.b).not.toMatch(/dash|dot/);
});

test("security: the role table names every masked field", async ({ page }) => {
  await page.goto("/docs/security", { waitUntil: "load" });
  const t = await page.locator(".doc-table").first().innerText();
  for (const f of ["payload", "result", "error_message", "log_tail", "hostname", "details"]) expect(t, f).toContain(f);
});

test("changelog: every date shown is one the source states", async ({ page }) => {
  await page.goto("/changelog", { waitUntil: "load" });
  const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../content/changelog.md"), "utf8");
  const dates = await page.locator(".spine-date time").allTextContents();
  expect(dates.length).toBeGreaterThan(5);
  for (const d of dates) expect(src).toContain(`merged ${d}`);
  await expect(page.getByRole("heading", { name: "Unreleased (pre-1.0)" })).toBeVisible();
});

test("404: the missing path as plain text, links home, docs and console, out of search indexes", async ({ page }) => {
  const res = await page.goto("/no/such/<page>");
  expect(res?.status()).toBe(404);
  await expect(page.locator(".open-path code")).toHaveText("/no/such/%3Cpage%3E");
  for (const n of ["Home", "Documentation", "Console"]) await expect(page.locator("main").getByRole("link", { name: n })).toBeVisible();
  await expect(page.locator("meta[name=robots]")).toHaveAttribute("content", /noindex/);
});

test("sign in: offline has its own heading and next step; the GitHub link stays a plain anchor", async ({ page, context }) => {
  await page.goto("/login", { waitUntil: "load" });
  await context.setOffline(true);
  await expect(page.getByRole("status").filter({ hasText: "You are offline." })).toContainText("Reconnect");
  await context.setOffline(false);
  await expect(page.getByText("You are offline.")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Sign in with GitHub" })).toHaveAttribute("href", "/auth/github");
});

test("public header: the hairline appears only once the page has scrolled", async ({ page }) => {
  await page.goto("/architecture", { waitUntil: "load" });
  const h = page.locator("header.pub-h");
  await expect(h).toHaveAttribute("data-top", "true");
  await page.mouse.wheel(0, 600);
  await expect(h).not.toHaveAttribute("data-top", "true");
});

test("concepts: a focused quick link, or the term in reading position, highlights what it names; the figure pins under the S1 rules", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1100 });
  await page.goto("/docs/concepts", { waitUntil: "load" });
  const fig = page.locator("#gloss");
  await expect(fig).toHaveAttribute("data-pin", "");
  // Keyboard: Tab onto the quick links; the focused term wins.
  await page.locator(".gloss-links a[data-term='fencing']").focus();
  await expect(fig).toHaveAttribute("data-term", "fencing");
  await expect(fig.locator(".gloss-name")).toHaveText("Fencing");
  expect(await fig.locator("svg [data-hl]").count()).toBeGreaterThan(2);
  await page.keyboard.press(tabKey());
  await expect(fig).toHaveAttribute("data-term", "at-least-once-delivery");
  await expect(fig.locator("svg .unfenced[data-hl]")).toHaveCount(1);
  await page.locator(".docs-article h1").click();
  // Reading position: bring a term's heading into the upper part of the window.
  await page.evaluate(() => { const h = document.getElementById("leases-and-heartbeats")!; window.scrollBy(0, h.getBoundingClientRect().top - window.innerHeight * 0.3); });
  await expect(fig).toHaveAttribute("data-term", "leases-and-heartbeats");
  await expect(fig.locator("svg .band[data-hl]").first()).toBeVisible();
  // A term the run does not show says so instead of highlighting nothing silently.
  await page.locator(".gloss-links a[data-term='cancellation']").focus();
  await expect(fig.locator(".gloss-note")).toContainText("Not drawn in this run");
});

test("concepts: the figure does not pin on a short window", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 800 });
  await page.goto("/docs/concepts", { waitUntil: "load" });
  await expect(page.locator("#gloss")).not.toHaveAttribute("data-pin", "");
});

test("API reference: every operation in the index with a working anchor; the filter narrows it; the index is a closed disclosure on phones", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/docs/api", { waitUntil: "load" });
  const idx = page.locator("details.api-index");
  await expect(idx).toHaveAttribute("open", "");
  const items = idx.locator("li a");
  const n = await items.count();
  expect(n).toBe(await page.locator("section.op").count());
  for (const h of await items.evaluateAll((as) => as.map((a) => a.getAttribute("href")!.slice(1)))) await expect(page.locator(`section.op[id="${h}"]`)).toHaveCount(1);
  await idx.getByLabel("Filter endpoints").fill("POST jobs");
  await expect(idx.locator(".api-count")).toContainText("of");
  expect(await items.count()).toBeLessThan(n);
  await expect(items.filter({ hasText: "/api/v1/jobs" }).first()).toBeVisible();
  await idx.getByLabel("Filter endpoints").fill("zzzz");
  await expect(idx.locator(".api-none")).toBeVisible();
  // Wide: each contract sits beside its examples.
  const op = page.locator("section.op#createJob");
  const [c, e] = [await op.locator(".op-contract").boundingBox(), await op.locator(".op-examples").boundingBox()];
  expect(e!.x).toBeGreaterThan(c!.x + c!.width - 1);
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/docs/api", { waitUntil: "load" });
  await expect(page.locator("details.api-index")).not.toHaveAttribute("open", "");
  const [c2, e2] = [await page.locator("section.op#createJob .op-contract").boundingBox(), await page.locator("section.op#createJob .op-examples").boundingBox()];
  expect(e2!.y).toBeGreaterThan(c2!.y + c2!.height - 1);
});

test("docs hub on a phone: search comes first, before the map and the list", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/docs", { waitUntil: "load" });
  const search = page.locator(".hub-search-field input");
  await expect(search).toBeVisible();
  const [s, l] = [await search.boundingBox(), await page.locator(".hub-list").first().boundingBox()];
  expect(s!.y).toBeLessThan(l!.y);
  await page.keyboard.press("/");
  await expect(search).toBeFocused();
});

test.describe("S2 separation and flow marker (P1)", () => {
  const gap = (page: Page, a: string, b: string) => page.evaluate(([a, b]) => document.querySelector(b!)!.getBoundingClientRect().top - document.querySelector(a!)!.getBoundingClientRect().bottom, [a, b]);
  test("from 1024 px the layers part into labelled gaps; text stays upright and selectable; wires reach both layers; it closes again", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/architecture");
    const before = await gap(page, '[data-layer="browser"]', '[data-layer="next"]');
    const btn = page.getByRole("button", { name: "Separate the layers" });
    await btn.click();
    await expect(page.getByRole("button", { name: "Close the layers" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#arch-xs")).not.toHaveAttribute("data-moving", "");
    await page.waitForTimeout(450);
    expect(await gap(page, '[data-layer="browser"]', '[data-layer="next"]')).toBeGreaterThan(before + 30);
    const layer = page.locator('[data-layer="next"]');
    expect(await layer.evaluate((e) => getComputedStyle(e).transform)).toMatch(/^matrix\(1, 0, 0, 1, 0, [\d.]+\)$/); // translate only
    expect(await layer.evaluate((e) => getComputedStyle(e).userSelect)).not.toBe("none");
    for (const [hop, from, to] of [["browser-next", "browser", "next"], ["next-rest", "next", "coordinator"]]) {
      const w = await page.locator(`[data-joins="${hop}"] .xs-wire`).boundingBox();
      const a = await page.locator(`[data-layer="${from}"]`).boundingBox();
      const b = await page.locator(`[data-layer="${to}"]`).boundingBox();
      expect(Math.abs(w!.y - (a!.y + a!.height)), `${hop} top`).toBeLessThan(6);
      expect(Math.abs(w!.y + w!.height - b!.y), `${hop} bottom`).toBeLessThan(6);
    }
    await page.getByRole("button", { name: "Close the layers" }).click();
    await page.waitForTimeout(450);
    expect(Math.abs((await gap(page, '[data-layer="browser"]', '[data-layer="next"]')) - before)).toBeLessThan(1);
  });

  test("a chosen flow sends one marker along its hops in order, once; reduced motion and narrow screens keep the flat view with no marker", async ({ page, browser }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/architecture");
    await page.getByRole("group", { name: "Show a flow" }).getByRole("radio", { name: "Claim" }).check();
    const runs = () => page.evaluate(() => document.getAnimations().filter((a) => (a as CSSAnimation).animationName === "xs-marker").map((a) => [(a.effect as KeyframeEffect).target?.parentElement?.closest("[data-joins]")?.getAttribute("data-joins"), a.effect!.getTiming().delay, a.effect!.getTiming().iterations]));
    expect(await runs()).toEqual([["worker-grpc", 0, 1], ["coord-db", 480, 1]]);
    await page.waitForTimeout(1200);
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length)).toBe(0);

    const ctx = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
    const rm = await ctx.newPage();
    await rm.goto("/architecture");
    await expect(rm.getByRole("button", { name: "Separate the layers" })).toBeHidden();
    await rm.getByRole("group", { name: "Show a flow" }).getByRole("radio", { name: "Cancel" }).check();
    await expect(rm.locator('[data-joins="worker-grpc"][data-on]')).toHaveCount(1);
    expect(await rm.evaluate(() => document.getAnimations().length)).toBe(0);
    await ctx.close();

    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.getByRole("button", { name: "Separate the layers" })).toBeHidden();
  });
});
