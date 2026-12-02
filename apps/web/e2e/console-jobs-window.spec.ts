import { expect, test, type Page } from "@playwright/test";
import { bff, openConsole } from "./console";

/**
 * W3, the jobs list's created-time window (brief 6.11), on the full stack: every preset and a custom range load a
 * second page, the URL restores the view on reload and back, the window in force is stated, and range errors sit beside
 * their fields.
 */
test.describe.configure({ mode: "serial" });

async function seed(page: Page, n: number, tag: string) {
  for (let i = 0; i < n; i++) {
    // The control plane rate-limits admissions: wait out a 429 (Retry-After) and send the same request again.
    for (let tries = 0; ; tries++) {
      const r = await bff(page, "POST", "/jobs", { handler_name: "hash_sha256", handler_version: 1, payload: { data: `${tag}-${i}` } }, { "Idempotency-Key": `w3-${tag}-${i}` });
      if (r.status() === 429 && tries < 20) { await page.waitForTimeout(1000 * Number(r.headers()["retry-after"] ?? 1)); continue; }
      expect([200, 201]).toContain(r.status());
      break;
    }
  }
}

test("every preset and a custom range page past 50 rows; reload and back restore the view from the URL", async ({ page }) => {
  test.setTimeout(180_000);
  await openConsole(page, "operator", "/app/jobs");
  await seed(page, 55, `p${Date.now()}`);
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const minute = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
  const from = minute(new Date(now.getTime() - 2 * 3_600_000)), to = minute(new Date(now.getTime() + 3_600_000));
  const views: [string, RegExp][] = [
    ["/app/jobs?window=24h", /Jobs created in the last 24 hours/],
    ["/app/jobs", /Jobs created in the last 7 days/],
    ["/app/jobs?window=31d", /Jobs created in the last 31 days/],
    [`/app/jobs?window=custom&from=${from}&to=${to}`, /Jobs created from .* UTC up to .* UTC/],
  ];
  for (const [url, sentence] of views) {
    await page.goto(url);
    await expect(page.getByTestId("jobs-window")).toHaveText(sentence);
    await expect(page.getByTestId("jobs-window")).toContainText("days after they finish");
    const rows = page.locator("table.tbl tbody tr");
    await expect(rows).toHaveCount(50);
    const first = await rows.first().innerText();
    await page.getByRole("button", { name: /Next/ }).click();
    await expect(rows.first()).not.toHaveText(first);
    expect(await rows.count(), url).toBeGreaterThan(0);
    await expect(page.locator(".error-state, [data-testid=error-state]")).toHaveCount(0);
  }
  // The window lives in the URL: reload and back restore it.
  await page.goto("/app/jobs");
  await page.getByLabel("Created").selectOption("24h");
  await expect(page).toHaveURL(/window=24h/);
  await page.reload();
  await expect(page.getByLabel("Created")).toHaveValue("24h");
  await page.goto("/app/workers");
  await page.goBack();
  await expect(page.getByLabel("Created")).toHaveValue("24h");
  await expect(page.getByTestId("jobs-window")).toHaveText(/last 24 hours/);
});

test("custom range errors sit beside their fields, and nothing is requested until the range is valid", async ({ page }) => {
  await openConsole(page, "operator", "/app/jobs?window=custom&from=2026-11-08T00:00&to=2026-11-01T00:00");
  await expect(page.getByLabel("Up to (UTC)")).toHaveAccessibleDescription(/The end must be after the start \(window_inverted\)\./);
  await page.goto("/app/jobs?window=custom&from=2026-09-01T00:00&to=2026-11-01T00:00");
  await expect(page.getByLabel("Up to (UTC)")).toHaveAccessibleDescription(/at most 31 days \(window_too_wide\)/);
  await expect(page.locator("table.tbl")).toHaveCount(0);
});

test("an empty window never says \"No jobs yet\"; with other filters the heading stays and names the window", async ({ page }) => {
  await openConsole(page, "operator", "/app/jobs?window=custom&from=2026-01-01T00:00&to=2026-01-02T00:00");
  await expect(page.getByRole("heading", { name: /No jobs were created from 2026-01-01 00:00 UTC/ })).toBeVisible();
  await expect(page.getByText("No jobs yet")).toHaveCount(0);
  await page.goto("/app/jobs?window=custom&from=2026-01-01T00:00&to=2026-01-02T00:00&status=failed");
  await expect(page.getByRole("heading", { name: "No jobs match these filters" })).toBeVisible();
  await expect(page.getByText(/Window: from 2026-01-01 00:00 UTC/)).toBeVisible();
});

test("a window error from the API (query parameter ?created_after) appears beside the From field", async ({ page }) => {
  await page.route("**/bff/api/v1/jobs?*created_after*", (r) => r.fulfill({ status: 422, headers: { "Content-Type": "application/json", "X-Request-Id": "req_win422" }, body: JSON.stringify({ code: "validation_failed", message: "simulated", request_id: "req_win422", details: { fields: [{ field: "?created_after", rule: "window_too_wide", message: "window must be at most 31 days" }] } }) }));
  await openConsole(page, "operator", "/app/jobs?window=custom&from=2026-01-01T00:00&to=2026-01-02T00:00");
  await expect(page.getByLabel("From (UTC)")).toHaveAccessibleDescription(/window must be at most 31 days \(window_too_wide\)/);
});
