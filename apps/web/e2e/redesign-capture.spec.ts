import { test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bff, openConsole, waitJobStatus } from "./console";
import { PUBLIC_ROUTES } from "./helpers";

/**
 * Redesign evidence captures (docs/design/evidence/redesign/<REDESIGN_CAPTURE>/shots). Opt-in:
 * `REDESIGN_CAPTURE=m0 pnpm e2e:chromium --grep redesign-capture`. Widths default to 390 and 1440; set REDESIGN_WIDTHS to override.
 * Captures never show a token secret: the tokens route is captured with its dialog closed.
 */
const LABEL = process.env.REDESIGN_CAPTURE ?? "";
test.skip(!LABEL, "set REDESIGN_CAPTURE=<label> to capture redesign evidence");
// Evidence is public: pin the zone so no capture shows the capturing machine's local time zone.
test.use({ timezoneId: "UTC" });
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), `../../../docs/design/evidence/redesign/${LABEL}/shots`);
const WIDTHS = (process.env.REDESIGN_WIDTHS ?? "390,1440").split(",").map(Number);
const HEIGHT = (w: number) => (w < 768 ? 844 : 900);

const slug = (p: string) => (p === "/" ? "home" : p.replace(/^\//, "").replace(/[/?=&[\]]+/g, "-"));

async function shoot(page: Page, name: string, width: number) {
  mkdirSync(OUT, { recursive: true });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  // Firefox cannot save an image taller than 32767 px: a longer page (the API reference) keeps its first 30000 px there.
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  const cut = test.info().project.name === "firefox" && h > 30000;
  await page.screenshot({ path: resolve(OUT, `${name}-${width}.png`), fullPage: true, ...(cut ? { clip: { x: 0, y: 0, width, height: 30000 } } : {}) });
}

/** Console pages hold a live stream open, so "networkidle" never comes: wait for load and for loading skeletons to clear. */
async function settle(page: Page) {
  await page.waitForLoadState("load");
  await page.getByTestId("skeleton").first().waitFor({ state: "detached", timeout: 10_000 }).catch(() => undefined);
  await page.waitForTimeout(800);
}

async function firstJobId(page: Page): Promise<string | null> {
  const href = await page.locator("table.tbl tbody tr a").first().getAttribute("href", { timeout: 3000 }).catch(() => null);
  return href?.split("/").pop() ?? null;
}

for (const width of WIDTHS) {
  test.describe(`redesign-capture @ ${width}`, () => {
    test.use({ reducedMotion: "reduce" });

    for (const route of [...PUBLIC_ROUTES, "/does-not-exist-redesign"]) {
      test(`public ${route} @ ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height: HEIGHT(width) });
        await page.goto(route, { waitUntil: "networkidle" });
        await shoot(page, `public-${slug(route)}`, width);
      });
    }

    test(`first screen home @ ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: width < 768 ? 664 : 789 });
      await page.goto("/", { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      mkdirSync(OUT, { recursive: true });
      await page.screenshot({ path: resolve(OUT, `first-screen-home-${width}.png`) });
    });

    test(`console routes @ ${width}`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width, height: HEIGHT(width) });
      await openConsole(page, "operator", "/app/jobs");
      // Seed a few real jobs on the local stack (disposable data): one success, one permanent failure.
      const mk = async (handler: string, payload: unknown, extra: object = {}) =>
        (await (await bff(page, "POST", "/jobs", { handler_name: handler, handler_version: 1, payload, ...extra }, { "Idempotency-Key": `cap-${width}-${handler}-${Date.now()}` })).json()).id as string;
      const ok = await mk("hash_sha256", { data: "redesign capture" });
      await mk("fail_n_times", { n: 1, permanent: true }, { max_attempts: 1 });
      // A job that fails once and then succeeds: two attempts on the dossier.
      const retried = await mk("fail_n_times", { n: 1 }, { max_attempts: 3 });
      await waitJobStatus(page, ok, "succeeded");
      await waitJobStatus(page, retried, "succeeded").catch(() => {});
      await page.reload(); await settle(page);
      const jobId = await firstJobId(page);
      const routes = ["/app", "/app/jobs", "/app/jobs/new", "/app/workers", "/app/observability", "/app/activity", "/app/settings", "/app/settings/tokens", "/app/settings/preferences", "/app/jobs/00000000-0000-0000-0000-000000000000", "/app/jobs?status=failed&priority_min=9"];
      if (jobId) routes.push(`/app/jobs/${jobId}`);
      routes.push(`/app/jobs/${retried}?two-attempts`);
      await page.goto("/app/workers"); await settle(page);
      const workerHref = await page.locator("table.tbl tbody tr a").first().getAttribute("href", { timeout: 3000 }).catch(() => null);
      if (workerHref) routes.push(workerHref);
      for (const r of routes) {
        await page.goto(r); await settle(page);
        await shoot(page, `console-${slug(r).replace(/[0-9a-f]{8}-[0-9a-f-]{27}/, "id")}`, width);
      }
    });

    test(`demo screens @ ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: HEIGHT(width) });
      await page.goto("/demo", { waitUntil: "networkidle" });
      const screens = page.getByRole("group", { name: "Demo screen" });
      for (const name of ["Overview", "Jobs", "Workers", "Recovery replay", "Config"]) {
        await screens.getByRole("button", { name }).click();
        if (name === "Recovery replay") await page.getByRole("button", { name: "Show all" }).click();
        await page.evaluate(() => window.scrollTo(0, 0)); // a full-page shot taken mid-scroll repeats the sticky header
        await shoot(page, `demo-${slug(name.toLowerCase().replace(/ /g, "-"))}`, width);
      }
      await screens.getByRole("button", { name: "Jobs" }).click();
      await page.getByRole("button", { name: "demo-job-0002" }).first().click();
      await page.evaluate(() => window.scrollTo(0, 0));
      await shoot(page, "demo-job-detail", width);
      await page.getByRole("button", { name: "Back to jobs" }).click();
      await page.getByRole("radio", { name: "View as viewer" }).click();
      await page.getByRole("button", { name: "demo-job-0003" }).first().click();
      await page.evaluate(() => window.scrollTo(0, 0));
      await shoot(page, "demo-viewer-job-detail", width);
    });

    test(`console viewer @ ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: HEIGHT(width) });
      await openConsole(page, "viewer", "/app/jobs/new");
      await settle(page);
      await shoot(page, "console-viewer-app-jobs-new", width);
    });
  });
}
