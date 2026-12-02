import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";
import { bff, openConsole, waitJobStatus } from "./console";

/**
 * State sheet for T3 (brief section 9): the states of section 6.21 on real console pages, at 1440 and 390, UTC.
 * Opt-in: `CAPTURE_STATES=1 pnpm exec playwright test --project=chromium e2e/capture-states.spec.ts`. Failures are
 * simulated at the BFF route with the API's own error envelope (as console-states.spec.ts does); no secret is on screen.
 */
test.skip(!process.env.CAPTURE_STATES, "set CAPTURE_STATES=1 to capture the state sheet");
test.use({ timezoneId: "UTC", reducedMotion: "reduce" });
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), "../../../docs/design/evidence/redesign/m10/states");
const envelope = (code: string, status: number) => ({ status, headers: { "Content-Type": "application/json", "X-Request-Id": "req_state00001" }, body: JSON.stringify({ code, message: "simulated", request_id: "req_state00001" }) });
const shot = async (page: Page, name: string, w: number) => { mkdirSync(OUT, { recursive: true }); await page.waitForTimeout(500); await page.screenshot({ path: resolve(OUT, `${name}-${w}.png`) }); };

for (const w of [1440, 390]) {
  test(`state sheet @ ${w}`, async ({ page, context }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: w, height: w < 768 ? 844 : 900 });
    await openConsole(page, "operator", "/app");
    const job = await (await bff(page, "POST", "/jobs", { handler_name: "hash_sha256", handler_version: 1, payload: { data: "state sheet" } }, { "Idempotency-Key": `states-${w}-${Date.now()}` })).json();
    await waitJobStatus(page, job.id, "succeeded");
    for (const [code, status] of [["internal", 500], ["rate_limited", 429], ["upstream_unavailable", 503]] as const) {
      await page.route("**/bff/api/v1/workers?*", (r) => r.fulfill(envelope(code, status)));
      await openConsole(page, "operator", "/app/workers");
      await expect(page.getByTestId("error-state")).toBeVisible();
      await shot(page, `error-${status}`, w);
      await page.unroute("**/bff/api/v1/workers?*");
    }
    await page.goto("/app/jobs/0193a0f2-7c1e-7a10-8000-00000000beef");
    await expect(page.getByRole("heading", { name: "No job with that ID" })).toBeVisible();
    await shot(page, "not-found", w);
    await page.goto("/app/jobs?status=canceled&priority_min=9");
    await expect(page.getByRole("heading", { name: "No jobs match these filters" })).toBeVisible();
    await shot(page, "empty-filters", w);
    await page.goto("/app/jobs");
    await page.waitForLoadState("load");
    await context.setOffline(true);
    await page.waitForTimeout(1500);
    await shot(page, "offline", w);
    await context.setOffline(false);
    await context.clearCookies();
    await openConsole(page, "viewer", "/app/jobs/new");
    await shot(page, "forbidden", w);
    await page.goto(`/app/jobs/${job.id}`);
    await expect(page.getByText("Hidden for viewer role").first()).toBeVisible();
    await shot(page, "viewer-masked", w);
  });
}
