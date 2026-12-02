import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test, expect } from "@playwright/test";
import { bff, openConsole, waitJobStatus } from "./console";

/**
 * Asset A-11 (brief section 4): console captures from a real local stack at 1440 x 900, device scale 2, UTC. Opt-in:
 * `CAPTURE_A11=1 pnpm exec playwright test --project=chromium e2e/capture-a11.spec.ts`. Seed steps: one job of the
 * example handler fail_n_times that fails once and then succeeds (two attempts, two workers when available). The raw
 * frame goes to the scratch path in CAPTURE_A11_OUT; `scripts/crop-a11.py` makes the 16:10, 4:3 and 4:5 WebP crops.
 * No secret is on screen (job detail shows no credentials), and the data is this run's own.
 */
test.skip(!process.env.CAPTURE_A11, "set CAPTURE_A11=1 to capture A-11");
test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, timezoneId: "UTC", reducedMotion: "reduce" });

test("job dossier capture", async ({ page }) => {
  test.setTimeout(120_000);
  await openConsole(page, "operator", "/app/settings/preferences");
  await page.getByLabel("Time zone").selectOption("UTC");
  const r = await bff(page, "POST", "/jobs", { handler_name: "fail_n_times", handler_version: 1, payload: { n: 1 }, max_attempts: 3 }, { "Idempotency-Key": `a11-${Date.now()}` });
  const id = (await r.json()).id as string;
  await waitJobStatus(page, id, "succeeded");
  await page.goto(`/app/jobs/${id}`);
  await expect(page.getByTestId("state-sentence")).toContainText("Succeeded on attempt 2");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  const out = process.env.CAPTURE_A11_OUT ?? resolve(dirname(fileURLToPath(import.meta.url)), "../test-results/a11");
  mkdirSync(out, { recursive: true });
  await page.screenshot({ path: resolve(out, "job-dossier-raw.png") });
  writeFileSync(resolve(out, "record.json"), JSON.stringify({ route: "/app/jobs/[id]", job: id, capturedAt: new Date().toISOString(), viewport: "1440x900", deviceScaleFactor: 2, timezone: "UTC", seed: "POST /api/v1/jobs fail_n_times {n:1} max_attempts 3; waited for succeeded" }, null, 2));
});
