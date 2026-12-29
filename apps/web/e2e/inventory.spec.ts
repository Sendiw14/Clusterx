import { expect, test } from "@playwright/test";
import { bff, openConsole } from "./console";

/**
 * RD-02: the interaction inventory items that were only marked "manual" (docs/design/evidence/redesign/
 * interaction-inventory.md), each checked in the browser on the real stack.
 */
test.describe("inventory: public", () => {
  test("shared frame: in-app navigation moves focus to main; the footer keeps its four groups, release status, time zone and license", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator("header").getByRole("link", { name: "Changelog" }).click();
    await page.waitForURL("**/changelog");
    await expect(page.locator("main")).toBeFocused();
    const footer = page.getByRole("contentinfo");
    for (const g of ["Product", "Docs", "Project"]) await expect(footer.getByRole("navigation", { name: g === "Docs" ? "Documentation" : g })).toBeVisible();
    await expect(footer).toContainText("Self-hosted distributed job processing.");
    await expect(footer).toContainText("not yet released. No version has shipped.");
    await expect(footer).toContainText("UTC");
    await expect(footer).toContainText("Apache-2.0");
  });

  test("home: calls to action, five layers with evidence and the architecture link, the closing band", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    await expect(page.getByRole("link", { name: "Read the quickstart" }).first()).toHaveAttribute("href", "/docs/quickstart");
    await expect(page.getByRole("link", { name: "Explore the demo" }).first()).toHaveAttribute("href", "/demo");
    await expect(page.locator(".strata .stratum")).toHaveCount(5);
    for (const e of await page.locator(".stratum-ev").allInnerTexts()) expect(e.trim().length).toBeGreaterThan(0);
    await expect(page.getByRole("link", { name: /Read the full architecture/ })).toHaveAttribute("href", "/architecture");
    await expect(page.locator(".faq-a")).toHaveCount(9);
    await expect(page.getByRole("heading", { name: "Run it, break a worker, read the record." })).toBeVisible();
  });

  test("architecture: tables, timing, trade-offs, failure domains, limits and sources are all present", async ({ page }) => {
    await page.goto("/architecture", { waitUntil: "load" });
    const text = await page.locator("main").innerText();
    for (const h of [/credential/i, /lease/i, /trade-off/i, /failure/i, /limit/i, /source/i]) expect(text).toMatch(h);
    expect(await page.locator("main table").count()).toBeGreaterThanOrEqual(2);
    expect(await page.locator(".src-list a[href^='https://']").count()).toBeGreaterThan(2);
    expect(text).toMatch(/30 s/);
  });

  test("docs search says when it is loading and when the index cannot be loaded, and can retry", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    let fail = true;
    await page.route("**/docs/search-index.json", async (r) => { if (!fail) return r.continue(); await new Promise((x) => setTimeout(x, 600)); return r.fulfill({ status: 500, body: "" }); });
    await page.goto("/docs/concepts", { waitUntil: "networkidle" });
    const box = page.getByRole("combobox", { name: "Search the documentation" }).filter({ visible: true }).first();
    await box.fill("lease");
    await expect(page.getByText("Loading the search index...").first()).toBeVisible();
    await expect(page.getByText("Search index could not be loaded.").first()).toBeVisible();
    fail = false;
    await page.getByRole("button", { name: /retry|try again/i }).first().click();
    await expect(page.getByRole("option").first()).toBeVisible();
  });

  test("API reference marks the operations that were really executed; sign-in links to the demo and the security page and is not indexed", async ({ page }) => {
    await page.goto("/docs/api", { waitUntil: "load" });
    expect(await page.getByText("Executed in the M4 curl guide").count()).toBeGreaterThan(0);
    const r = await page.goto("/login");
    expect(r!.headers()["x-robots-tag"]).toContain("noindex");
    await expect(page.getByRole("link", { name: "Open the demo" })).toHaveAttribute("href", "/demo");
    await expect(page.getByRole("link", { name: "How access and roles work" })).toHaveAttribute("href", "/docs/security");
  });
});

test.describe("inventory: console", () => {
  test("viewer banner; overview figures, recent jobs, throughput chart and table, workers and snapshot time", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openConsole(page, "viewer", "/app");
    await expect(page.locator(".role-banner")).toContainText("Read-only access (viewer)");
    for (const s of ["scheduled", "queued", "retry_wait", "running", "succeeded", "failed", "canceled"]) await expect(page.getByTestId(`count-${s}`)).toBeVisible();
    for (const f of ["oldest", "unschedulable", "live", "stale", "draining"]) await expect(page.getByTestId(`fig-${f}`)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Recent jobs" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Workers" })).toBeVisible();
    await page.getByRole("group", { name: "Jobs per 5 minutes view" }).getByRole("button", { name: "Table" }).click();
    await expect(page.getByRole("table", { name: /every 5-minute bucket/ })).toBeVisible();
    await expect(page.locator("main")).toContainText(/as of/i);
  });

  // Each range is proven by choosing it. The option elements are never read: in Firefox under Playwright, reading <option>
  // elements on this page together with choosing one crashes the tab (D-89). Choosing alone, by mouse or keyboard, does not.
  test("observability: the four ranges, eight measures, chart and table, and the complete-buckets note", async ({ page }) => {
    await openConsole(page, "operator", "/app/observability");
    await expect(page.getByText("Complete buckets only.")).toBeVisible();
    const range = page.getByLabel("Time range");
    for (const [label, step] of [["Last hour", "1m"], ["Last 24 hours", "5m"], ["Last 7 days", "1h"], ["Last 6 hours", "5m"]] as const) {
      const asked = new Map<string, string>();
      const seen = (r: { url(): string }) => { const u = new URL(r.url()); if (u.pathname.endsWith("/metrics/timeseries")) asked.set(u.searchParams.get("metric")!, u.searchParams.get("step")!); };
      page.on("request", seen);
      await range.selectOption({ label });
      await expect.poll(() => asked.size, { message: label }).toBe(8);
      page.off("request", seen);
      expect([...new Set(asked.values())], label).toEqual([step]);
      await expect(page.getByTestId("series-chart")).toHaveCount(4);
    }
    await page.getByRole("group", { name: "Jobs by outcome view" }).getByRole("button", { name: "Table" }).click();
    await expect(page.getByRole("table", { name: /every 5-minute bucket/ })).toBeVisible();
  });

  test("configuration is read only; jobs open through real links", async ({ page }) => {
    await openConsole(page, "operator", "/app/settings");
    await expect(page.getByRole("heading", { name: "Limits" })).toBeVisible();
    await expect(page.locator("main input, main select, main textarea, main button[type=submit]")).toHaveCount(0);
    await bff(page, "POST", "/jobs", { handler_name: "hash_sha256", handler_version: 1, payload: { data: "inv" } }, { "Idempotency-Key": `inv-${Date.now()}` });
    await page.goto("/app/jobs");
    const link = page.locator("table.tbl tbody tr a").first();
    await expect(link).toHaveAttribute("href", /^\/app\/jobs\/[0-9a-f-]{36}$/);
  });

  test("new job: one request per submit, the draft is kept per tab, cleared on success and on sign-out", async ({ page }) => {
    await openConsole(page, "operator", "/app/jobs/new");
    const draft = () => page.evaluate(() => sessionStorage.getItem("clusterx:new-job-draft"));
    await page.getByLabel("Handler").selectOption("hash_sha256");
    await page.getByLabel("Payload (JSON)").fill('{"data":"keep-me"}');
    await expect.poll(draft).toContain("keep-me");
    expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toContain("keep-me");
    await page.reload();
    await expect(page.getByLabel("Payload (JSON)")).toHaveValue('{"data":"keep-me"}');
    let posts = 0;
    await page.route("**/bff/api/v1/jobs", async (r) => { if (r.request().method() !== "POST") return r.continue(); posts++; await new Promise((x) => setTimeout(x, 400)); return r.continue(); });
    const submit = page.getByRole("button", { name: /Submit job|Submitting/ });
    await submit.click();
    await submit.click({ force: true });
    await page.waitForURL(/\/app\/jobs\/[0-9a-f-]{36}$/);
    expect(posts).toBe(1);
    expect(await draft()).toBeNull();

    await page.goto("/app/jobs/new");
    await page.getByLabel("Payload (JSON)").fill('{"data":"secret-draft"}');
    await expect.poll(draft).toContain("secret-draft");
    await page.getByRole("button", { name: "Sign out" }).first().click();
    await page.waitForURL(/\/login\?reason=signed_out/);
    expect(await draft()).toBeNull();
  });

  test("past the tenth page the jobs list says more than 500 jobs match; before that it does not", async ({ page }) => {
    const row = (i: number) => ({ id: `0193a0f2-7c1e-7a10-8000-${String(i).padStart(12, "0")}`, handler_name: "hash_sha256", handler_version: 1, status: "succeeded", priority: 0, attempts_used: 1, max_attempts: 3, created_at: "2026-12-01T00:00:00Z", available_at: "2026-12-01T00:00:00Z", unschedulable_reason: null });
    let n = 0;
    await page.route("**/bff/api/v1/jobs?*", (r) => r.fulfill({ status: 200, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: [row(++n)], next_cursor: `c${n}`, as_of: "2026-12-01T00:00:00Z" }) }));
    await openConsole(page, "operator", "/app/jobs");
    const next = page.getByRole("button", { name: /^Next/ });
    const notice = page.getByText("More than 500 jobs match.");
    for (let i = 0; i < 10; i++) {
      await expect(notice).toHaveCount(0);
      await next.click();
      await expect(page.locator("table.tbl tbody tr")).toHaveCount(1);
      await page.waitForTimeout(80);
    }
    await expect(notice).toBeVisible();
  });
});
