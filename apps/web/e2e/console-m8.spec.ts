import { expect, test } from "@playwright/test";
import { bff, openConsole, waitJobStatus } from "./console";
import { CONSOLE_ROUTES } from "./helpers";

/** M8 P1 items on the real stack. */
test.describe("M8 P1", () => {
  test("jobs query sentence states the view from the URL filters, and follows a filter change", async ({ page }) => {
    await openConsole(page, "operator", "/app/jobs?status=failed&priority_min=9");
    await expect(page.getByTestId("jobs-query")).toHaveText("Failed jobs, priority 9 or higher, newest first.");
    await page.getByRole("button", { name: /Remove Priority 9 or higher/ }).click();
    await expect(page.getByTestId("jobs-query")).toHaveText("Failed jobs, newest first.");
    await page.reload();
    await expect(page.getByTestId("jobs-query")).toHaveText("Failed jobs, newest first.");
  });

  test("recorded rejections: operators read the job's audit record per category; never claims none happened; viewers get no toggle", async ({ page, browser }) => {
    await openConsole(page, "operator");
    const job = await (await bff(page, "POST", "/jobs", { handler_name: "hash_sha256", handler_version: 1, payload: { data: "m8-rej" } }, { "Idempotency-Key": `m8-rej-${Date.now()}` })).json();
    await waitJobStatus(page, job.id, "succeeded");
    await page.goto(`/app/jobs/${job.id}`);
    const asked: string[] = [];
    page.on("request", (r) => { if (r.url().includes("/bff/api/v1/audit")) asked.push(r.url()); });
    const toggle = page.getByLabel("Show recorded rejections");
    await expect(toggle).not.toBeChecked();
    await toggle.check();
    await expect(page.getByText("Recording is rate-limited, so some refusals may be missing.")).toBeVisible();
    await expect(page.getByTestId("rej-empty")).toHaveText("No recorded rejections returned.");
    const qs = asked.map((u) => new URL(u).searchParams);
    expect(qs.map((q) => q.get("category")).sort()).toEqual(["diagnostic", "security"]);
    for (const q of qs) { expect(q.get("subject_type")).toBe("job"); expect(q.get("subject_id")).toBe(job.id); }
    await toggle.uncheck();
    await expect(page.getByTestId("rej-empty")).toHaveCount(0);

    const ctx = await browser.newContext();
    const viewer = await ctx.newPage();
    await openConsole(viewer, "viewer", `/app/jobs/${job.id}`);
    await expect(viewer.getByTestId("state-sentence")).toBeVisible();
    await expect(viewer.getByLabel("Show recorded rejections")).toHaveCount(0);
    await ctx.close();
  });

  test("observability: one time cursor across all four charts, by keyboard and pointer; readouts follow it and gaps say no data", async ({ page }) => {
    await openConsole(page, "operator", "/app/observability");
    const boxes = page.locator(".chart-box[tabindex]");
    await expect(boxes).toHaveCount(4);
    const readouts = page.locator(".readout");
    await expect(page.locator(".readout[data-cursor]")).toHaveCount(0);
    const latest = await readouts.first().locator(".readout-t").innerText();
    await boxes.first().focus();
    await page.keyboard.press("ArrowLeft");
    await expect(page.locator(".readout[data-cursor]")).toHaveCount(4);
    const times = await page.locator(".readout .readout-t").allInnerTexts();
    expect(new Set(times).size, "every chart shows the same bucket").toBe(1);
    expect(times[0]).not.toBe(latest);
    await expect(page.locator(".chart-cursor")).toHaveCount(4);
    for (const dd of await page.locator(".readout dd:not(.sr-only)").allInnerTexts()) expect(dd).toMatch(/^(no data|[0-9][0-9.,]* ?s?)$/);
    await page.keyboard.press("Escape");
    await expect(page.locator(".readout[data-cursor]")).toHaveCount(0);
    const svg = page.getByTestId("series-chart").nth(2);
    await svg.scrollIntoViewIfNeeded();
    const b = (await svg.boundingBox())!;
    await page.mouse.move(b.x + b.width * 0.3, b.y + b.height / 2);
    await expect(page.locator(".readout[data-cursor]")).toHaveCount(4);
  });

  test("view transition: a job row's ID carries into the job page heading, which renders at once from the route", async ({ page }) => {
    await openConsole(page, "operator", "/app");
    await bff(page, "POST", "/jobs", { handler_name: "hash_sha256", handler_version: 1, payload: { data: "vt" } }, { "Idempotency-Key": `vt-${Date.now()}-${Math.random()}` });
    await page.goto("/app/jobs");
    const link = page.locator("table.tbl tbody tr a[href^='/app/jobs/']").first();
    await expect(link).toBeVisible();
    const id = (await link.getAttribute("href"))!.split("/").pop()!;
    await page.waitForLoadState("load");
    await page.waitForTimeout(800); // let the row link prefetch, as it would for a reader
    await page.evaluate(() => {
      const w = window as unknown as { __vt: string[] };
      w.__vt = [];
      const start = document.startViewTransition.bind(document);
      document.startViewTransition = ((a: Parameters<typeof start>[0]) => { const t = start(a); t.ready.then(() => document.getAnimations().forEach((x) => w.__vt.push((x.effect as KeyframeEffect).pseudoElement ?? "")), () => {}); return t; }) as typeof document.startViewTransition;
    });
    await link.click();
    await page.waitForURL(`**/app/jobs/${id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Job ${id.slice(-8)}`);
    await expect.poll(() => page.evaluate(() => (window as unknown as { __vt: string[] }).__vt)).toContain(`::view-transition-group(job-${id})`);
  });

  test("no third-party requests on any console route", async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    const outside: string[] = [];
    page.on("request", (r) => { const u = new URL(r.url()); if (!["data:", "blob:"].includes(u.protocol) && u.origin !== origin) outside.push(r.url()); });
    await openConsole(page, "operator", "/app");
    for (const route of CONSOLE_ROUTES) { await page.goto(route); await page.waitForLoadState("load"); await page.waitForTimeout(600); }
    // The sign-in itself goes through the local mock OAuth server, which stands in for GitHub; nothing else leaves the origin.
    expect(outside.filter((u) => !u.includes(":19300/") && !/localhost:\d+\/(login\/oauth|authorize)/.test(u))).toEqual([]);
  });

  test("an unknown job is one not-found state, not one per section", async ({ page }) => {
    await openConsole(page, "operator", "/app/jobs/0193a0f2-7c1e-7a10-8000-00000000beef");
    await expect(page.getByRole("heading", { name: "No job with that ID" })).toBeVisible();
    await expect(page.getByTestId("error-state")).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "Attempts" })).toHaveCount(0);
  });
});
