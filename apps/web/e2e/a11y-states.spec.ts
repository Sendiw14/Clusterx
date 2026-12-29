import { expect, test } from "@playwright/test";
import { bff, openConsole, waitJobStatus } from "./console";
import { runAxe } from "./helpers";

/**
 * M9 accessibility on states (brief section 8): error, empty, the P1 states (recorded rejections on, layers separated,
 * chart cursor on, replay mid-way, moment link), and forced-colors mode. Zero serious or critical findings.
 */
const clean = (r: { serious: number; critical: number; violations: unknown }) => expect(r.serious + r.critical, JSON.stringify(r.violations)).toBe(0);

// One test per state, so one finding never hides another.
test("console state: job not found", async ({ page }) => {
  await openConsole(page, "operator", "/app/jobs/0193a0f2-7c1e-7a10-8000-00000000beef");
  await expect(page.getByRole("heading", { name: "No job with that ID" })).toBeVisible();
  clean(await runAxe(page, "job not found (error state)", 1280));
});

test("console state: empty list", async ({ page }) => {
  await openConsole(page, "operator", "/app/jobs?status=canceled&priority_min=9&handler=no-such-handler");
  await expect(page.getByRole("heading", { name: "No jobs match these filters" })).toBeVisible();
  clean(await runAxe(page, "jobs empty (filters)", 1280));
});

test("console state: recorded rejections on", async ({ page, browserName }) => {
  // Owner-approved exception (2026-12-02): six axe rules crash Firefox's tab on the job page (D-81, open). Chromium and
  // WebKit still run this scan; the other job-page and console scans still run in Firefox. Remove when the crash is gone.
  test.skip(browserName === "firefox", "D-81: the axe scan crashes the Firefox tab");
  await openConsole(page, "operator", "/app");
  const job = await (await bff(page, "POST", "/jobs", { handler_name: "hash_sha256", handler_version: 1, payload: { data: "a11y" } }, { "Idempotency-Key": `a11y-${Date.now()}` })).json();
  await waitJobStatus(page, job.id, "succeeded");
  await page.goto(`/app/jobs/${job.id}`);
  await page.getByLabel("Show recorded rejections").check();
  await expect(page.getByText("Recording is rate-limited, so some refusals may be missing.")).toBeVisible();
  clean(await runAxe(page, "job detail, recorded rejections on", 1280));
});

test("console state: chart cursor on", async ({ page }) => {
  await openConsole(page, "operator", "/app/observability");
  await page.locator(".chart-box[tabindex]").first().focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator(".readout[data-cursor]")).toHaveCount(4);
  clean(await runAxe(page, "observability, cursor on", 1280));
});

test("public states: layers separated, replay mid-way, linked moment", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/architecture");
  await page.getByRole("button", { name: "Separate the layers" }).click();
  await page.getByRole("group", { name: "Show a flow" }).getByRole("radio", { name: "Report" }).check();
  clean(await runAxe(page, "/architecture [layers separated, flow chosen]", 1440));

  await page.goto("/demo");
  await page.getByRole("group", { name: "Demo screen" }).getByRole("button", { name: "Recovery replay" }).click();
  await page.getByRole("slider", { name: "Position" }).fill("4");
  clean(await runAxe(page, "/demo [replay step 4]", 1440));

  await page.goto("/#moment-fence");
  clean(await runAxe(page, "/ [#moment-fence]", 1440));
});

test("forced colors: key pages stay free of serious findings and statuses keep their words", async ({ browser }) => {
  const ctx = await browser.newContext({ forcedColors: "active", viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  for (const route of ["/", "/architecture", "/docs/concepts", "/demo"]) {
    await page.goto(route, { waitUntil: "networkidle" });
    clean(await runAxe(page, `${route} [forced colors]`, 1440));
  }
  await page.getByRole("group", { name: "Demo screen" }).getByRole("button", { name: "Jobs" }).click();
  // A status is never colour alone: each badge carries its word.
  for (const t of await page.locator(".status").allInnerTexts()) expect(t.trim()).toMatch(/^[A-Z][a-z]+( [a-z]+)?$/);
  await ctx.close();
});
